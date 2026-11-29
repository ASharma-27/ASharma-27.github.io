"""
Diabetes classification, version 2 (reproducible re-analysis).

Educational project. Not a medical or diagnostic tool.

Data: Pima Indians Diabetes Database (768 women of Pima heritage, aged 21+),
originally from the US National Institute of Diabetes and Digestive and Kidney
Diseases; Smith et al. (1988). Same columns as the original project's diabetes.csv.

What changed from version 1 (original/ml_diabetes_project.py):
  * Physiologically impossible zeros (Glucose, BloodPressure, SkinThickness,
    Insulin, BMI) are treated as missing and imputed with the training-fold
    median, inside the pipeline, so no test information leaks into training.
  * Arbitrary removal of rows 10 and 20 as "outliers" is dropped.
  * Features are standardised for logistic regression.
  * The split is stratified, and model comparison uses repeated stratified
    5-fold cross-validation on the training set; the held-out test set is used
    once, at the end.
  * Metrics beyond accuracy: ROC AUC, balanced accuracy, sensitivity
    (recall for the positive class), specificity, precision.
  * Fixes a v1 bug where the first Naive Bayes report printed the logistic
    regression's classification report.

Run:  python analysis/diabetes/diabetes.py
Writes public/data/diabetes.json, which the website page reads.
"""
import json
import pathlib

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (balanced_accuracy_score, confusion_matrix, precision_score, recall_score,
                             roc_auc_score, roc_curve, accuracy_score)
from sklearn.model_selection import RepeatedStratifiedKFold, cross_validate, train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

SEED = 42
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]

df = pd.read_csv(HERE / "data" / "diabetes.csv")
target = "Outcome"
zero_is_missing = ["Glucose", "BloodPressure", "SkinThickness", "Insulin", "BMI"]

# --- Exploratory summary -----------------------------------------------------
eda = {
    "n": int(len(df)),
    "positive_rate": float(df[target].mean()),
    "zeros": {c: int((df[c] == 0).sum()) for c in zero_is_missing},
    "means_by_outcome": {
        c: [float(df.loc[df[target] == k, c].replace(0, np.nan).mean() if c in zero_is_missing
                  else df.loc[df[target] == k, c].mean()) for k in (0, 1)]
        for c in df.columns if c != target
    },
}

# region: missing
X = df.drop(columns=target).copy()
for c in zero_is_missing:
    X[c] = X[c].replace(0, np.nan)
# endregion: missing
y = df[target].values

# v1 used: Insulin, Glucose, BMI, SkinThickness, Pregnancies, Age
v1_features = ["Insulin", "Glucose", "BMI", "SkinThickness", "Pregnancies", "Age"]
all_features = list(X.columns)

X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=SEED)


# region: pipeline
def pipe(model, features, scale):
    steps = [("impute", SimpleImputer(strategy="median"))]
    if scale:
        steps.append(("scale", StandardScaler()))
    steps.append(("model", model))
    pre = ColumnTransformer([("sel", "passthrough", features)])
    return Pipeline([("select", pre)] + steps)


candidates = {
    "Logistic regression (v1 features)": pipe(LogisticRegression(max_iter=1000), v1_features, True),
    "Logistic regression (all features)": pipe(LogisticRegression(max_iter=1000), all_features, True),
    "Gaussian naive Bayes (v1 features)": pipe(GaussianNB(), v1_features, False),
    "Gaussian naive Bayes (all features)": pipe(GaussianNB(), all_features, False),
}
# endregion: pipeline

# region: cv
cv = RepeatedStratifiedKFold(n_splits=5, n_repeats=10, random_state=SEED)
scoring = {"auc": "roc_auc", "bacc": "balanced_accuracy", "acc": "accuracy", "recall": "recall"}
cv_results = {}
for name, model in candidates.items():
    r = cross_validate(model, X_tr, y_tr, cv=cv, scoring=scoring)
    cv_results[name] = {k: [float(np.mean(r[f"test_{k}"])), float(np.std(r[f"test_{k}"]))] for k in scoring}

best = max(cv_results, key=lambda k: cv_results[k]["auc"][0])
# endregion: cv

test = {}
for name, model in candidates.items():
    model.fit(X_tr, y_tr)
    p = model.predict_proba(X_te)[:, 1]
    pred = (p >= 0.5).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_te, pred).ravel()
    fpr, tpr, _ = roc_curve(y_te, p)
    test[name] = {
        "auc": float(roc_auc_score(y_te, p)),
        "accuracy": float(accuracy_score(y_te, pred)),
        "balanced_accuracy": float(balanced_accuracy_score(y_te, pred)),
        "sensitivity": float(recall_score(y_te, pred)),
        "specificity": float(tn / (tn + fp)),
        "precision": float(precision_score(y_te, pred)),
        "confusion": [[int(tn), int(fp)], [int(fn), int(tp)]],
        "roc": [[float(a), float(b)] for a, b in zip(fpr, tpr)],
    }

# Standardised logistic-regression coefficients (all features), fitted on training data
lr = candidates["Logistic regression (all features)"]
coefs = dict(zip(all_features, map(float, lr.named_steps["model"].coef_[0])))

out = {
    "dataset": "Pima Indians Diabetes Database (Smith et al., 1988)",
    "seed": SEED,
    "n_train": int(len(y_tr)),
    "n_test": int(len(y_te)),
    "eda": eda,
    "cv": cv_results,
    "best_by_cv_auc": best,
    "test": test,
    "lr_coefficients_standardised": coefs,
}
dest = ROOT / "public" / "data" / "diabetes.json"
dest.parent.mkdir(parents=True, exist_ok=True)
dest.write_text(json.dumps(out, indent=1))
print("best by CV AUC:", best)
for k, v in test.items():
    print(f"{k:40s} AUC {v['auc']:.3f}  bal.acc {v['balanced_accuracy']:.3f}  sens {v['sensitivity']:.3f}  spec {v['specificity']:.3f}")
print("wrote", dest)
