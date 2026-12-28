
import joblib
import numpy as np
import pandas as pd

from pathlib import Path

from demand.zones import (
    VADODARA_ZONES,
    ZONE_COORDINATES
)

from demand.distance_utils import calculate_distance_km


# --------------------------------------------------
# 1. Configuration
# --------------------------------------------------

MAX_RELOCATION_DISTANCE_KM = 5.0


# --------------------------------------------------
# 2. Load the trained demand forecasting model
# --------------------------------------------------

MODEL_PATH = (
    Path(__file__).resolve().parent
    / "demand_model_synthetic.joblib"
)

saved_data = joblib.load(MODEL_PATH)

model = saved_data["model"]
feature_columns = saved_data["feature_columns"]


# --------------------------------------------------
# 3. Predict demand in all zones
# --------------------------------------------------

def predict_zone_demand(date, hour):

    date = pd.to_datetime(date)

    day_of_week = date.dayofweek
    is_weekend = int(day_of_week >= 5)

    prediction_data = []

    for zone in VADODARA_ZONES:

        row = {
            "hour": hour,
            "day_of_week": day_of_week,
            "is_weekend": is_weekend,

            "hour_sin": np.sin(
                2 * np.pi * hour / 24
            ),

            "hour_cos": np.cos(
                2 * np.pi * hour / 24
            )
        }

        for zone_name in VADODARA_ZONES:

            row[f"zone_{zone_name}"] = int(
                zone_name == zone
            )

        prediction_data.append(row)

    X = pd.DataFrame(prediction_data)

    X = X.reindex(
        columns=feature_columns,
        fill_value=0
    )

    predictions = model.predict(X)

    results = []

    for zone, prediction in zip(
        VADODARA_ZONES,
        predictions
    ):

        results.append({
            "zone": zone,
            "predicted_demand": round(
                max(0, float(prediction)), 2
            )
        })

    return results


# --------------------------------------------------
# 4. Recommend zones within relocation distance
# --------------------------------------------------

def recommend_zones(driver_zone, date, hour):

    if driver_zone not in ZONE_COORDINATES:
        raise ValueError(
            f"Unknown driver zone: {driver_zone}"
        )

    if not 0 <= hour <= 23:
        raise ValueError(
            "Hour must be between 0 and 23."
        )

    driver_coordinates = ZONE_COORDINATES[
        driver_zone
    ]

    demand_predictions = predict_zone_demand(
        date,
        hour
    )

    # Find demand in the driver's current zone.
    current_zone_demand = next(
        item["predicted_demand"]
        for item in demand_predictions
        if item["zone"] == driver_zone
    )

    recommendations = []

    for item in demand_predictions:

        zone = item["zone"]

        predicted_demand = item["predicted_demand"]

        zone_coordinates = ZONE_COORDINATES[zone]

        distance = calculate_distance_km(
            driver_coordinates,
            zone_coordinates
        )

        # Exclude zones beyond the relocation limit.
        if distance > MAX_RELOCATION_DISTANCE_KM:
            continue

        demand_advantage = (
            predicted_demand - current_zone_demand
        )

        recommendations.append({
            "zone": zone,
            "predicted_demand": predicted_demand,
            "distance_km": distance,
            "demand_advantage": round(
                demand_advantage, 2
            )
        })

    # Rank eligible zones by predicted demand.
    # If demand is equal, prefer the nearer zone.
    recommendations.sort(
        key=lambda item: (
            -item["predicted_demand"],
            item["distance_km"]
        )
    )

    return recommendations


# --------------------------------------------------
# 5. Display recommendations
# --------------------------------------------------

if __name__ == "__main__":

    print("\nDRIVER POSITIONING RECOMMENDATION")
    print("--------------------------------")

    driver_zone = input(
        "Enter driver's current zone: "
    ).strip()

    date = input(
        "Enter date (YYYY-MM-DD): "
    ).strip()

    hour = int(input(
        "Enter hour (0-23): "
    ))

    recommendations = recommend_zones(
        driver_zone,
        date,
        hour
    )

    if not recommendations:
        print("No eligible zones found.")

    else:

        print(
            f"\nMaximum relocation distance: "
            f"{MAX_RELOCATION_DISTANCE_KM} km"
        )

        print("\nELIGIBLE ZONE RANKING")
        print("--------------------------------")

        for rank, item in enumerate(
            recommendations,
            start=1
        ):

            print(
                f"\n{rank}. {item['zone']}\n"
                f"   Predicted demand: "
                f"{item['predicted_demand']}\n"
                f"   Distance: "
                f"{item['distance_km']} km\n"
                f"   Demand advantage: "
                f"{item['demand_advantage']}\n"
            )

        best_zone = recommendations[0]

        print("--------------------------------")

        if best_zone["zone"] == driver_zone:

            print(
                f"Recommendation: Stay in {driver_zone}"
            )

        else:

            print(
                f"Recommendation: Move towards "
                f"{best_zone['zone']}"
            )

            print(
                f"Potential demand advantage: "
                f"{best_zone['demand_advantage']}"
            )
