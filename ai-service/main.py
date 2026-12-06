
from fastapi import FastAPI
from pydantic import BaseModel, Field
from datetime import date as Date
from pathlib import Path
from typing import Literal

import pandas as pd
import joblib

app = FastAPI(
    title="ParkMitra AI Service",
    description="Category-Specific Parking Prediction",
    version="3.0.0"
)

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = (
    BASE_DIR / "models" / "parking_model_v2.pkl"
)

model = joblib.load(MODEL_PATH)

Category = Literal[
    "college",
    "mall",
    "hospital",
    "office",
    "general"
]

DATA_SOURCE = "Category-based synthetic training data"


class PredictionRequest(BaseModel):
    date: Date
    hour: int = Field(ge=0, le=23)
    total_slots: int = Field(gt=0)
    organization_category: Category = "general"


class ForecastRequest(BaseModel):
    date: Date
    total_slots: int = Field(gt=0)
    organization_category: Category = "general"


@app.get("/")
def home():
    return {
        "message": "ParkMitra AI Service is running",
        "model": "Random Forest V2",
        "status": "active",
        "supported_categories": [
            "college",
            "mall",
            "hospital",
            "office",
            "general"
        ]
    }


@app.get("/health")
def health():
    return {
        "status": "OK",
        "model_loaded": True,
        "model_version": "V2",
        "model_file": MODEL_PATH.name,
        "data_source": DATA_SOURCE
    }


# Single-time parking prediction

@app.post("/predict")
def predict(request: PredictionRequest):

    day_of_week = request.date.weekday()
    is_weekend = int(day_of_week >= 5)

    input_data = pd.DataFrame([{
        "hour": request.hour,
        "day_of_week": day_of_week,
        "is_weekend": is_weekend,
        "month": request.date.month,
        "organization_category":
            request.organization_category
    }])

    # V2 directly predicts availability ratio
    availability_ratio = float(
        model.predict(input_data)[0]
    )

    availability_ratio = max(
        0, min(1, availability_ratio)
    )

    total_slots = request.total_slots

    available = int(
        round(availability_ratio * total_slots)
    )

    occupied = total_slots - available

    occupancy = round(
        (occupied / total_slots) * 100, 2
    )

    if occupancy >= 75:
        demand = "High"
    elif occupancy >= 40:
        demand = "Medium"
    else:
        demand = "Low"

    return {
        "success": True,
        "date": str(request.date),
        "hour": request.hour,
        "organization_category":
            request.organization_category,
        "total_slots": total_slots,
        "predicted_available_slots": available,
        "predicted_occupied_slots": occupied,
        "occupancy_percentage": occupancy,
        "demand_level": demand,
        "model": "Random Forest V2",
        "data_source": DATA_SOURCE,
        "prediction_type":
            "Category-specific capacity-scaled estimate"
    }


# 24-hour parking forecast

@app.post("/forecast")
def forecast(request: ForecastRequest):

    hourly_forecast = []

    for hour in range(24):

        prediction = predict(
            PredictionRequest(
                date=request.date,
                hour=hour,
                total_slots=request.total_slots,
                organization_category=
                    request.organization_category
            )
        )

        hourly_forecast.append({
            "hour": hour,
            "time": f"{hour:02d}:00",
            "available_slots":
                prediction["predicted_available_slots"],
            "occupied_slots":
                prediction["predicted_occupied_slots"],
            "occupancy_percentage":
                prediction["occupancy_percentage"],
            "demand_level":
                prediction["demand_level"]
        })

    best_time = max(
        hourly_forecast,
        key=lambda item: item["available_slots"]
    )

    peak_time = max(
        hourly_forecast,
        key=lambda item: item["occupied_slots"]
    )

    return {
        "success": True,
        "date": str(request.date),
        "organization_category":
            request.organization_category,
        "total_slots": request.total_slots,
        "hourly_forecast": hourly_forecast,
        "recommended_time": best_time,
        "peak_time": peak_time,
        "model": "Random Forest V2",
        "data_source": DATA_SOURCE
    }

# ANPR routes (existing prediction endpoints unchanged)
from anpr import router as anpr_router
app.include_router(anpr_router)
