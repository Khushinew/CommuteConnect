
import pandas as pd
import numpy as np


def add_time_features(df):

    # Convert the date column into datetime format.
    df["date"] = pd.to_datetime(df["date"])

    # Extract the day of the week.
    df["day_of_week"] = df["date"].dt.dayofweek

    # Identify weekends.
    df["is_weekend"] = (
        df["day_of_week"] >= 5
    ).astype(int)

    # Represent hour as a cyclical feature.
    df["hour_sin"] = np.sin(
        2 * np.pi * df["hour"] / 24
    )

    df["hour_cos"] = np.cos(
        2 * np.pi * df["hour"] / 24
    )

    # Convert zone names into numerical features.
    df = pd.get_dummies(
        df,
        columns=["zone"],
        dtype=int
    )

    return df


if __name__ == "__main__":

    from pathlib import Path

    print("Feature engineering script started")

    # Load the generated hourly dataset.
    dataset_path = (
        Path(__file__).parent / "passenger_demand_hourly.csv"
    )

    df = pd.read_csv(dataset_path)

    # Retain only rows containing actual observations.
    df = df[df["has_observation"] == 1].copy()

    # Generate additional time and zone features.
    df = add_time_features(df)

    # Separate input features (X) and prediction target (y).
    X = df.drop(
        columns=[
            "date",
            "passenger_count",
            "request_count",
            "has_observation"
        ]
    )

    y = df["passenger_count"]

    # Display processed dataset.
    print("\nProcessed dataset:")
    print(df.head(10))

    print("\nDataset columns:")
    print(df.columns.tolist())

    # Display input features and target.
    print("\nInput features (X):")
    print(X.head())

    print("\nTarget (y):")
    print(y.head())

    # Display dataset dimensions.
    print("\nShapes:")
    print("X:", X.shape)
    print("y:", y.shape)

    print("\nNumber of observations:", len(X))
    print("Number of input features:", X.shape[1])
    print("Number of target values:", len(y))

    # Display date distribution.
    print("\nDates in dataset:")
    print(df["date"].unique())

    print("\nObservations per date:")
    print(df.groupby("date").size())

    # Check for missing target values.
    print("\nMissing target values:")
    print(df["passenger_count"].isna().sum())
