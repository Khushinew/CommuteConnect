
import pandas as pd
import numpy as np
import joblib

from pathlib import Path

from sklearn.ensemble import RandomForestRegressor
from sklearn.dummy import DummyRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


def train_demand_model():

    # ---------------------------------
    # LOAD DATASET
    # ---------------------------------

    dataset_path = (
        Path(__file__).parent / "synthetic_passenger_demand.csv"
    )

    df = pd.read_csv(dataset_path)

    # Convert date column into datetime format.
    df["date"] = pd.to_datetime(df["date"])

    # ---------------------------------
    # DEMAND DISTRIBUTION ANALYSIS
    # ---------------------------------

    print("\nOverall Passenger Demand Statistics:")

    print(
        df["passenger_count"].describe()
    )

    print("\nAverage Demand by Zone:")

    zone_demand = df.groupby("zone")[
        "passenger_count"
    ].mean().sort_values(ascending=False)

    print(zone_demand)

    # ---------------------------------
    # FEATURE ENGINEERING
    # ---------------------------------

    # Sort data chronologically.
    df.sort_values(
        ["date", "hour", "zone"],
        inplace=True
    )

    # Create cyclical hour features.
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

    # Separate input features and prediction target.
    X = df.drop(
        columns=[
            "date",
            "passenger_count",
            "request_count",
            "data_type"
        ]
    )

    y = df["passenger_count"]

    # ---------------------------------
    # CHRONOLOGICAL TRAIN-TEST SPLIT
    # ---------------------------------

    unique_dates = sorted(df["date"].unique())

    if len(unique_dates) < 2:
        raise ValueError(
            "At least two dates are required for training."
        )

    # Use the first 80% of dates for training.
    split_index = int(len(unique_dates) * 0.8)

    training_dates = unique_dates[:split_index]
    testing_dates = unique_dates[split_index:]

    # Split without randomly mixing dates.
    train_mask = df["date"].isin(training_dates)
    test_mask = df["date"].isin(testing_dates)

    X_train = X.loc[train_mask]
    X_test = X.loc[test_mask]

    y_train = y.loc[train_mask]
    y_test = y.loc[test_mask]

    print("\nTraining observations:", len(X_train))
    print("Testing observations:", len(X_test))

    print(
        "Training period:",
        training_dates[0],
        "to",
        training_dates[-1]
    )

    print(
        "Testing period:",
        testing_dates[0],
        "to",
        testing_dates[-1]
    )

    # ---------------------------------
    # RANDOM FOREST MODEL
    # ---------------------------------

    model = RandomForestRegressor(
        n_estimators=200,
        random_state=42,
        min_samples_leaf=2,
        n_jobs=-1
    )

    print("\nTraining Random Forest model...")

    model.fit(X_train, y_train)

    print("Model training completed!")

    # Generate predictions.
    predictions = model.predict(X_test)

    # Evaluate Random Forest.
    mae = mean_absolute_error(y_test, predictions)

    rmse = np.sqrt(
        mean_squared_error(y_test, predictions)
    )

    r2 = r2_score(y_test, predictions)

    print("\nRandom Forest Model Evaluation:")
    print("MAE:", round(mae, 2))
    print("RMSE:", round(rmse, 2))
    print("R2 Score:", round(r2, 3))

    # ---------------------------------
    # BASELINE MODEL
    # ---------------------------------

    baseline_model = DummyRegressor(
        strategy="mean"
    )

    baseline_model.fit(X_train, y_train)

    baseline_predictions = baseline_model.predict(X_test)

    baseline_mae = mean_absolute_error(
        y_test,
        baseline_predictions
    )

    baseline_rmse = np.sqrt(
        mean_squared_error(
            y_test,
            baseline_predictions
        )
    )

    baseline_r2 = r2_score(
        y_test,
        baseline_predictions
    )

    print("\nBaseline Model Evaluation:")
    print("MAE:", round(baseline_mae, 2))
    print("RMSE:", round(baseline_rmse, 2))
    print("R2 Score:", round(baseline_r2, 3))

    # ---------------------------------
    # MODEL COMPARISON
    # ---------------------------------

    print("\nModel Comparison:")

    print(
        "Random Forest MAE:",
        round(mae, 2),
        "| Baseline MAE:",
        round(baseline_mae, 2)
    )

    print(
        "Random Forest RMSE:",
        round(rmse, 2),
        "| Baseline RMSE:",
        round(baseline_rmse, 2)
    )

    print(
        "Random Forest R2:",
        round(r2, 3),
        "| Baseline R2:",
        round(baseline_r2, 3)
    )

    # ---------------------------------
    # FEATURE IMPORTANCE
    # ---------------------------------

    feature_importance = pd.DataFrame({
        "Feature": X.columns,
        "Importance": model.feature_importances_
    })

    feature_importance = feature_importance.sort_values(
        by="Importance",
        ascending=False
    )

    print("\nFeature Importance:")

    print(
        feature_importance.to_string(index=False)
    )

    # ---------------------------------
    # SAVE TRAINED MODEL
    # ---------------------------------

    model_path = (
        Path(__file__).parent / "demand_model_synthetic.joblib"
    )

    joblib.dump(
        {
            "model": model,
            "feature_columns": X.columns.tolist()
        },
        model_path
    )

    print("\nModel saved successfully!")
    print("Saved at:", model_path)


if __name__ == "__main__":
    train_demand_model()
