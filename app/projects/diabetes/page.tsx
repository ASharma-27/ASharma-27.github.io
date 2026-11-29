import { Fragment } from "react";
import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Figure, Note, ProjectHeader, References, Section } from "@/components/Blocks";
import { Plot } from "@/components/Plot";
import { bySlug } from "@/content/projects";
import { site } from "@/content/site";

const p = bySlug("diabetes");
export const metadata: Metadata = { title: "Diabetes classification", description: p.summary };

type TestRes = {
  auc: number;
  accuracy: number;
  balanced_accuracy: number;
  sensitivity: number;
  specificity: number;
  precision: number;
  confusion: number[][];
  roc: [number, number][];
};

function load() {
  const read = (f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/data", f), "utf8"));
  return {
    v2: read("diabetes.json") as {
      n_train: number;
      n_test: number;
      eda: { n: number; positive_rate: number; zeros: Record<string, number> };
      cv: Record<string, Record<string, [number, number]>>;
      best_by_cv_auc: string;
      test: Record<string, TestRes>;
      lr_coefficients_standardised: Record<string, number>;
    },
    v1: read("diabetes_v1.json") as Record<string, { accuracy: number; confusion: number[][] }>,
  };
}

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;

function Confusion({ m, title }: { m: number[][]; title: string }) {
  const max = Math.max(...m.flat());
  const lab = [["TN", "FP"], ["FN", "TP"]];
  return (
    <div>
      <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-faint mb-2">{title}</div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] gap-1 text-sm font-mono max-w-[220px]">
        <span />
        <span className="text-faint text-xs text-center">pred. 0</span>
        <span className="text-faint text-xs text-center">pred. 1</span>
        {m.map((row, i) => (
          <Fragment key={i}>
            <span className="text-faint text-xs self-center pr-2">true {i}</span>
            {row.map((v, j) => (
              <span
                key={`${i}${j}`}
                className="aspect-[2/1] flex flex-col items-center justify-center rounded-[2px]"
                style={{ background: `color-mix(in srgb, var(${i === j ? "--accent" : "--plot-3"}) ${10 + (70 * v) / max}%, transparent)` }}
              >
                <span className="text-base">{v}</span>
                <span className="text-[0.62rem] text-muted">{lab[i][j]}</span>
              </span>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export default function Diabetes() {
  const { v1, v2 } = load();
  const names = Object.keys(v2.test);
  const best = v2.test[v2.best_by_cv_auc];
  const coefs = Object.entries(v2.lr_coefficients_standardised).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const lr1 = v1["Logistic regression"];
  const v1Sens = lr1.confusion[1][1] / (lr1.confusion[1][0] + lr1.confusion[1][1]);
  const repo = `${site.links.github}/ASharma-27.github.io/blob/main/analysis/diabetes`;

  return (
    <Page>
      <ProjectHeader p={p}>
        <Note label="Not medical advice">
          An educational exercise in model evaluation on a public research dataset. It is not a diagnostic tool and
          should not be used to make any health decision.
        </Note>
      </ProjectHeader>

      <Section n="01" title="Question">
        <p>
          Given a handful of routine measurements (glucose, BMI, insulin, age and others), how well can a simple model
          identify diabetes in people it has never seen, and what does &ldquo;how well&rdquo; actually mean?
        </p>
      </Section>

      <Section n="02" title="Data">
        <p>
          The Pima Indians Diabetes Database [1]: {v2.eda.n} women of Pima heritage aged 21 and over, eight clinical
          measurements each, and a diagnosis recorded within five years. {pct(v2.eda.positive_rate)} are positive, so
          a model that always says &ldquo;no&rdquo; is already {pct(1 - v2.eda.positive_rate)} accurate.
        </p>
        <p>
          Several columns use 0 where a value is missing, which is physically impossible for glucose or BMI. Count of
          zeros:{" "}
          {Object.entries(v2.eda.zeros).map(([k, v], i, a) => (
            <span key={k}>
              <span className="font-mono">{k}</span> {v}
              {i < a.length - 1 ? ", " : "."}
            </span>
          ))}{" "}
          Insulin is missing for nearly half the rows.
        </p>
      </Section>

      <Section n="03" title="Version 1 (original)">
        <p>
          My original notebook explored each feature, removed two rows by hand as outliers, trained a logistic
          regression and a Gaussian naive Bayes model on six features, and tested both on a held-out 20%. Re-running
          its modelling steps exactly gives:
        </p>
        <ul>
          {Object.entries(v1).map(([k, v]) => (
            <li key={k}>
              {k}: accuracy <span className="font-mono">{pct(v.accuracy)}</span>
            </li>
          ))}
        </ul>
        <p>
          Accuracy looks respectable, but the confusion matrix tells a different story. The logistic regression found
          only <span className="font-mono">{pct(v1Sens)}</span> of the positive cases in the test set.
        </p>
        <div className="not-prose grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-md my-6">
          {Object.entries(v1).map(([k, v]) => (
            <Confusion key={k} m={v.confusion} title={k} />
          ))}
        </div>
      </Section>

      <Section n="04" title="Version 2 (re-analysis)">
        <p>Rebuilt to be reproducible and to evaluate more honestly:</p>
        <ul>
          <li>Zeros treated as missing and imputed with the training-fold median, inside the pipeline, so nothing about the test set leaks into training.</li>
          <li>No rows removed by hand.</li>
          <li>Stratified train/test split ({v2.n_train} / {v2.n_test}), so both sets have the same share of positives.</li>
          <li>Models compared by 10 × repeated 5-fold cross-validation on the training set only; the test set is used once.</li>
          <li>Metrics that respect the imbalance: ROC AUC, balanced accuracy, sensitivity and specificity.</li>
          <li>A bug fixed: v1 printed the logistic regression&apos;s report under the naive Bayes heading.</li>
        </ul>

        <h3 className="font-serif text-lg mt-10 mb-3">Cross-validation (training set)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-[560px] w-full text-sm font-mono">
            <thead>
              <tr className="text-faint text-left text-[0.72rem] uppercase tracking-[0.08em]">
                <th className="font-normal py-2">model</th>
                <th className="font-normal py-2 text-right">ROC AUC</th>
                <th className="font-normal py-2 text-right">bal. acc.</th>
                <th className="font-normal py-2 text-right">sensitivity</th>
              </tr>
            </thead>
            <tbody>
              {names.map((n) => (
                <tr key={n} className={`border-t border-line ${n === v2.best_by_cv_auc ? "text-accent" : ""}`}>
                  <td className="py-2 font-sans">{n}</td>
                  {(["auc", "bacc", "recall"] as const).map((k) => (
                    <td key={k} className="py-2 text-right">
                      {v2.cv[n][k][0].toFixed(3)} <span className="text-faint">± {v2.cv[n][k][1].toFixed(3)}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-muted">Mean ± standard deviation over 50 folds. Highlighted: the model selected by cross-validated AUC.</p>

        <Figure
          provenance="Computed"
          caption={
            <>
              <strong>Figure 1.</strong> ROC curves on the held-out test set. The selected model ({v2.best_by_cv_auc}) reaches
              AUC <span className="font-mono">{best.auc.toFixed(3)}</span>. The diagonal is a model that guesses.
            </>
          }
        >
          <Plot
            ariaLabel="ROC curves"
            x={[0, 1]}
            y={[0, 1]}
            xLabel="false positive rate"
            yLabel="true positive rate"
            series={[
              { points: [[0, 0], [1, 1]], color: "var(--line)", dash: "3 3" },
              ...names.map((n, i) => ({
                points: v2.test[n].roc,
                color: n === v2.best_by_cv_auc ? "var(--accent)" : ["var(--faint)", "var(--plot-3)", "var(--plot-1)", "var(--faint)"][i],
                width: n === v2.best_by_cv_auc ? 2.2 : 1.2,
                opacity: n === v2.best_by_cv_auc ? 1 : 0.6,
                label: n,
              })),
            ]}
          />
        </Figure>

        <h3 className="font-serif text-lg mt-10 mb-3">Held-out test set (threshold 0.5)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-[600px] w-full text-sm font-mono">
            <thead>
              <tr className="text-faint text-left text-[0.72rem] uppercase tracking-[0.08em]">
                <th className="font-normal py-2">model</th>
                {["AUC", "accuracy", "bal. acc.", "sens.", "spec.", "precision"].map((h) => (
                  <th key={h} className="font-normal py-2 text-right">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {names.map((n) => {
                const t = v2.test[n];
                return (
                  <tr key={n} className={`border-t border-line ${n === v2.best_by_cv_auc ? "text-accent" : ""}`}>
                    <td className="py-2 font-sans">{n}</td>
                    {[t.auc, t.accuracy, t.balanced_accuracy, t.sensitivity, t.specificity, t.precision].map((v, i) => (
                      <td key={i} className="py-2 text-right">{v.toFixed(3)}</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="not-prose max-w-[220px] my-8">
          <Confusion m={best.confusion} title={`v2 selected model, test set`} />
        </div>
        <p>
          At the default threshold, every model still misses many positive cases. The ranking quality (AUC) is decent;
          the problem is where the line is drawn. Lowering the threshold would catch more cases at the cost of more
          false alarms. That trade-off is a decision about consequences, not something the data settles.
        </p>
      </Section>

      <Section n="05" title="What the model uses">
        <Figure
          provenance="Computed"
          caption={<>Standardised logistic-regression coefficients (all features, training set): the change in log-odds for a one-standard-deviation increase in each feature, holding the others fixed. Associations in this sample, not causes.</>}
        >
          <svg viewBox={`0 0 600 ${coefs.length * 30 + 20}`} className="w-full h-auto font-mono text-[11px]" role="img" aria-label="Coefficients">
            <line x1={300} x2={300} y1={0} y2={coefs.length * 30} stroke="var(--line)" />
            {coefs.map(([k, v], i) => (
              <g key={k} transform={`translate(0, ${i * 30 + 6})`}>
                <text x={150} y={12} textAnchor="end" fill="var(--muted)">{k}</text>
                <rect x={v >= 0 ? 300 : 300 + v * 200} y={2} width={Math.abs(v) * 200} height={14} fill={v >= 0 ? "var(--accent)" : "var(--plot-3)"} />
                <text x={v >= 0 ? 306 + v * 200 : 294 + v * 200} y={13} textAnchor={v >= 0 ? "start" : "end"} fill="var(--faint)">{v.toFixed(2)}</text>
              </g>
            ))}
          </svg>
        </Figure>
      </Section>

      <Section n="06" title="Limitations">
        <ul>
          <li>768 people from one population, recorded decades ago. The results say little about anyone else.</li>
          <li>Median imputation of insulin, missing for almost half the rows, is crude; the missingness itself may carry information.</li>
          <li>One train/test split gives one test estimate. With {v2.n_test} test cases, the uncertainty on each metric is several percentage points.</li>
          <li>No threshold tuning or calibration analysis yet. Both would be the next steps.</li>
        </ul>
      </Section>

      <Section n="07" title="Code">
        <ul>
          <li><a className="link" href={`${repo}/original/ml_diabetes_project.py`}>Version 1</a> (original notebook export, unchanged)</li>
          <li><a className="link" href={`${repo}/diabetes.py`}>Version 2</a>, with <a className="link" href={`${repo}/reproduce_v1.py`}>a script that reproduces v1&apos;s numbers</a></li>
        </ul>
        <div className="mt-6">
          <References
            items={[
              <>J. W. Smith, J. E. Everhart, W. C. Dickson, W. C. Knowler and R. S. Johannes, &ldquo;Using the ADAP learning algorithm to forecast the onset of diabetes mellitus,&rdquo; <em>Proceedings of the Annual Symposium on Computer Application in Medical Care</em>, 261–265, 1988.</>,
              <>T. Fawcett, &ldquo;An introduction to ROC analysis,&rdquo; <em>Pattern Recognition Letters</em> 27(8), 861–874, 2006.</>,
            ]}
          />
        </div>
      </Section>
    </Page>
  );
}
