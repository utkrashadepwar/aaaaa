"""TFLite breed predictor for Indian cattle & buffalo."""
import json
import io
from pathlib import Path
import numpy as np
from PIL import Image
from tflite_runtime.interpreter import Interpreter

ML_DIR = Path(__file__).parent
MODEL_PATH = ML_DIR / "model.tflite"
LABELS_PATH = ML_DIR / "labels.json"
BREEDS_PATH = ML_DIR / "breeds.json"


class BreedPredictor:
    def __init__(self):
        self.interpreter = Interpreter(model_path=str(MODEL_PATH))
        self.interpreter.allocate_tensors()
        self.input_details = self.interpreter.get_input_details()
        self.output_details = self.interpreter.get_output_details()
        self.input_shape = self.input_details[0]["shape"]  # [1, 224, 224, 3]
        self.input_height = int(self.input_shape[1])
        self.input_width = int(self.input_shape[2])

        with open(LABELS_PATH) as f:
            self.labels = json.load(f)["labels"]

        with open(BREEDS_PATH) as f:
            self.breeds = json.load(f)["breeds"]

        # Build label -> breed info map (case-insensitive, strip type suffix)
        self.breed_lookup = {}
        for b in self.breeds:
            keys = {b["name"].lower(), b["id"].lower()}
            for k in keys:
                self.breed_lookup[k] = b

    def _preprocess(self, image_bytes: bytes) -> np.ndarray:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        img = img.resize((self.input_width, self.input_height), Image.BILINEAR)
        arr = np.asarray(img, dtype=np.float32) / 255.0
        arr = np.expand_dims(arr, axis=0)
        return arr

    def _softmax(self, x: np.ndarray) -> np.ndarray:
        # Apply softmax in case model outputs logits
        if x.max() > 1.0 or x.min() < 0.0 or abs(x.sum() - 1.0) > 0.1:
            e = np.exp(x - x.max())
            return e / e.sum()
        return x

    def _find_breed_info(self, label: str):
        # Strip suffixes like " Buffalo" / " Cattle"
        cleaned = label.lower().replace(" buffalo", "").replace(" cattle", "").strip()
        return self.breed_lookup.get(cleaned) or self.breed_lookup.get(label.lower())

    # Thresholds for out-of-distribution detection.
    # If top-1 confidence is below LOW_CONF_THRESHOLD OR the margin between
    # top-1 and top-2 is below MARGIN_THRESHOLD, we consider the image likely
    # NOT a recognizable cattle/buffalo.
    LOW_CONF_THRESHOLD = 0.25
    MARGIN_THRESHOLD = 0.04
    HIGH_CONF_THRESHOLD = 0.60

    def predict(self, image_bytes: bytes, top_k: int = 3):
        input_data = self._preprocess(image_bytes)
        self.interpreter.set_tensor(self.input_details[0]["index"], input_data)
        self.interpreter.invoke()
        output = self.interpreter.get_tensor(self.output_details[0]["index"])[0]
        probs = self._softmax(output)

        top_indices = np.argsort(probs)[::-1][:top_k]
        results = []
        for idx in top_indices:
            label = self.labels[int(idx)] if int(idx) < len(self.labels) else f"Class {int(idx)}"
            info = self._find_breed_info(label)
            results.append({
                "class_index": int(idx),
                "label": label,
                "confidence": float(probs[int(idx)]),
                "breed_info": info,
            })

        top1 = results[0]["confidence"]
        top2 = results[1]["confidence"] if len(results) > 1 else 0.0
        margin = top1 - top2
        is_recognized = top1 >= self.LOW_CONF_THRESHOLD and margin >= self.MARGIN_THRESHOLD

        if top1 >= self.HIGH_CONF_THRESHOLD:
            confidence_level = "high"
        elif is_recognized:
            confidence_level = "medium"
        else:
            confidence_level = "low"

        return {
            "predictions": results,
            "is_recognized": bool(is_recognized),
            "confidence_level": confidence_level,
            "top_margin": float(margin),
        }


_predictor = None


def get_predictor() -> BreedPredictor:
    global _predictor
    if _predictor is None:
        _predictor = BreedPredictor()
    return _predictor
