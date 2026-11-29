# Diabetes classification

Educational project, not a diagnostic tool.

- `original/ml_diabetes_project.py`: version 1, written during my mentorship (Colab export, unchanged).
- `diabetes.py`: version 2, a reproducible re-analysis. The docstring lists what changed and why.
- `data/diabetes.csv`: Pima Indians Diabetes Database (768 rows), the same dataset as v1.

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r analysis/diabetes/requirements.txt
python analysis/diabetes/diabetes.py   # writes public/data/diabetes.json
```
