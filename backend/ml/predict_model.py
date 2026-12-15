import json
import sys
from pathlib import Path

import joblib

from model_utils import build_feature_dict


ML_DIR = Path(__file__).resolve().parent
MODEL_PATH = ML_DIR / "artifacts" / "restaurant_rating_model.joblib"


def main():
    if not MODEL_PATH.is_file():
        raise FileNotFoundError(
            f"Trained model not found at {MODEL_PATH}. Run train_model.py first."
        )

    restaurants = json.load(sys.stdin)
    if not isinstance(restaurants, list):
        raise ValueError("Prediction input must be a JSON array.")

    bundle = joblib.load(MODEL_PATH)
    features = []
    for restaurant in restaurants:
        if not isinstance(restaurant, dict):
            raise ValueError("Each prediction input must be an object.")
        features.append(
            build_feature_dict(
                restaurant.get("cuisine", ""),
                restaurant.get("avgPrice", 0),
            )
        )

    predictions = bundle["model"].predict(features)
    results = [
        {
            "id": restaurant.get("id"),
            "mlPredictedRating": round(min(5.0, max(1.0, float(prediction))), 2),
        }
        for restaurant, prediction in zip(restaurants, predictions)
    ]
    json.dump(results, sys.stdout)


if __name__ == "__main__":
    main()
