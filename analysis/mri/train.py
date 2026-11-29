"""
Brain MRI tumour classification, version 2 (not yet run).

Educational project. Not a medical or diagnostic tool.

Expects the public "Brain MRI Images for Brain Tumor Detection" dataset laid
out as  DATA_DIR/yes/*.jpg  and  DATA_DIR/no/*.jpg  (the same layout as v1).

Changes from version 1 (original/brain_mri_tumor_detection.py):
  * Train/validation/test split, stratified by class. v1 chose the best epoch
    on the validation set and then reported accuracy on that same set, which
    is optimistic; v2 reports a test set that never influenced training.
  * Separate dataset objects per split. In v1, random_split shared one
    underlying ImageFolder, so setting the validation transform also switched
    off augmentation for training.
  * The best weights are deep-copied. In v1, `best_model_wts = model.state_dict()`
    kept a reference that kept changing, so the "best" model was the last one.
  * Removes `plt.show(validation_expected, loss)`, which raised a NameError.
  * Fixed seeds, deterministic split saved to splits.json for reproducibility.
  * Reports sensitivity, specificity and ROC AUC, not only accuracy.
  * Uses the torchvision weights API (`pretrained=True` is deprecated).

Run:
  pip install -r analysis/mri/requirements.txt
  python analysis/mri/train.py --data path/to/brain_tumor_dataset --epochs 15
Writes public/data/mri.json for the website.
"""
import argparse
import copy
import json
import pathlib
import random

import numpy as np
import torch
import torch.nn as nn
from PIL import Image
from sklearn.metrics import confusion_matrix, roc_auc_score
from sklearn.model_selection import train_test_split
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms

ROOT = pathlib.Path(__file__).resolve().parents[2]
MEAN, STD = [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]
TF_TRAIN = transforms.Compose([
    transforms.Resize((224, 224)), transforms.RandomHorizontalFlip(), transforms.RandomRotation(10),
    transforms.ToTensor(), transforms.Normalize(MEAN, STD)])
TF_EVAL = transforms.Compose([transforms.Resize((224, 224)), transforms.ToTensor(), transforms.Normalize(MEAN, STD)])


class Files(Dataset):
    def __init__(self, items, tf):
        self.items, self.tf = items, tf

    def __len__(self):
        return len(self.items)

    def __getitem__(self, i):
        path, label = self.items[i]
        return self.tf(Image.open(path).convert("RGB")), label


def seed_all(s):
    random.seed(s); np.random.seed(s); torch.manual_seed(s)


def evaluate(model, loader, device):
    model.eval()
    ps, ys = [], []
    with torch.no_grad():
        for x, y in loader:
            p = torch.softmax(model(x.to(device)), 1)[:, 1]
            ps += p.cpu().tolist(); ys += y.tolist()
    ps, ys = np.array(ps), np.array(ys)
    pred = (ps >= 0.5).astype(int)
    tn, fp, fn, tp = confusion_matrix(ys, pred, labels=[0, 1]).ravel()
    return {
        "accuracy": float((tp + tn) / len(ys)),
        "sensitivity": float(tp / (tp + fn)) if tp + fn else None,
        "specificity": float(tn / (tn + fp)) if tn + fp else None,
        "auc": float(roc_auc_score(ys, ps)) if len(set(ys)) == 2 else None,
        "confusion": [[int(tn), int(fp)], [int(fn), int(tp)]],
        "n": int(len(ys)),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--epochs", type=int, default=15)
    ap.add_argument("--seed", type=int, default=42)
    a = ap.parse_args()
    seed_all(a.seed)
    d = pathlib.Path(a.data)
    items = [(str(p), 1) for p in sorted((d / "yes").iterdir())] + [(str(p), 0) for p in sorted((d / "no").iterdir())]
    labels = [y for _, y in items]
    # region: split
    tr, te = train_test_split(items, test_size=0.2, stratify=labels, random_state=a.seed)
    tr, va = train_test_split(tr, test_size=0.2, stratify=[y for _, y in tr], random_state=a.seed)
    # endregion: split
    (ROOT / "analysis/mri/splits.json").write_text(json.dumps({"train": tr, "val": va, "test": te}, indent=0))

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    dl = lambda it, tf, sh: DataLoader(Files(it, tf), batch_size=32, shuffle=sh)
    loaders = {"train": dl(tr, TF_TRAIN, True), "val": dl(va, TF_EVAL, False), "test": dl(te, TF_EVAL, False)}

    # region: model
    model = models.resnet50(weights=models.ResNet50_Weights.IMAGENET1K_V2)
    model.fc = nn.Linear(model.fc.in_features, 2)
    # endregion: model
    model = model.to(device)
    opt = torch.optim.Adam(model.parameters(), lr=1e-4)
    loss_fn = nn.CrossEntropyLoss()

    history, best, best_auc = [], None, -1.0
    for epoch in range(a.epochs):
        model.train()
        total = 0.0
        for x, y in loaders["train"]:
            x, y = x.to(device), y.to(device)
            opt.zero_grad()
            loss = loss_fn(model(x), y)
            loss.backward(); opt.step()
            total += loss.item() * len(y)
        # region: select
        v = evaluate(model, loaders["val"], device)
        history.append({"epoch": epoch + 1, "train_loss": total / len(tr), **{f"val_{k}": v[k] for k in ("accuracy", "auc")}})
        print(history[-1])
        if (v["auc"] or 0) > best_auc:
            best_auc, best = v["auc"] or 0, copy.deepcopy(model.state_dict())
        # endregion: select

    model.load_state_dict(best)
    out = {"split_sizes": {k: len(v) for k, v in (("train", tr), ("val", va), ("test", te))},
           "history": history, "test": evaluate(model, loaders["test"], device), "seed": a.seed}
    (ROOT / "public/data/mri.json").write_text(json.dumps(out, indent=1))
    print("test:", out["test"])


if __name__ == "__main__":
    main()
