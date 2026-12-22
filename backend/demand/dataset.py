
from pathlib import Path

import pandas as pd
from demand.zones import VADODARA_ZONES

from database import passenger_requests_collection


def generate_hourly_dataset():

    # Retrieve passenger requests containing zone and timestamp.
    records = list(
        passenger_requests_collection.find(
            {
                "pickup_zone": {
                    "$exists": True,
                    "$ne": "Unknown"
                },
                "requested_at": {
                    "$exists": True
                }
            },
            {
                "_id": 0,
                "pickup_zone": 1,
                "requested_at": 1,
                "passenger_count": 1
            }
        )
    )

    if not records:
        print("No valid passenger requests found.")
        return

    df = pd.DataFrame(records)

    # Convert MongoDB timestamps from UTC to Indian Standard Time.
    df["requested_at"] = pd.to_datetime(
        df["requested_at"],
        utc=True
    ).dt.tz_convert("Asia/Kolkata")

    # Extract date and hour.
    df["date"] = df["requested_at"].dt.strftime("%Y-%m-%d")
    df["hour"] = df["requested_at"].dt.hour

    # Ensure passenger counts are numeric.
    df["passenger_count"] = pd.to_numeric(
        df["passenger_count"],
        errors="coerce"
    ).fillna(1)

    # Aggregate actual passenger requests.
    observed_data = (
        df.groupby(["date", "hour", "pickup_zone"])
        .agg(
            passenger_count=("passenger_count", "sum"),
            request_count=("passenger_count", "size")
        )
        .reset_index()
    )

    # Rename pickup_zone to zone.
    observed_data.rename(
        columns={"pickup_zone": "zone"},
        inplace=True
    )

    # Get every date between the first and last recorded request.
    dates = pd.date_range(
        start=df["requested_at"].min().date(),
        end=df["requested_at"].max().date(),
        freq="D"
    ).strftime("%Y-%m-%d")

    # Create all date-hour-zone combinations.
    full_grid = pd.MultiIndex.from_product(
        [
            dates,
            range(24),
            list(VADODARA_ZONES.keys())
        ],
        names=["date", "hour", "zone"]
    ).to_frame(index=False)

    # Combine the complete grid with actual observations.
    hourly_data = full_grid.merge(
        observed_data,
        on=["date", "hour", "zone"],
        how="left"
    )

    # Identify rows containing actual observations.
    hourly_data["has_observation"] = (
        hourly_data["passenger_count"].notna()
    ).astype(int)

    # Missing observations become zero.
    hourly_data[["passenger_count", "request_count"]] = (
        hourly_data[["passenger_count", "request_count"]]
        .fillna(0)
        .astype(int)
    )

    # Sort observations chronologically.
    hourly_data.sort_values(
        ["date", "hour", "zone"],
        inplace=True
    )

    # Save the generated dataset.
    output_path = (
        Path(__file__).parent / "passenger_demand_hourly.csv"
    )

    hourly_data.to_csv(output_path, index=False)

    print("Dataset generated successfully!")
    print("Total hourly records:", len(hourly_data))
    print(
        "Actual observation rows:",
        hourly_data["has_observation"].sum()
    )
    print(
        "Generated zero-filled rows:",
        (hourly_data["has_observation"] == 0).sum()
    )
    print("Saved at:", output_path)


if __name__ == "__main__":
    generate_hourly_dataset()
