import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Note, Pending, ProjectHeader, References, Section } from "@/components/Blocks";
import { bySlug } from "@/content/projects";
import { site } from "@/content/site";

const p = bySlug("mri");
export const metadata: Metadata = { title: "Brain MRI classification", description: p.summary };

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
      <ProjectHeader p={p}>
        <Note label="Not medical advice">
          An educational exercise in transfer learning and evaluation on a small public dataset. It is not a diagnostic
          tool.
        </Note>
      </ProjectHeader>

      <Section n="01" title="Question">
        <p>
          Can a network pretrained on everyday photographs (ImageNet) be adapted to tell brain MRI slices with a tumour
          from those without, using only a few hundred labelled images? And how should the answer be measured so that
          it can be trusted?
        </p>
      </Section>

      <Section n="02" title="Method">
        <p>
          Transfer learning: take ResNet-50 [1] with its ImageNet weights, replace the final layer with a two-class
          output, and fine-tune the whole network with Adam on images resized to 224 × 224, normalised with ImageNet
          statistics, with random flips and small rotations during training.
        </p>
        <p>
          The pretrained layers already detect edges, textures and shapes. The bet is that these generic features
          transfer to MRI well enough that a small dataset can teach the rest.
        </p>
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

      <Section n="05" title="Limitations">
        <ul>
          <li>A few hundred images from one public collection, with unknown scanners and patients. Results would not transfer to a hospital.</li>
          <li>Several slices may come from the same patient. Without patient IDs, the split can&apos;t guarantee that the test set contains new patients, so test scores may still be optimistic.</li>
          <li>A yes/no label says nothing about tumour type, size or location.</li>
        </ul>
      </Section>

      <Section n="06" title="Code and references">
        <ul>
          <li><a className="link" href={`${repo}/original/brain_mri_tumor_detection.py`}>Version 1</a> (original Colab export, unchanged)</li>
          <li><a className="link" href={`${repo}/train.py`}>Version 2</a></li>
        </ul>
        <div className="mt-6">
          <References
            items={[
              <>K. He, X. Zhang, S. Ren and J. Sun, &ldquo;Deep residual learning for image recognition,&rdquo; <em>CVPR</em>, 770–778, 2016.</>,
              <>N. Chakrabarty, &ldquo;Brain MRI Images for Brain Tumor Detection,&rdquo; Kaggle dataset, 2019.</>,
            ]}
          />
        </div>
      </Section>
    </Page>
  );
}
