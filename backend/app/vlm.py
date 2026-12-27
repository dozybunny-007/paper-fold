import base64
import json
import os
import re
from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

import httpx

from .models import Tutorial, VlmStatusResponse

ENV_FILE = Path(__file__).resolve().parents[1] / ".env"
DEFAULT_BASE_URL = "https://open.bigmodel.cn/api/paas/v4"
DEFAULT_MODEL = "glm-4v-flash"
PAPER_DEFAULTS = {
    "shape": "square",
    "size": 1,
    "frontColor": "#F8BBD0",
    "backColor": "#C8E6C9",
    "frontName": "马卡龙粉",
    "backName": "马卡龙绿",
}

SYSTEM_PROMPT = """你是 PaperFold 折纸图解识别助手。按图解顺序提取 1 至 8 步，
只输出一个 JSON 对象，顶层包含 title、subtitle、difficulty（入门、进阶或挑战）、
estimatedMinutes（正整数）、paper（含 shape）和 actions。
坐标为归一化的 [x, y]，每轴范围 [-1, 1]，+X 向右，+Y 向下。
square 的四角为 (±1, ±1)，diamond 的四角为 (0, ±1) 和 (±1, 0)。
每步包含 foldType（valley 或 mountain）、crease（含 start 和 end 两个不同的点）、
movingPoint（当前纸张移动侧上的点，避开折痕）、shortInstruction、instruction、hint
和 confidence（0 到 1 的数值）。文字使用中文。targetPoint 由服务端计算。
仅提取图中可辨认的折叠动作。无法辨认时返回空 actions。"""


class VlmExtractionError(Exception):
    pass


@dataclass
class VlmDraftResult:
    tutorial: Tutorial
    step_confidences: list[float]
    model: str


def _read_config() -> tuple[str, str, str]:
    defaults = {
        "VLM_BASE_URL": DEFAULT_BASE_URL,
        "VLM_MODEL": DEFAULT_MODEL,
        "VLM_API_KEY": "",
    }
    try:
        lines = ENV_FILE.read_text(encoding="utf-8-sig").splitlines()
    except (OSError, UnicodeError):
        lines = []
    for line in lines:
        key, separator, value = line.strip().removeprefix("export ").partition("=")
        key = key.strip()
        if separator and key in defaults:
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
                value = value[1:-1]
            defaults[key] = value
    return (
        os.environ.get("VLM_BASE_URL", defaults["VLM_BASE_URL"]).strip(),
        os.environ.get("VLM_MODEL", defaults["VLM_MODEL"]).strip(),
        os.environ.get("VLM_API_KEY", defaults["VLM_API_KEY"]).strip(),
    )


def get_vlm_status() -> VlmStatusResponse:
    base_url, model, api_key = _read_config()
    return VlmStatusResponse(configured=bool(api_key), baseUrl=base_url, model=model)


def _point(value: object) -> tuple[float, float]:
    if not isinstance(value, list) or len(value) != 2:
        raise ValueError("invalid point")
    if any(type(coord) not in (int, float) or not -1 <= coord <= 1 for coord in value):
        raise ValueError("invalid coordinate")
    return tuple(value)


def _parse_draft(content: str, model: str) -> VlmDraftResult:
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", content, re.I | re.S)
    if fenced:
        draft = json.loads(fenced[1])
    else:
        try:
            draft = json.loads(content)
        except json.JSONDecodeError:
            start, end = content.find("{"), content.rfind("}")
            if start < 0 or end <= start:
                raise
            draft = json.loads(content[start:end + 1])
    if not isinstance(draft, dict):
        raise ValueError("expected a tutorial object")
    actions = draft["actions"]
    if not isinstance(actions, list) or not 1 <= len(actions) <= 8:
        raise ValueError("invalid action count")
    draft.setdefault("id", f"vlm-{uuid4().hex}")
    draft.setdefault("title", "AI 识别折纸草案")
    draft.setdefault("subtitle", draft["title"])
    draft.setdefault("difficulty", "入门")
    if draft["difficulty"] not in ("入门", "进阶", "挑战"):
        draft["difficulty"] = "入门"
    draft.setdefault("estimatedMinutes", max(2, len(actions)))
    draft["paper"] = {**PAPER_DEFAULTS, **draft.get("paper", {})}
    draft.setdefault("finishMarks", [])
    confidences = []
    for step, action in enumerate(actions, 1):
        confidence = action.pop("confidence", 0.75)
        if type(confidence) not in (int, float) or not 0 <= confidence <= 1:
            raise ValueError("invalid confidence")
        confidences.append(float(confidence))
        action.setdefault("step", step)
        action.setdefault("id", f"fold-{step}")
        short = action.setdefault("shortInstruction", f"第 {step} 步折纸")
        action.setdefault("instruction", short)
        action.setdefault("hint", short)
        action.setdefault("cue", short)

        crease = action["crease"]
        ax, ay = crease["start"] = _point(crease["start"])
        bx, by = crease["end"] = _point(crease["end"])
        px, py = action["movingPoint"] = _point(action["movingPoint"])
        dx, dy = bx - ax, by - ay
        length_squared = dx * dx + dy * dy
        if length_squared == 0:
            raise ValueError("degenerate crease")
        # Reflect P through its orthogonal projection onto the crease line.
        t = ((px - ax) * dx + (py - ay) * dy) / length_squared
        action["targetPoint"] = (2 * (ax + t * dx) - px, 2 * (ay + t * dy) - py)

    return VlmDraftResult(Tutorial.model_validate(draft), confidences, model)


async def extract_diagram_draft(
    image_bytes: bytes, content_type: str, filename: str
) -> VlmDraftResult:
    base_url, model, api_key = _read_config()
    if not api_key:
        raise VlmExtractionError("视觉识别服务尚未配置。")
    encoded = base64.b64encode(image_bytes).decode("ascii")
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": [
            {"type": "text", "text": f"请按 PaperFold JSON 格式识别这张折纸图解。文件名：{filename}"},
            {"type": "image_url", "image_url": {"url": f"data:{content_type};base64,{encoded}"}},
        ]},
    ]
    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(
                f"{base_url.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={"model": model, "messages": messages},
            )
            response.raise_for_status()
    except httpx.TimeoutException:
        raise VlmExtractionError("图片识别超时，请稍后再试。") from None
    except (httpx.HTTPError, httpx.InvalidURL, ValueError):
        raise VlmExtractionError("暂时无法完成图片识别，请稍后再试。") from None

    try:
        content = response.json()["choices"][0]["message"]["content"]
        if not isinstance(content, str):
            raise ValueError("expected text content")
        return _parse_draft(content, model)
    except (ValueError, TypeError, KeyError, IndexError, AttributeError):
        raise VlmExtractionError("未能从图片生成有效的折纸草案，请尝试上传步骤清晰的图解。") from None
