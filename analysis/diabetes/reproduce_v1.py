"""Re-runs version 1's modelling steps exactly (no plots), to record its results for comparison."""
import json
import pathlib
import warnings

import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.naive_bayes import GaussianNB

warnings.filterwarnings("ignore")
HERE = pathlib.Path(__file__).resolve().parent
df = pd.read_csv(HERE / "data" / "diabetes.csv").drop([10, 20])
features = ["Insulin", "Glucose", "BMI", "SkinThickness", "Pregnancies", "Age"]
X_tr, X_te, y_tr, y_te = train_test_split(df[features], df["Outcome"], test_size=0.2, random_state=42)
res = {}
lr = LogisticRegression().fit(X_tr, y_tr)
p = lr.predict(X_te)
res["Logistic regression"] = {"accuracy": accuracy_score(y_te, p), "confusion": confusion_matrix(y_te, p).tolist()}
gs = GridSearchCV(GaussianNB(), {"var_smoothing": [1e-9, 1e-8, 1e-7, 1e-6, 1e-5]}, scoring="accuracy", cv=5).fit(X_tr, y_tr)
p = gs.best_estimator_.predict(X_te)
res["Gaussian naive Bayes (tuned)"] = {"accuracy": accuracy_score(y_te, p), "confusion": confusion_matrix(y_te, p).tolist()}
out = HERE.parents[1] / "public" / "data" / "diabetes_v1.json"
out.write_text(json.dumps(res, indent=1))
print(json.dumps(res))
