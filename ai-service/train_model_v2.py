
import pandas as pd
import numpy as np
import joblib

from pathlib import Path
from sklearn.ensemble import RandomForestRegressor
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "parking_data_v2.csv"
MODEL_DIR = BASE_DIR / "models"

MODEL_DIR.mkdir(exist_ok=True)

# Load dataset
df = pd.read_csv(DATA_PATH)
df = df.sort_values(["date", "hour"])

print("Dataset loaded successfully!")
print("Total records:", len(df))

# Input features
numeric_features = [
    "hour",
    "day_of_week",
    "is_weekend",
    "month"
]

category_features = [
    "organization_category"
]

features = numeric_features + category_features

# Chronological train-test split by date
dates = sorted(df["date"].unique())
split_date = dates[int(len(dates) * 0.8)]

train = df[df["date"] < split_date]
test = df[df["date"] >= split_date]

X_train = train[features]
X_test = test[features]

y_train = train["availability_ratio"]
y_test = test["availability_ratio"]

print("\nTraining records:", len(X_train))
print("Testing records:", len(X_test))

# Encode organization categories
preprocessor = ColumnTransformer(
    transformers=[
        (
            "category",
            OneHotEncoder(handle_unknown="ignore"),
            category_features
        ),
        (
            "numeric",
            "passthrough",
            numeric_features
        )
    ]
)

# Create Random Forest model
model = Pipeline([
    ("preprocessor", preprocessor),
    ("regressor", RandomForestRegressor(
        n_estimators=100,
        max_depth=15,
        random_state=42,
        n_jobs=-1
    ))
])

# Train model
print("\nTraining organization-specific AI model...")

model.fit(X_train, y_train)

print("Model training completed!")

# Test model
predictions = np.clip(
    model.predict(X_test), 0, 1
)

mae = mean_absolute_error(y_test, predictions)
rmse = np.sqrt(
    mean_squared_error(y_test, predictions)
)
r2 = r2_score(y_test, predictions)

print("\n===== MODEL PERFORMANCE =====")
print(f"MAE: {mae * 100:.2f} percentage points")
print(f"RMSE: {rmse * 100:.2f} percentage points")
print(f"R2 Score: {r2:.4f}")

# Save new model
model_path = MODEL_DIR / "parking_model_v2.pkl"

joblib.dump(model, model_path)

print("\nModel saved successfully!")
print("Model path:", model_path)

# Compare predictions across categories
categories = [
    "college",
    "mall",
    "hospital",
    "office",
    "general"
]

print("\n===== CATEGORY-WISE PREDICTION =====")
print("Monday | 10:00 AM | 100 Total Slots")

for category in categories:

    sample = pd.DataFrame([{
        "hour": 10,
        "day_of_week": 0,
        "is_weekend": 0,
        "month": 12,
        "organization_category": category
    }])

    ratio = float(
        np.clip(model.predict(sample)[0], 0, 1)
    )

    available = round(ratio * 100)
    occupied = 100 - available

    print(
        f"{category.upper()}: "
        f"Available = {available}, "
        f"Occupied = {occupied}"
    )

print("\nData source: Category-based synthetic data")
