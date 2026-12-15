import csv
import re
from pathlib import Path


def build_feature_dict(cuisines, price_per_person_php):
    features = {"price_per_person_php": float(price_per_person_php)}
    for cuisine in re.split(r"[,/&]+", str(cuisines or "")):
        clean_cuisine = " ".join(cuisine.lower().split())
        if clean_cuisine:
            features[f"cuisine::{clean_cuisine}"] = 1
    return features


def _read_unique_rows(path):
    with path.open(encoding="utf-8-sig", newline="") as file:
        rows = list(csv.DictReader(file))

    indexed = {}
    for row in rows:
        row_id = row.get("id", "").strip()
        if not row_id:
            raise ValueError(f"{path.name} contains a row without an id.")
        if row_id in indexed:
            raise ValueError(f"{path.name} contains duplicate id {row_id}.")
        indexed[row_id] = row
    return indexed


def load_training_examples(data_dir):
    data_dir = Path(data_dir)
    restaurants = _read_unique_rows(data_dir / "zomato.csv")
    ratings = _read_unique_rows(data_dir / "ratings.csv")
    examples = []

    for restaurant_id, restaurant in restaurants.items():
        rating_row = ratings.get(restaurant_id)
        if rating_row is None:
            continue

        try:
            cost_for_two = float(restaurant["average_cost_for_two"])
            rating = float(rating_row["aggregate_rating"])
        except (KeyError, TypeError, ValueError):
            continue

        cuisines = restaurant.get("cuisines", "").strip()
        if not cuisines or cost_for_two <= 0 or not 0 < rating <= 5:
            continue
        if restaurant.get("currency") != "P":
            raise ValueError(
                f"Restaurant {restaurant_id} uses unsupported currency "
                f"{restaurant.get('currency')!r}; expected the dataset's Philippine peso code 'P'."
            )

        examples.append(
            {
                "features": build_feature_dict(cuisines, cost_for_two / 2),
                "rating": rating,
            }
        )

    return examples
