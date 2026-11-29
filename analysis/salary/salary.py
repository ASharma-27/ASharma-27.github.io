"""
Salary, education and experience: a regression case study (new, 2026).

Written for this site as a new version of my mentorship salary exercise, whose
original spreadsheet isn't available. Uses a public, classic dataset instead.

Data: CPS1985 — 534 workers from the May 1985 US Current Population Survey
(Berndt, 1991), via the R package AER and the Rdatasets collection.
Hourly wage in 1985 dollars; education and potential experience in years.

Run:  python analysis/salary/salary.py   ->  public/data/salary.json
"""
import json
import pathlib

import numpy as np
import pandas as pd
import statsmodels.formula.api as smf
from sklearn.model_selection import KFold

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
df = pd.read_csv(HERE / "data" / "CPS1985.csv").drop(columns="rownames")
df["lwage"] = np.log(df["wage"])

# Potential experience in this dataset is defined as age - education - 6.
exp_identity = float(np.mean(df["experience"] == df["age"] - df["education"] - 6))

# region: models
models = {
    "M1": "lwage ~ education",
    "M2": "lwage ~ education + experience + I(experience**2)",
    "M3": "lwage ~ education + experience + I(experience**2) + C(gender) + C(union) + C(sector) + C(married)",
}
fits = {k: smf.ols(f, df).fit(cov_type="HC3") for k, f in models.items()}
# endregion: models


def coef(fit, name):
    return {"b": float(fit.params[name]), "se": float(fit.bse[name]),
            "lo": float(fit.conf_int().loc[name, 0]), "hi": float(fit.conf_int().loc[name, 1])}


# Out-of-sample: 10-fold CV RMSE on log wage, repeated 20 times
# region: cv
def cv_rmse(formula, reps=20):
    out = []
    for r in range(reps):
        errs = []
        for tr, te in KFold(10, shuffle=True, random_state=r).split(df):
            m = smf.ols(formula, df.iloc[tr]).fit()
            errs.append(((df.iloc[te]["lwage"] - m.predict(df.iloc[te])) ** 2).to_numpy())
        out.append(float(np.sqrt(np.concatenate(errs).mean())))
    return [float(np.mean(out)), float(np.std(out))]
# endregion: cv

cv = {"baseline": cv_rmse("lwage ~ 1"), **{k: cv_rmse(f) for k, f in models.items()}}

# Breusch–Pagan test on M2
from statsmodels.stats.diagnostic import het_breuschpagan
m2_plain = smf.ols(models["M2"], df).fit()
bp = het_breuschpagan(m2_plain.resid, m2_plain.model.exog)

# Fitted experience profile from M2 at median education
edu = float(df["education"].median())
grid = np.arange(0, 51)
prof = m2_plain.predict(pd.DataFrame({"education": edu, "experience": grid}))
peak = float(-fits["M2"].params["experience"] / (2 * fits["M2"].params["I(experience ** 2)"]))

out = {
    "n": int(len(df)),
    "summary": {c: [float(df[c].min()), float(df[c].median()), float(df[c].max())] for c in ["wage", "education", "experience", "age"]},
    "exp_identity_share": exp_identity,
    "scatter": df[["education", "experience", "wage"]].round(3).values.tolist(),
    "education_coef": {k: coef(f, "education") for k, f in fits.items()},
    "experience_coef_M2": coef(fits["M2"], "experience"),
    "experience_sq_M2": coef(fits["M2"], "I(experience ** 2)"),
    "experience_peak_years": peak,
    "r2": {k: float(f.rsquared) for k, f in fits.items()},
    "cv_rmse_log": cv,
    "breusch_pagan_p": float(bp[1]),
    "resid_fitted_M2": np.c_[m2_plain.fittedvalues, m2_plain.resid].round(4).tolist(),
    "profile_M2": {"education": edu, "points": np.c_[grid, np.exp(prof)].round(3).tolist()},
    "m3_terms": {k: coef(fits["M3"], k) for k in fits["M3"].params.index if k != "Intercept"},
}
(ROOT / "public/data/salary.json").write_text(json.dumps(out))
for k in models:
    e = out["education_coef"][k]
    print(k, f"edu b={e['b']:.4f} [{e['lo']:.4f},{e['hi']:.4f}] R2={out['r2'][k]:.3f} cv={cv[k][0]:.4f}")
print("baseline cv", cv["baseline"], "BP p", out["breusch_pagan_p"], "peak", peak, "identity", exp_identity)
