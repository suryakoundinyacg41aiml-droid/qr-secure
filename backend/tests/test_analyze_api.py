from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_analyze_ok():
    r = client.post("/api/v1/analyze", json={"url": "https://accounts.google.com/"})
    assert r.status_code == 200
    body = r.json()
    assert body["classification"] in ("low_risk", "suspicious")
    assert body["checks"] and body["disclaimer"]
    assert body["allow_proceed"] is True


def test_analyze_rejects_script_scheme():
    r = client.post("/api/v1/analyze", json={"url": "javascript:alert(1)"})
    assert r.status_code == 422
    assert isinstance(r.json()["detail"], str)


def test_analyze_rejects_missing_and_oversized():
    assert client.post("/api/v1/analyze", json={}).status_code == 422
    assert client.post("/api/v1/analyze", json={"url": "a" * 5000}).status_code == 422