
import pandas as pd
import numpy as np
import joblib

from pathlib import Path
from datetime import datetime

from demand.zones import VADODARA_ZONES


def predict_demand():

    # ---------------------------------
    # LOAD TRAINED MODEL
    # ---------------------------------

    model_path = (
        Path(__file__).parent / "demand_model_synthetic.joblib"
    )

    saved_data = joblib.load(model_path)

    model = saved_data["model"]
    feature_columns = saved_data["feature_columns"]

    print("Trained demand model loaded successfully!")

    # ---------------------------------
    # GET PREDICTION DATE
    # ---------------------------------

    prediction_date = input(
        "\nEnter prediction date (YYYY-MM-DD): "
    )

    prediction_date = datetime.strptime(
        prediction_date,
        "%Y-%m-%d"
    )

    day_of_week = prediction_date.weekday()

    is_weekend = int(day_of_week >= 5)

    # ---------------------------------
    # GENERATE INPUT DATA
    # ---------------------------------

    zones = list(VADODARA_ZONES.keys())

    prediction_data = pd.MultiIndex.from_product(
        [
            range(24),
            zones
        ],
        names=["hour", "zone"]
    ).to_frame(index=False)

    prediction_data["day_of_week"] = day_of_week
    prediction_data["is_weekend"] = is_weekend

    # Create cyclical hour features.
    prediction_data["hour_sin"] = np.sin(
        2 * np.pi * prediction_data["hour"] / 24
    )

    prediction_data["hour_cos"] = np.cos(
        2 * np.pi * prediction_data["hour"] / 24
    )

    # ---------------------------------
    # ENCODE ZONES
    # ---------------------------------

    prediction_data = pd.get_dummies(
        prediction_data,
        columns=["zone"],
        dtype=int
    )

    # Ensure prediction features match training features.
    prediction_data = prediction_data.reindex(
        columns=feature_columns,
        fill_value=0
    )

    # ---------------------------------
    # PREDICT PASSENGER DEMAND
    # ---------------------------------

    predictions = model.predict(prediction_data)

    prediction_data["predicted_passengers"] = predictions

    # Restore zone names for displaying results.
    prediction_data["zone"] = [
        zones[i % len(zones)]
        for i in range(len(prediction_data))
    ]

    prediction_data["hour"] = [
        i // len(zones)
        for i in range(len(prediction_data))
    ]

    # ---------------------------------
    # RANK ZONES BY HOURLY DEMAND
    # ---------------------------------

    print("\n===================================")
    print("HOURLY PASSENGER DEMAND FORECAST")
    print("===================================")

    print("Prediction date:", prediction_date.date())

    for hour in range(24):

        hourly_results = prediction_data[
            prediction_data["hour"] == hour
        ].sort_values(
            by="predicted_passengers",
            ascending=False
        )

        print(f"\nHour: {hour:02d}:00")

        for rank, (_, row) in enumerate(
            hourly_results.head(3).iterrows(),
            start=1
        ):

            print(
                f"{rank}. {row['zone']} - "
                f"{row['predicted_passengers']:.2f} "
                "predicted passengers"
            )

    # ---------------------------------
    # SAVE PREDICTIONS
    # ---------------------------------

    output_path = (
        Path(__file__).parent / "demand_predictions.csv"
    )

    prediction_data.to_csv(
        output_path,
        index=False
    )

    print("\nPredictions saved successfully!")
    print("Saved at:", output_path)


if __name__ == "__main__":
    predict_demand()
