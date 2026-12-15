# Restaurant rating ML prototype

This optional Python model estimates a historical restaurant rating from cuisine
tags and estimated cost per person. It is trained on the Metro Manila Zomato
dataset in `data/raw/Manila/`. It does not learn CraveMatch group preferences
and its estimate is not a current human review or a safety/allergen assessment.

## Train on Windows

Run these commands from the repository root:

```powershell
py -m venv backend\ml\.venv
backend\ml\.venv\Scripts\python.exe -m pip install -r backend\ml\requirements.txt
backend\ml\.venv\Scripts\python.exe backend\ml\train_model.py
```

Training joins `zomato.csv` and `ratings.csv` by restaurant `id`, uses cuisine
tags and half of `average_cost_for_two` as features, and predicts
`aggregate_rating`. Unrated rows, zero-cost rows, and rows without cuisine tags
are excluded. The model is evaluated against a median-rating baseline on a
held-out test split. Review `artifacts/metrics.json`; if the model does not beat
the baseline, its estimates should be treated as experimental.

The generated model and metrics are local artifacts, not source files. The
raw Kaggle CSVs and Python virtual environment are intentionally ignored by
Git. Keep the original data files unchanged.

## Use in CraveMatch

After training, the Express match endpoint optionally runs the Python predictor
for its ranked restaurant candidates. The existing CraveMatch ranking remains
unchanged and is used if the model has not been trained or Python inference
fails. The results label this separately as an **ML estimate (Metro Manila
training data)**; it must not be presented as a restaurant's actual rating.

If the Python launcher is not on `PATH`, set `PYTHON_EXECUTABLE` to the
interpreter path before starting the backend. The backend automatically uses
`backend/ml/.venv/Scripts/python.exe` on Windows or `backend/ml/.venv/bin/python`
on Unix-like systems when that virtual environment exists.

## Limitations

The dataset is a historical Metro Manila snapshot. CraveMatch may recommend
restaurants elsewhere, so estimates can be inaccurate outside the training
region. Price is converted from cost-for-two to per-person PHP; this is only an
approximation. The model's prediction is separate from listed restaurant
ratings, group votes, and allergen filtering.
