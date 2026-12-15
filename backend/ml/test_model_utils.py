import csv
import tempfile
import unittest
from pathlib import Path

from model_utils import build_feature_dict, load_training_examples


class ModelUtilsTests(unittest.TestCase):
    def test_feature_dict_splits_cuisine_tags_and_normalizes_case(self):
        features = build_feature_dict("Japanese, Ramen & Cafe", 250)

        self.assertEqual(features["price_per_person_php"], 250.0)
        self.assertEqual(features["cuisine::japanese"], 1)
        self.assertEqual(features["cuisine::ramen"], 1)
        self.assertEqual(features["cuisine::cafe"], 1)

    def test_loader_joins_by_id_converts_cost_and_skips_unrated_rows(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            data_dir = Path(temp_dir)
            self._write_csv(
                data_dir / "zomato.csv",
                ["id", "average_cost_for_two", "cuisines", "currency"],
                [
                    ["r1", "500", "Japanese, Ramen", "P"],
                    ["r2", "800", "Filipino", "P"],
                ],
            )
            self._write_csv(
                data_dir / "ratings.csv",
                ["id", "aggregate_rating"],
                [["r2", "4.2"], ["r1", "0"]],
            )

            examples = load_training_examples(data_dir)

        self.assertEqual(len(examples), 1)
        self.assertEqual(examples[0]["features"]["price_per_person_php"], 400.0)
        self.assertEqual(examples[0]["rating"], 4.2)

    @staticmethod
    def _write_csv(path, headers, rows):
        with path.open("w", encoding="utf-8", newline="") as file:
            writer = csv.writer(file)
            writer.writerow(headers)
            writer.writerows(rows)


if __name__ == "__main__":
    unittest.main()
