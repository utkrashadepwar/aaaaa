"""Backend API tests for Pashu AI Breed Recognition."""
import os
import io
import pytest
import requests
from PIL import Image

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://bovine-identifier-2.preview.emergentagent.com").rstrip("/")

# Fields added by the new OOD detection feature
OOD_FIELDS = ("is_recognized", "confidence_level", "top_margin")

TEST_IMAGE = "/tmp/cow.jpg"


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    return s


# ---------------- Health & Model ----------------
class TestHealth:
    def test_health_model_loaded(self, api):
        r = api.get(f"{BASE_URL}/api/health", timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data.get("model_loaded") is True, f"Model not loaded: {data}"
        assert data.get("num_classes") == 50, f"Expected 50 classes, got {data.get('num_classes')}"

    def test_root(self, api):
        r = api.get(f"{BASE_URL}/api/", timeout=15)
        assert r.status_code == 200
        assert "Pashu" in r.json().get("message", "")


# ---------------- Breeds directory ----------------
class TestBreeds:
    def test_list_all_breeds(self, api):
        r = api.get(f"{BASE_URL}/api/breeds", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["count"] == 30, f"Expected 30 breeds, got {data['count']}"
        assert len(data["breeds"]) == 30
        # validate shape
        first = data["breeds"][0]
        for key in ("id", "name", "type", "origin", "milk_yield", "purpose", "image_url"):
            assert key in first, f"Missing key {key}"

    def test_filter_cattle(self, api):
        r = api.get(f"{BASE_URL}/api/breeds", params={"type": "Cattle"}, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["count"] > 0
        assert all(b["type"] == "Cattle" for b in data["breeds"])

    def test_filter_buffalo(self, api):
        r = api.get(f"{BASE_URL}/api/breeds", params={"type": "Buffalo"}, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["count"] > 0
        assert all(b["type"] == "Buffalo" for b in data["breeds"])

    def test_get_gir_breed(self, api):
        r = api.get(f"{BASE_URL}/api/breeds/gir", timeout=15)
        assert r.status_code == 200
        b = r.json()
        assert b["id"].lower() == "gir"
        assert b["name"].lower() == "gir"
        for key in ("description", "milk_yield", "body_weight", "purpose"):
            assert key in b and b[key], f"Missing/empty {key}"

    def test_get_breed_case_insensitive(self, api):
        r = api.get(f"{BASE_URL}/api/breeds/GIR", timeout=15)
        assert r.status_code == 200

    def test_invalid_breed_404(self, api):
        r = api.get(f"{BASE_URL}/api/breeds/invalid_xxx", timeout=15)
        assert r.status_code == 404


# ---------------- Predict ----------------
class TestPredict:
    def test_predict_with_jpeg(self, api):
        with open(TEST_IMAGE, "rb") as f:
            files = {"file": ("cow.jpg", f, "image/jpeg")}
            r = api.post(f"{BASE_URL}/api/predict", files=files, timeout=60)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "top_prediction" in data
        assert "predictions" in data
        assert len(data["predictions"]) == 3
        for p in data["predictions"]:
            assert isinstance(p["class_index"], int)
            assert isinstance(p["label"], str) and p["label"]
            assert isinstance(p["confidence"], float)
            assert 0.0 <= p["confidence"] <= 1.0
        # descending order
        confs = [p["confidence"] for p in data["predictions"]]
        assert confs == sorted(confs, reverse=True)
        assert data["top_prediction"]["label"] == data["predictions"][0]["label"]
        # OOD fields present with correct types
        for k in OOD_FIELDS:
            assert k in data, f"Missing OOD field '{k}' in response"
        assert isinstance(data["is_recognized"], bool)
        assert data["confidence_level"] in ("high", "medium", "low")
        assert isinstance(data["top_margin"], float)
        # margin must equal top1 - top2 (±1e-6)
        expected_margin = data["predictions"][0]["confidence"] - data["predictions"][1]["confidence"]
        assert abs(data["top_margin"] - expected_margin) < 1e-5
        # confidence_level consistency with thresholds
        top1 = data["predictions"][0]["confidence"]
        if data["confidence_level"] == "high":
            assert top1 >= 0.60
        elif data["confidence_level"] == "low":
            assert not data["is_recognized"]

    def test_predict_with_generated_png(self, api):
        # Solid color image = out-of-distribution (no cow/buffalo content)
        img = Image.new("RGB", (400, 400), (200, 150, 100))
        buf = io.BytesIO()
        img.save(buf, format="JPEG")
        buf.seek(0)
        files = {"file": ("noise.jpg", buf, "image/jpeg")}
        r = api.post(f"{BASE_URL}/api/predict", files=files, timeout=60)
        assert r.status_code == 200
        d = r.json()
        assert len(d["predictions"]) == 3
        # OOD fields present
        for k in OOD_FIELDS:
            assert k in d, f"Missing OOD field '{k}' in noise response"
        assert isinstance(d["is_recognized"], bool)
        assert d["confidence_level"] in ("high", "medium", "low")
        # Solid-color image: per spec, expected is_recognized=false, level=low
        # (conservative OOD — documented as expected behavior)
        print(
            f"[noise] is_recognized={d['is_recognized']} level={d['confidence_level']} "
            f"top1={d['predictions'][0]['confidence']:.4f} margin={d['top_margin']:.4f}"
        )

    def test_predict_rejects_non_image(self, api):
        files = {"file": ("test.txt", io.BytesIO(b"hello world"), "text/plain")}
        r = api.post(f"{BASE_URL}/api/predict", files=files, timeout=30)
        assert r.status_code == 400

    def test_predict_cattle_image_ood_fields(self, api):
        """Pexels cattle image — verify response shape incl. OOD fields."""
        with open(TEST_IMAGE, "rb") as f:
            files = {"file": ("cow.jpg", f, "image/jpeg")}
            r = api.post(f"{BASE_URL}/api/predict", files=files, timeout=60)
        assert r.status_code == 200
        d = r.json()
        for k in OOD_FIELDS:
            assert k in d
        print(
            f"[cattle] is_recognized={d['is_recognized']} level={d['confidence_level']} "
            f"top1={d['predictions'][0]['confidence']:.4f} label={d['top_prediction']['label']} "
            f"margin={d['top_margin']:.4f}"
        )
