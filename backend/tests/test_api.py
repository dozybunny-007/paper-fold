import json
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from app import vlm
from app.main import app
from app.models import Tutorial

client = TestClient(app)
SHARED_TUTORIALS = json.loads(
    (Path(__file__).resolve().parents[2] / "shared" / "tutorials.json").read_text(
        encoding="utf-8"
    )
)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "version": "0.2.0"}


@pytest.mark.parametrize("origin", ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:8000", "http://127.0.0.1:8000"])
def test_cors_preflight(origin):
    response = client.options(
        "/api/guidance",
        headers={"Origin": origin, "Access-Control-Request-Method": "POST"},
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin


def test_tutorial_collection_matches_shared_contract():
    response = client.get("/api/tutorials")
    assert response.status_code == 200
    tutorials = response.json()["tutorials"]
    assert len(tutorials) == 11
    assert {tutorial["id"] for tutorial in tutorials} == {
        "crane_3d", "boat_3d", "airplane_3d",
        "yacht", "sloth", "bird", "tulip", "fox_head", "cat", "cup", "rabbit_head_v2",
    }
    assert response.json() == SHARED_TUTORIALS


@pytest.mark.parametrize("tutorial", SHARED_TUTORIALS["tutorials"], ids=lambda t: t["id"])
def test_tutorial_detail_matches_shared_contract(tutorial):
    response = client.get(f"/api/tutorials/{tutorial['id']}")
    assert response.status_code == 200
    assert response.json() == tutorial
    assert 3 <= len(tutorial["actions"]) <= 8
    assert len(tutorial["foldFrames"]) == len(tutorial["actions"]) + 1
    assert all(frame["faces"] for frame in tutorial["foldFrames"])


def test_unknown_tutorial():
    assert client.get("/api/tutorials/unknown").status_code == 404


def test_confused_guidance_is_independent_of_replay_count():
    request = {"tutorialId": "yacht", "step": 2, "feedbackType": "confused"}
    response = client.post("/api/guidance", json=request)
    assert response.status_code == 200
    guidance = response.json()
    assert guidance["mode"] == "rule_demo"
    assert guidance["suggestedSpeed"] == "slow"
    assert guidance["suggestPreviousStep"] is False
    assert guidance["tutorialId"] == "yacht"
    assert guidance["step"] == 2
    repeated = client.post("/api/guidance", json={**request, "replayCount": 10})
    assert repeated.status_code == 200
    assert repeated.json() == guidance


@pytest.mark.parametrize(
    ("feedback_type", "title", "expected_tip"),
    [
        ("confused", "慢慢看这一折", "和屏幕比一比"),
        ("wrong_fold", "我们一起检查", "找不到折痕"),
        ("troubleshoot_crease", "一起找虚线", "虚线的两头"),
        ("troubleshoot_direction", "看看往哪边折", "顺着虚线"),
    ],
)
def test_guidance_matches_feedback(feedback_type, title, expected_tip):
    response = client.post(
        "/api/guidance",
        json={"tutorialId": "yacht", "step": 2, "feedbackType": feedback_type},
    )
    assert response.status_code == 200
    tutorial = next(t for t in SHARED_TUTORIALS["tutorials"] if t["id"] == "yacht")
    action = tutorial["actions"][1]
    guidance = response.json()
    assert guidance["mode"] == "rule_demo"
    assert guidance["title"] == title
    display_text = " ".join([guidance["title"], guidance["message"], *guidance["tips"]])
    assert "规则演示" not in display_text
    assert not any(term in display_text for term in ("谷折", "山折", "°"))
    assert action["cue"] not in display_text
    assert any(expected_tip in tip for tip in guidance["tips"])
    if feedback_type == "troubleshoot_direction":
        assert tutorial["paper"]["frontName"] in display_text
        assert tutorial["paper"]["backName"] in display_text
        assert ("往前折向自己" if action["foldType"] == "valley" else "往背面折过去") in display_text
    assert guidance["suggestPreviousStep"] == (feedback_type == "wrong_fold")


@pytest.mark.parametrize(
    ("tutorial_id", "step", "expected_status"),
    [("yacht", 0, 400), ("yacht", 8, 400), ("unknown", 1, 404)],
)
def test_invalid_guidance_target(tutorial_id, step, expected_status):
    response = client.post(
        "/api/guidance",
        json={"tutorialId": tutorial_id, "step": step, "feedbackType": "confused"},
    )
    assert response.status_code == expected_status


PNG = b"\x89PNG\r\n\x1a\n"
JPEG = b"\xff\xd8\xff"
WEBP = b"RIFF\x00\x00\x00\x00WEBP"
TEN_MIB = 10 * 1024 * 1024


def upload(filename, data, content_type):
    return client.post("/api/import/diagram", files={"file": (filename, data, content_type)})


@pytest.mark.parametrize(
    ("filename", "data", "content_type"),
    [
        ("diagram.png", PNG, "image/png"),
        ("diagram.jpg", JPEG, "image/jpeg"),
        ("diagram.webp", WEBP, "image/webp"),
    ],
)
def test_accepts_supported_image_headers(filename, data, content_type):
    response = upload(filename, data, content_type)
    assert response.status_code == 200
    result = response.json()
    assert set(result) == {
        "accepted", "mode", "filename", "contentType", "sizeBytes", "width",
        "height", "message", "notice", "nextSteps",
    }
    assert result["accepted"] is True
    assert result["mode"] == "demo_unconfigured"
    assert result["filename"] == filename
    assert result["contentType"] == content_type
    assert result["sizeBytes"] == len(data)
    assert result["width"] is None
    assert result["height"] is None
    assert "未运行图片识别" in result["notice"]


@pytest.mark.parametrize(
    ("data", "content_type"),
    [(PNG, "image/gif"), (JPEG, "image/png"), (b"RIFF1234WAVE", "image/webp")],
)
def test_rejects_invalid_mime_or_signature(data, content_type):
    assert upload("diagram.png", data, content_type).status_code == 400


def test_rejects_empty_upload():
    assert upload("empty.png", b"", "image/png").status_code == 400


@pytest.mark.parametrize(("size", "expected_status"), [(TEN_MIB, 200), (TEN_MIB + 1, 413)])
def test_upload_size_limit(size, expected_status):
    data = PNG + bytes(size - len(PNG))
    assert upload("large.png", data, "image/png").status_code == expected_status


@pytest.fixture(autouse=True)
def isolated_vlm_config(monkeypatch, tmp_path):
    for key in ("VLM_BASE_URL", "VLM_MODEL", "VLM_API_KEY"):
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setattr(vlm, "ENV_FILE", tmp_path / ".env")


def test_vlm_status(monkeypatch):
    endpoint = "/api/vlm/status"
    response = client.get(endpoint)
    assert response.status_code == 200
    assert response.json() == {
        "configured": False,
        "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
        "model": "glm-4v-flash",
    }

    vlm.ENV_FILE.write_text('VLM_API_KEY="mock-file-secret"\nVLM_MODEL=file-model\n')
    monkeypatch.setenv("VLM_MODEL", "override-model")
    response = client.get(endpoint)
    assert response.status_code == 200
    assert response.json() == {
        "configured": True,
        "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
        "model": "override-model",
    }
    assert "mock-file-secret" not in response.text
    monkeypatch.setenv("VLM_API_KEY", "")
    assert client.get(endpoint).json()["configured"] is False


@pytest.fixture
def mock_vlm(monkeypatch):
    monkeypatch.setenv("VLM_API_KEY", "mock-upstream-secret")
    original_client = httpx.AsyncClient

    def configure(handler):
        def make_client(*, timeout):
            assert timeout == 45.0
            return original_client(timeout=timeout, transport=httpx.MockTransport(handler))

        monkeypatch.setattr(vlm.httpx, "AsyncClient", make_client)

    return configure


@pytest.mark.parametrize("fenced", [False, True])
def test_import_vlm_draft(mock_vlm, fenced):
    draft = {
        "title": "对角折",
        "subtitle": "沿对角线折叠",
        "difficulty": "入门",
        "estimatedMinutes": 1,
        "actions": [{
            "foldType": "valley",
            "crease": {"start": [-1, -1], "end": [1, 1]},
            "movingPoint": [0.75, -0.25],
            "targetPoint": [0, 0],
            "shortInstruction": "沿对角线折",
            "instruction": "把纸角沿对角线折向另一侧。",
            "hint": "对齐纸角。",
            "confidence": 0.9,
        }],
    }
    content = json.dumps(draft)
    if fenced:
        content = "```json\n" + content + "\n```"

    def upstream(request):
        assert str(request.url) == "https://open.bigmodel.cn/api/paas/v4/chat/completions"
        assert request.headers["Authorization"] == "Bearer mock-upstream-secret"
        payload = json.loads(request.content)
        assert payload["model"] == "glm-4v-flash"
        assert payload["messages"][1]["content"][1]["image_url"]["url"] == (
            "data:image/png;base64,iVBORw0KGgo="
        )
        return httpx.Response(200, json={"choices": [{"message": {"content": content}}]})

    mock_vlm(upstream)
    response = upload("diagram.png", PNG, "image/png")
    assert response.status_code == 200
    result = response.json()
    assert result["mode"] == "vlm_draft"
    assert result["model"] == "glm-4v-flash"
    assert result["stepConfidences"] == [0.9]
    assert "几何引擎校验" in result["warnings"][0]
    tutorial = Tutorial.model_validate_json(json.dumps(result["draftTutorial"]))
    assert tutorial.paper.shape == "square"
    assert tutorial.finishMarks == []
    assert tutorial.actions[0].step == 1
    assert tutorial.actions[0].targetPoint == (-0.25, 0.75)


@pytest.mark.parametrize("failure", ["invalid_json", "http_500", "timeout"])
def test_import_vlm_failure(mock_vlm, failure):
    def upstream(request):
        if failure == "timeout":
            raise httpx.ReadTimeout("mock-upstream-secret", request=request)
        if failure == "http_500":
            return httpx.Response(500, text="mock-upstream-secret")
        return httpx.Response(
            200, json={"choices": [{"message": {"content": "mock-upstream-secret"}}]}
        )

    mock_vlm(upstream)
    response = upload("diagram.png", PNG, "image/png")
    assert response.status_code == 502
    assert "图片" in response.json()["detail"]
    assert "mock-upstream-secret" not in response.text


@pytest.mark.parametrize("fenced", [True, False])
def test_vlm_explanations_and_defaults(mock_vlm, fenced):
    content = json.dumps({"difficulty": "未知", "actions": [{
        "foldType": "valley",
        "crease": {"start": [-1, -1], "end": [1, 1]},
        "movingPoint": [1, -1],
    }]})
    if fenced:
        content = f"```json\n{content}\n```"
    content = f"识别结果如下：\n{content}\n请核对。"
    parsed = vlm._parse_draft(content, "test")
    assert parsed.step_confidences == [0.75]
    assert parsed.tutorial.subtitle == parsed.tutorial.title == "AI 识别折纸草案"

    def upstream(request):
        return httpx.Response(200, json={"choices": [{"message": {"content": content}}]})

    mock_vlm(upstream)
    response = upload("diagram.png", PNG, "image/png")
    assert response.status_code == 200
    result = response.json()
    assert result["mode"] == "vlm_draft"
    assert result["stepConfidences"] == [0.75]
    tutorial = Tutorial.model_validate_json(json.dumps(result["draftTutorial"]))
    assert tutorial.subtitle == tutorial.title == "AI 识别折纸草案"
    assert tutorial.difficulty == "入门"
    assert tutorial.estimatedMinutes == 2
    action = tutorial.actions[0]
    assert action.instruction == action.hint == action.shortInstruction == "第 1 步折纸"
    assert action.targetPoint == (-1, 1)


def test_frontend_hosting(tmp_path, monkeypatch):
    dist = tmp_path / "dist"
    monkeypatch.setattr("app.main.FRONTEND_DIST", dist)
    assert client.get("/").status_code == 404
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<main>PaperFold</main>")
    (dist / "assets/app.js").write_text("start()")
    outside = tmp_path / "outside"
    outside.write_text("private")
    (dist / "link").symlink_to(outside)
    for path in ("/", "/tutorials/yacht"):
        response = client.get(path)
        assert response.status_code == 200
        assert response.text == "<main>PaperFold</main>"
    assert client.get("/assets/app.js").text == "start()"
    for path in ("/%2e%2e/outside", "/link", "/api/unknown"):
        response = client.get(path)
        assert response.status_code == 404
        assert response.json() == {"detail": "Not Found"}
    assert client.get("/api/import/diagram").status_code == 405
    (dist / "index.html").unlink()
    (dist / "index.html").symlink_to(outside)
    assert client.get("/").status_code == 404


@pytest.mark.parametrize(
    ("override", "error"),
    [
        ({"confidence": 1.01}, "invalid confidence"),
        ({"confidence": -0.01}, "invalid confidence"),
        ({"movingPoint": [1.01, 0]}, "invalid coordinate"),
        ({"crease": {"start": [0, 0], "end": [0, 0]}}, "degenerate crease"),
    ],
)
def test_vlm_rejects_invalid_action(override, error):
    action = {
        "foldType": "valley",
        "crease": {"start": [-1, -1], "end": [1, 1]},
        "movingPoint": [1, -1],
        **override,
    }
    with pytest.raises(ValueError, match=error):
        vlm._parse_draft(json.dumps({"actions": [action]}), "test")
