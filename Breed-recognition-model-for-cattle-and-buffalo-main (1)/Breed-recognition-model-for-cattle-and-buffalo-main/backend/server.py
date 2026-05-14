from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional, Any

from ml_model.predictor import get_predictor

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Pashu AI - Breed Recognition API")
api_router = APIRouter(prefix="/api")


class Prediction(BaseModel):
    class_index: int
    label: str
    confidence: float
    breed_info: Optional[Any] = None


class PredictResponse(BaseModel):
    top_prediction: Prediction
    predictions: List[Prediction]
    is_recognized: bool
    confidence_level: str
    top_margin: float


@api_router.get("/")
async def root():
    return {"message": "Pashu AI - Indian Cattle & Buffalo Breed Recognition API"}


@api_router.get("/health")
async def health():
    try:
        predictor = get_predictor()
        return {
            "status": "ok",
            "model_loaded": True,
            "num_classes": len(predictor.labels),
            "input_shape": [int(x) for x in predictor.input_shape],
        }
    except Exception as e:
        return {"status": "error", "model_loaded": False, "error": str(e)}


@api_router.get("/breeds")
async def list_breeds(type: Optional[str] = None):
    predictor = get_predictor()
    breeds = predictor.breeds
    if type and type.lower() in ("cattle", "buffalo"):
        breeds = [b for b in breeds if b["type"].lower() == type.lower()]
    return {"breeds": breeds, "count": len(breeds)}


@api_router.get("/breeds/{breed_id}")
async def get_breed(breed_id: str):
    predictor = get_predictor()
    for b in predictor.breeds:
        if b["id"].lower() == breed_id.lower():
            return b
    raise HTTPException(status_code=404, detail="Breed not found")


@api_router.post("/predict", response_model=PredictResponse)
async def predict(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    try:
        image_bytes = await file.read()
        predictor = get_predictor()
        result = predictor.predict(image_bytes, top_k=3)
        return {
            "top_prediction": result["predictions"][0],
            "predictions": result["predictions"],
            "is_recognized": result["is_recognized"],
            "confidence_level": result["confidence_level"],
            "top_margin": result["top_margin"],
        }
    except HTTPException:
        raise
    except Exception as e:
        logging.exception("Prediction failed")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def startup_event():
    try:
        get_predictor()
        logger.info("TFLite model loaded at startup")
    except Exception as e:
        logger.exception("Model preload failed: %s", e)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
