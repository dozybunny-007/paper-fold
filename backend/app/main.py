from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, UploadFile
from fastapi.exception_handlers import http_exception_handler
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from .models import (
    DiagramImportResponse,
    GuidanceRequest,
    GuidanceResponse,
    Tutorial,
    TutorialCollection,
    VlmStatusResponse,
)
from .tutorials import build_guidance, get_tutorial, list_tutorials
from .vlm import VlmExtractionError, extract_diagram_draft, get_vlm_status

app = FastAPI(title="PaperFold API", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", "http://127.0.0.1:5173",
        "http://localhost:8000", "http://127.0.0.1:8000",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

MAX_DIAGRAM_BYTES = 10 * 1024 * 1024
IMAGE_SIGNATURES = {
    "image/png": b"\x89PNG\r\n\x1a\n",
    "image/jpeg": b"\xff\xd8\xff",
    "image/webp": b"RIFF",
}


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "version": app.version}


@app.get("/api/tutorials", response_model_exclude_none=True)
def tutorials() -> TutorialCollection:
    return list_tutorials()


@app.get("/api/tutorials/{tutorial_id}", response_model_exclude_none=True)
def tutorial_detail(tutorial_id: str) -> Tutorial:
    tutorial = get_tutorial(tutorial_id)
    if tutorial is None:
        raise HTTPException(status_code=404, detail="教程不存在。")
    return tutorial


@app.post("/api/guidance")
def guidance(req: GuidanceRequest) -> GuidanceResponse:
    try:
        return build_guidance(req)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/vlm/status")
def vlm_status() -> VlmStatusResponse:
    return get_vlm_status()


@app.post("/api/import/diagram", response_model_exclude_unset=True)
async def import_diagram(file: UploadFile) -> DiagramImportResponse:
    content_type = file.content_type or ""
    signature = IMAGE_SIGNATURES.get(content_type)
    if signature is None:
        raise HTTPException(status_code=400, detail="仅支持 PNG、JPEG 或 WebP 图片。")

    size = file.size
    if size is None:
        size = len(await file.read(MAX_DIAGRAM_BYTES + 1))
        await file.seek(0)
    if size > MAX_DIAGRAM_BYTES:
        raise HTTPException(status_code=413, detail="图片大小不能超过 10 MB。")
    if size == 0:
        raise HTTPException(status_code=400, detail="图片文件为空。")

    header = await file.read(12)
    if not header.startswith(signature) or (
        content_type == "image/webp" and header[8:12] != b"WEBP"
    ):
        raise HTTPException(status_code=400, detail="文件头与声明的图片格式不匹配。")

    if get_vlm_status().configured:
        image_bytes = header + await file.read()
        try:
            draft = await extract_diagram_draft(image_bytes, content_type, file.filename or "")
        except VlmExtractionError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from None
        notice = "AI 草案仅供成人核对，提交前须通过几何引擎校验。"
        return DiagramImportResponse(
            accepted=True,
            mode="vlm_draft",
            filename=file.filename or "",
            contentType=content_type,
            sizeBytes=size,
            width=None,
            height=None,
            message="已生成折纸图解草案。",
            notice=notice,
            nextSteps=["请核对折痕、折叠方向和步骤顺序。"],
            provider="openai-compatible",
            model=draft.model,
            draftTutorial=draft.tutorial,
            stepConfidences=draft.step_confidences,
            warnings=[notice],
        )

    return DiagramImportResponse(
        accepted=True,
        mode="demo_unconfigured",
        filename=file.filename or "",
        contentType=content_type,
        sizeBytes=size,
        width=None,
        height=None,
        message="图片格式标记和大小已通过校验。",
        notice="当前尚未配置多模态视觉大模型密钥，未运行图片识别，也未生成折纸步骤。",
        nextSteps=["可先使用内置教程练习折纸。"],
    )


FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"


@app.exception_handler(404)
async def frontend(request: Request, exc: HTTPException):
    path = request.scope["path"].lstrip("/")
    if request.method not in ("GET", "HEAD") or path.partition("/")[0] == "api":
        return await http_exception_handler(request, exc)

    try:
        root = FRONTEND_DIST.resolve()
        index = (root / "index.html").resolve()
        asset = (root / path).resolve()
        if not index.is_relative_to(root) or not asset.is_relative_to(root):
            return await http_exception_handler(request, exc)
        if not index.is_file():
            return JSONResponse({"detail": "前端尚未构建，请先构建前端。"}, status_code=404)
        return FileResponse(asset if asset.is_file() else index)
    except (OSError, RuntimeError, ValueError):
        return await http_exception_handler(request, exc)
