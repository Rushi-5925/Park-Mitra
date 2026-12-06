
import pandas as pd
import numpy as np
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"

DATA_DIR.mkdir(exist_ok=True)

rng = np.random.default_rng(42)

# Hourly occupancy patterns from 00:00 to 23:00
patterns = {

    "college": [
        3, 3, 3, 3, 3, 5,
        10, 40, 70, 90, 95, 90,
        85, 80, 75, 65, 50, 35,
        20, 10, 5, 3, 3, 3
    ],

    "mall": [
        3, 3, 3, 3, 3, 3,
        3, 4, 5, 10, 25, 40,
        55, 60, 65, 70, 75, 85,
        90, 95, 95, 80, 30, 10
    ],

    "hospital": [
        30, 25, 25, 20, 20, 25,
        35, 45, 50, 65, 80, 75,
        65, 60, 55, 55, 60, 70,
        75, 70, 60, 50, 40, 35
    ],

    "office": [
        3, 3, 3, 3, 3, 5,
        10, 30, 60, 90, 95, 95,
        90, 90, 85, 85, 80, 60,
        35, 20, 10, 5, 3, 3
    ],

    "general": [
        10, 10, 8, 8, 8, 10,
        20, 35, 50, 60, 70, 75,
        70, 65, 60, 60, 65, 70,
        65, 50, 35, 25, 15, 10
    ]
}

weekend_factors = {
    "college": 0.25,
    "mall": 1.15,
    "hospital": 0.90,
    "office": 0.20,
    "general": 0.85
}

records = []

dates = pd.date_range(
    start="2025-01-01",
    periods=365,
    freq="D"
)

for date in dates:

    day_of_week = date.dayofweek
    is_weekend = int(day_of_week >= 5)

    for category, pattern in patterns.items():

        for hour in range(24):

            occupancy = pattern[hour] / 100

            if is_weekend:
                occupancy *= weekend_factors[category]

            # Simulated daily demand variation
            occupancy += rng.normal(0, 0.05)

            occupancy = float(
                np.clip(occupancy, 0, 1)
            )

            availability_ratio = 1 - occupancy

            records.append({
                "date": date.strftime("%Y-%m-%d"),
                "hour": hour,
                "day_of_week": day_of_week,
                "is_weekend": is_weekend,
                "month": date.month,
                "organization_category": category,
                "occupancy_ratio": round(occupancy, 4),
                "availability_ratio": round(
                    availability_ratio, 4
                )
            })

df = pd.DataFrame(records)

output_path = DATA_DIR / "parking_data_v2.csv"

df.to_csv(output_path, index=False)

print("\nDataset generated successfully!")
print("Total records:", len(df))
print("Organization categories:", len(patterns))

print("\nRecords per category:")
print(df["organization_category"].value_counts())

print("\nSample records:")
print(df.head(10))

print("\nDataset saved at:", output_path)
print("Data source: Category-based synthetic data")
