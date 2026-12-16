import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_history_roundtrip_and_privacy():
    h = {"X-Device-Id": str(uuid.uuid4())}
    r = client.post("/api/v1/analyze", json={"url": "https://example.com/a?token=SECRET"}, headers=h)
    assert r.status_code == 200

    items = client.get("/api/v1/history", headers=h).json()
    assert len(items) == 1
    assert "SECRET" not in items[0]["url"]  # query strings are never stored

    detail = client.get(f"/api/v1/history/{items[0]['scan_id']}", headers=h)
    assert detail.status_code == 200 and detail.json()["checks"]

    other = {"X-Device-Id": str(uuid.uuid4())}
    assert client.get("/api/v1/history", headers=other).json() == []  # isolated per device

    assert client.delete("/api/v1/history", headers=h).json()["deleted"] == 1
    assert client.get("/api/v1/history", headers=h).json() == []


def test_history_requires_valid_device_id():
    assert client.get("/api/v1/history").status_code == 400
    assert client.get("/api/v1/history", headers={"X-Device-Id": "nope"}).status_code == 400


def test_opt_out_saves_nothing():
    h = {"X-Device-Id": str(uuid.uuid4())}
    client.post("/api/v1/analyze", json={"url": "https://example.com/", "save_history": False}, headers=h)
    assert client.get("/api/v1/history", headers=h).json() == []


def test_oversized_body_rejected():
    r = client.post("/api/v1/analyze", content=b"x" * 20000,
                    headers={"Content-Type": "application/json"})
    assert r.status_code == 413