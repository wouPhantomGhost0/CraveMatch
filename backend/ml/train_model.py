import json
import statistics
from datetime import datetime, timezone
from pathlib import Path

import joblib
from sklearn.ensemble import RandomForestRegressor
from sklearn.feature_extraction import DictVectorizer
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

from model_utils import load_training_examples


ML_DIR = Path(__file__).resolve().parent
DATA_DIR = ML_DIR / "data" / "raw" / "Manila"
ARTIFACT_DIR = ML_DIR / "artifacts"
MODEL_PATH = ARTIFACT_DIR / "restaurant_rating_model.joblib"
METRICS_PATH = ARTIFACT_DIR / "metrics.json"


def main():
    examples = load_training_examples(DATA_DIR)
    if len(examples) < 20:
        raise ValueError(
            f"Only {len(examples)} usable rated restaurants were found; at least 20 are required."
        )
    features = [example["features"] for example in examples]
    ratings = [example["rating"] for example in examples]

    x_train, x_test, y_train, y_test = train_test_split(
        features, ratings, test_size=0.2, random_state=42
    )

    model = Pipeline(
        [
            ("features", DictVectorizer()),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=200,
                    min_samples_leaf=3,
                    random_state=42,
                    n_jobs=-1,
                ),
            ),
        ]
    )
    model.fit(x_train, y_train)

    predictions = model.predict(x_test)
    baseline_rating = statistics.median(y_train)
    model_mae = mean_absolute_error(y_test, predictions)
    baseline_mae = mean_absolute_error(
        y_test, [baseline_rating] * len(y_test)
    )

    metrics = {
        "trainedAtUtc": datetime.now(timezone.utc).isoformat(),
        "trainingRows": len(x_train),
        "testRows": len(x_test),
        "modelMae": round(float(model_mae), 4),
        "medianBaselineMae": round(float(baseline_mae), 4),
        "target": "Zomato aggregate_rating (historical human rating)",
        "features": ["cuisine tags", "average cost per person in PHP"],
        "sourceRegion": "Metro Manila, Philippines",
        "sourceDataDate": "2018 dataset release",
    }

    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, "metrics": metrics}, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")

    print(json.dumps(metrics, indent=2))
    print(f"\nSaved model: {MODEL_PATH}")
    print(f"Saved evaluation: {METRICS_PATH}")
    if model_mae >= baseline_mae:
        print(
            "Warning: this model did not beat the median-rating baseline on the "
            "held-out test data. Treat its estimates as experimental."
        )


if __name__ == "__main__":
    main()
