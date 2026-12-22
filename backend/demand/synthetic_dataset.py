
import pandas as pd
import numpy as np

from pathlib import Path
from demand.zones import VADODARA_ZONES


def generate_synthetic_dataset():

    # Generate 56 consecutive dates.
    dates = pd.date_range(
        start="2026-10-01",
        periods=56,
        freq="D"
    )

    # Create every date-hour-zone combination.
    hourly_data = pd.MultiIndex.from_product(
        [
            dates,
            range(24),
            list(VADODARA_ZONES.keys())
        ],
        names=["date", "hour", "zone"]
    ).to_frame(index=False)

    # Extract day of the week.
    hourly_data["day_of_week"] = (
        hourly_data["date"].dt.dayofweek
    )

    # Identify weekends.
    hourly_data["is_weekend"] = (
        hourly_data["day_of_week"] >= 5
    ).astype(int)

    # Define assumed demand weights for each hour.
    hour_weights = {
        0: 0.1, 1: 0.1, 2: 0.1, 3: 0.1,
        4: 0.1, 5: 0.2,
        6: 1.2, 7: 1.8, 8: 1.8,
        9: 1.0, 10: 0.7, 11: 0.7,
        12: 0.8, 13: 0.8, 14: 0.7,
        15: 0.8, 16: 1.0,
        17: 1.8, 18: 2.0, 19: 1.7,
        20: 1.0, 21: 0.6, 22: 0.3,
        23: 0.1
    }

    # Define assumed demand multipliers for each zone.
    zone_weights = {
        "Alkapuri": 1.5,
        "Akota": 1.2,
        "Fatehgunj": 1.1,
        "Sayajigunj": 1.3,
        "Manjalpur": 1.0,
        "Gotri": 1.2,
        "Karelibaug": 0.9,
        "Waghodia Road": 1.0
    }

    # Define the random number generator.
    rng = np.random.default_rng(seed=42)

    # Generate passenger demand.
    passenger_counts = []
    request_counts = []

    for _, row in hourly_data.iterrows():

        hour_weight = hour_weights[row["hour"]]
        zone_weight = zone_weights[row["zone"]]

        # Assume slightly lower demand on weekends.
        weekend_weight = (
            0.75 if row["is_weekend"] == 1 else 1.0
        )

        # Calculate expected number of requests.
        expected_requests = (
            1.2
            * hour_weight
            * zone_weight
            * weekend_weight
        )

        # Generate the number of requests.
        requests = rng.poisson(expected_requests)

        # Simulate 1 to 3 passengers per request.
        passengers = sum(
            rng.integers(1, 4)
            for _ in range(requests)
        )

        request_counts.append(requests)
        passenger_counts.append(passengers)

    hourly_data["request_count"] = request_counts
    hourly_data["passenger_count"] = passenger_counts

    # Mark the data as synthetic.
    hourly_data["data_type"] = "synthetic"

    # Sort the dataset.
    hourly_data.sort_values(
        ["date", "hour", "zone"],
        inplace=True
    )

    # Save the synthetic dataset separately.
    output_path = (
        Path(__file__).parent / "synthetic_passenger_demand.csv"
    )

    hourly_data.to_csv(
        output_path,
        index=False
    )

    print("Synthetic dataset generated successfully!")
    print("Total observations:", len(hourly_data))
    print("Total simulated requests:", hourly_data["request_count"].sum())
    print("Total simulated passengers:", hourly_data["passenger_count"].sum())
    print("Saved at:", output_path)


if __name__ == "__main__":
    generate_synthetic_dataset()
