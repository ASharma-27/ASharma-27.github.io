"""
Face recognition as a representation problem (new analysis, 2026).

Dataset: the Olivetti / AT&T "ORL" faces (40 people x 10 greyscale images,
64x64), collected at AT&T Laboratories Cambridge, 1992-94, distributed for
research and teaching and bundled with scikit-learn. The script downloads it
with sklearn.datasets.fetch_olivetti_faces.

Questions:
  1. Are two photos of the same person closer, pixel for pixel, than photos of
     two different people? (distance distributions, overlap)
  2. Does a learned low-dimensional representation (PCA, "eigenfaces") separate
     identities better than raw pixels? (nearest-neighbour accuracy vs k,
     same/different verification AUC)
  3. How much does a discriminative step on top (LDA, "fisherfaces"; linear SVM)
     add?

Evaluation: for each of R random splits, 7 images per person train, 3 test.
All fitting (PCA, LDA, SVM, standardisation) uses training images only.

Writes public/data/vision.json. Individual face images are NOT written out;
only the mean face and principal components, which are averages over all 400
images.

Run from the repository root:
    python analysis/vision/eigenfaces.py
"""
import json
import pathlib

import numpy as np
from sklearn.datasets import fetch_olivetti_faces
from sklearn.decomposition import PCA
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis
from sklearn.metrics import roc_auc_score
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import LinearSVC

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "public/data/vision.json"
SEED = 2026
R = 20                      # repeated splits
KS = [1, 2, 3, 5, 8, 10, 15, 20, 30, 40, 60, 80, 100, 150, 200, 279]


def split(y, rng, n_train=7):
    tr, te = [], []
    for c in np.unique(y):
        idx = rng.permutation(np.where(y == c)[0])
        tr += list(idx[:n_train])
        te += list(idx[n_train:])
    return np.array(tr), np.array(te)


def pair_scores(Z, y):
    """Euclidean distances for all pairs; label 1 = same person."""
    d = np.sqrt(((Z[:, None, :] - Z[None, :, :]) ** 2).sum(-1))
    iu = np.triu_indices(len(y), 1)
    same = (y[:, None] == y[None, :])[iu]
    return d[iu], same


def hist(v, edges):
    h, _ = np.histogram(v, bins=edges)
    return (h / h.sum()).round(5).tolist()


def main():
    faces = fetch_olivetti_faces(shuffle=False)
    X, y = faces.data.astype(np.float64), faces.target
    n, p = X.shape
    rng = np.random.default_rng(SEED)

    # 1. Pixel distances, whole dataset (descriptive)
    dpix, same = pair_scores(X, y)
    edges = np.linspace(0, dpix.max() * 1.001, 41)
    closer = float(np.mean([
        # share of images whose nearest other image (pixels) is NOT the same person
        y[np.argsort(np.linalg.norm(X - X[i], axis=1))[1]] != y[i] for i in range(n)
    ]))
    frac_overlap = float(np.mean(dpix[~same] < np.percentile(dpix[same], 75)))

    # 2-3. Repeated splits
    acc = {"pixels_1nn": [], "pca_1nn": {k: [] for k in KS}, "fisher_1nn": [], "pca_svm": []}
    auc = {"pixels": [], "pca": [], "fisher": []}
    K_VERIFY = 40
    for r in range(R):
        tr, te = split(y, rng)
        Xtr, Xte, ytr, yte = X[tr], X[te], y[tr], y[te]

        nn = KNeighborsClassifier(1).fit(Xtr, ytr)
        acc["pixels_1nn"].append(nn.score(Xte, yte))

        # region: eigenfaces
        pca_full = PCA(n_components=max(KS), whiten=False, random_state=SEED).fit(Xtr)
        Ztr_all, Zte_all = pca_full.transform(Xtr), pca_full.transform(Xte)
        for k in KS:
            m = KNeighborsClassifier(1).fit(Ztr_all[:, :k], ytr)
            acc["pca_1nn"][k].append(m.score(Zte_all[:, :k], yte))
        # endregion: eigenfaces

        # region: fisherfaces
        # Fisherfaces: PCA to n_train - classes, then LDA to classes - 1
        k_f = len(tr) - len(np.unique(ytr))
        fisher = make_pipeline(PCA(n_components=k_f, random_state=SEED), LinearDiscriminantAnalysis())
        fisher.fit(Xtr, ytr)
        Ftr, Fte = fisher.transform(Xtr), fisher.transform(Xte)
        acc["fisher_1nn"].append(KNeighborsClassifier(1).fit(Ftr, ytr).score(Fte, yte))
        # endregion: fisherfaces

        svm = make_pipeline(PCA(n_components=100, random_state=SEED), StandardScaler(), LinearSVC(C=0.01, max_iter=20000))
        acc["pca_svm"].append(svm.fit(Xtr, ytr).score(Xte, yte))

        # Verification on TEST images only (people seen in training, unseen photos)
        for name, Z in (("pixels", Xte), ("pca", Zte_all[:, :K_VERIFY]), ("fisher", Fte)):
            d, s = pair_scores(Z, yte)
            auc[name].append(roc_auc_score(s, -d))

    ms = lambda v: [round(float(np.mean(v)), 4), round(float(np.std(v)), 4)]

    # Components from a fit on all images (for display only)
    pca_all = PCA(n_components=min(n, 279), random_state=SEED).fit(X)
    cum = np.cumsum(pca_all.explained_variance_ratio_)
    to_img = lambda v: (np.clip((v - v.min()) / (v.max() - v.min()), 0, 1) * 255).round().astype(int).tolist()
    k95 = int(np.searchsorted(cum, 0.95) + 1)

    out = {
        "n_images": int(n), "n_people": int(len(np.unique(y))), "pixels": int(p), "side": 64,
        "splits": R, "train_per_person": 7, "test_per_person": 3,
        "pixel_distance": {
            "edges": edges.round(3).tolist(),
            "same": hist(dpix[same], edges), "different": hist(dpix[~same], edges),
            "nearest_is_other_person_share": round(closer, 4),
            "different_below_same_p75_share": round(frac_overlap, 4),
        },
        "accuracy": {
            "pixels_1nn": ms(acc["pixels_1nn"]),
            "pca_1nn": [[k, *ms(acc["pca_1nn"][k])] for k in KS],
            "fisher_1nn": ms(acc["fisher_1nn"]),
            "pca100_svm": ms(acc["pca_svm"]),
        },
        "verification_auc": {k: ms(v) for k, v in auc.items()},
        "verification_k": K_VERIFY,
        "explained_variance_cum": [[i + 1, round(float(c), 4)] for i, c in enumerate(cum)],
        "components_for_95pct": k95,
        "mean_face": to_img(pca_all.mean_),
        "eigenfaces": [to_img(pca_all.components_[i]) for i in range(8)],
        "seed": SEED,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, separators=(",", ":")))
    print(f"wrote {OUT}")
    print("1-NN pixels", out["accuracy"]["pixels_1nn"], "fisher", out["accuracy"]["fisher_1nn"], "svm", out["accuracy"]["pca100_svm"])
    print("AUC", out["verification_auc"])


if __name__ == "__main__":
    main()
