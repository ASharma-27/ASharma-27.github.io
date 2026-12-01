import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Pending, ProjectHeader, Section } from "@/components/Blocks";
import { Code } from "@/components/Code";
import { bySlug } from "@/content/projects";
import { site, describe } from "@/content/site";

const p = bySlug("mri");
export const metadata: Metadata = { title: "Brain MRI classification", description: describe(p.summary) };

function load() {
  const f = path.join(process.cwd(), "public/data/mri.json");
  return fs.existsSync(f)
    ? (JSON.parse(fs.readFileSync(f, "utf8")) as {
        split_sizes: Record<string, number>;
        test: { accuracy: number; sensitivity: number; specificity: number; auc: number; n: number; confusion: number[][] };
      })
    : null;
}

const fixes: [string, string, string][] = [
  [
    "Evaluation leaked into selection",
    "The best epoch was chosen on the validation set, and the final accuracy was reported on that same set.",
    "Three-way split (train / validation / test). The test set is used once, after training.",
  ],
  [
    "Augmentation silently switched off",
    "random_split shares one underlying dataset, so setting the validation transform also replaced the training transform.",
    "A separate dataset object for each split, each with its own transform.",
  ],
  [
    "The 'best' model wasn't saved",
    "best_model_wts = model.state_dict() stores a reference that keeps updating, so the last epoch's weights were returned.",
    "copy.deepcopy of the best state.",
  ],
  [
    "A plotting call that crashed",
    "plt.show(validation_expected, loss) referenced an undefined name.",
    "Removed; history is saved to JSON and plotted on this page.",
  ],
  [
    "Accuracy only",
    "With more tumour than non-tumour images, accuracy hides which kind of mistake the model makes.",
    "Sensitivity, specificity, ROC AUC and the confusion matrix.",
  ],
  [
    "Not reproducible",
    "No fixed seed, and the split changed each run.",
    "Fixed seeds and the split written to splits.json.",
  ],
];

export default function Mri() {
  const r = load();
  const repo = `${site.links.github}/ASharma-27.github.io/blob/main/analysis/mri`;
  return (
    <Page>
      <ProjectHeader p={p} />

      <Section n="01" title="Question">
        <p>
          Can a network pretrained on everyday photographs (ImageNet) be adapted to tell brain MRI slices with a tumour
          from those without, using only a few hundred labelled images? And how should the answer be measured so that
          it can be trusted? This is an exercise in transfer learning and evaluation, not a diagnostic tool.
        </p>
      </Section>

      <Section n="02" title="Method">
        <p>
          Transfer learning: take ResNet-50 (He et al., 2016) with its ImageNet weights, replace the final layer with a two-class
          output, and fine-tune the whole network with Adam on images resized to 224 × 224, normalised with ImageNet
          statistics, with random flips and small rotations during training.
        </p>
        <p>
          The pretrained layers already detect edges, textures and shapes. The bet is that these generic features
          transfer to MRI well enough that a small dataset can teach the rest.
        </p>
        <Code file="analysis/mri/train.py" region="model" caption="Pretrained ResNet-50 with a new two-class output layer." />
      </Section>

      <Section n="03" title="Reviewing version 1">
        <p>
          Reading my original notebook again, I found six problems. Several would make the reported accuracy look
          better than the model really is.
        </p>
        <div className="not-prose mt-6 divide-y divide-line border-y border-line">
          {fixes.map(([t, prob, fix]) => (
            <div key={t} className="grid gap-2 sm:grid-cols-[200px_1fr_1fr] sm:gap-6 py-4 text-sm">
              <div className="font-medium">{t}</div>
              <div className="text-muted"><span className="font-mono text-[0.65rem] uppercase text-[var(--plot-3)] mr-2">v1</span>{prob}</div>
              <div className="text-muted"><span className="font-mono text-[0.65rem] uppercase text-accent mr-2">v2</span>{fix}</div>
            </div>
          ))}
        </div>
        <p className="mt-6">
          The core of the fix is a three-way split, made once and saved, so the test images are never used to choose
          anything:
        </p>
        <Code file="analysis/mri/train.py" region="split" caption="Stratified train / validation / test split." />
        <Code file="analysis/mri/train.py" region="select" caption="The best epoch is chosen on validation AUC, and its weights are deep-copied so later epochs can't overwrite them." />
        <p>
          The dataset (Chakrabarty, 2019, on Kaggle) is a few hundred images from one public collection, with unknown
          scanners and patients, so results would not transfer to a hospital. Several slices may come from the same
          patient, and without patient IDs the split can&apos;t guarantee new patients in the test set, so test scores
          may still be optimistic. And a yes/no label says nothing about tumour type, size or location.
        </p>
      </Section>

      <Section n="04" title="Results">
        {r ? (
          <ul>
            <li>Test set: {r.test.n} images (train {r.split_sizes.train}, validation {r.split_sizes.val}).</li>
            <li>Accuracy {(100 * r.test.accuracy).toFixed(1)}%, sensitivity {(100 * r.test.sensitivity).toFixed(1)}%, specificity {(100 * r.test.specificity).toFixed(1)}%, ROC AUC {r.test.auc.toFixed(3)}.</li>
          </ul>
        ) : (
          <>
            <p>
              Version 2 has not been run yet. It needs the dataset and a GPU (or patience on a CPU), neither of which
              was available where this site was built. No numbers are shown until it has been.
            </p>
            <Pending
              title="Run version 2"
              items={[
                "python analysis/mri/train.py --data <path>/brain_tumor_dataset",
                "Commit public/data/mri.json and analysis/mri/splits.json; this section fills in automatically",
                "Optional: your original v1 accuracy, to show alongside",
              ]}
            />
          </>
        )}
      </Section>

      <p className="text-sm text-faint mt-10">
        Source: <a className="link" href={`${repo}/original/brain_mri_tumor_detection.py`}>version 1</a> (original
        Colab export, unchanged) and <a className="link" href={`${repo}/train.py`}>version 2</a>.
      </p>
    </Page>
  );
}
