import { describe } from "@/content/site";
import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Figure, Pending, ProjectHeader, Section } from "@/components/Blocks";
import { Plot, type Series } from "@/components/Plot";
import { Tex } from "@/components/Tex";
import { bySlug } from "@/content/projects";
import { brassBuoyancy, waterDensityKell } from "@/lib/num/physics";

const p = bySlug("buoyancy");
export const metadata: Metadata = { title: "Temperature, density and buoyancy", description: describe(p.summary) };

/** IA data: public/data/buoyancy.csv — temperature_C, weight_air_N, weight_water_{1,2,3}_N */
function loadData() {
  const [, ...rows] = fs.readFileSync(path.join(process.cwd(), "public/data/buoyancy.csv"), "utf8").trim().split(/\r?\n/);
  return rows.map((r) => {
    const [T, air, ...w] = r.split(",").map(Number);
    const fb = w.map((x) => +(air - x).toFixed(2));
    const mean = fb.reduce((a, b) => a + b, 0) / fb.length;
    const half = (Math.max(...fb) - Math.min(...fb)) / 2;
    return { T, air, w, fb, mean, half };
  });
}

function linfit(x: number[], y: number[]) {
  const n = x.length;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  const sxx = x.reduce((s, v) => s + (v - mx) ** 2, 0);
  const m = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / sxx;
  const b = my - m * mx;
  const ssr = y.reduce((s, v, i) => s + (v - (m * x[i] + b)) ** 2, 0);
  const sst = y.reduce((s, v) => s + (v - my) ** 2, 0);
  return { m, b, r2: 1 - ssr / sst };
}

function Apparatus() {
  return (
    <svg viewBox="0 0 520 300" className="w-full h-auto font-mono text-[10.5px]" role="img" aria-label="Apparatus sketch">
      <line x1={60} x2={460} y1={30} y2={30} stroke="var(--fg)" strokeWidth={2} />
      <line x1={120} x2={120} y1={30} y2={270} stroke="var(--fg)" strokeWidth={2} />
      <rect x={200} y={40} width={90} height={36} rx={2} fill="var(--panel)" stroke="var(--fg)" />
      <text x={245} y={56} textAnchor="middle" fill="var(--fg)">PASCO force</text>
      <text x={245} y={69} textAnchor="middle" fill="var(--fg)">sensor ±0.01 N</text>
      <line x1={245} x2={245} y1={30} y2={40} stroke="var(--fg)" />
      <line x1={245} x2={245} y1={76} y2={182} stroke="var(--fg)" />
      <path d="M180 110 L180 250 Q180 262 192 262 L298 262 Q310 262 310 250 L310 110" fill="none" stroke="var(--fg)" strokeWidth={1.5} />
      <rect x={181} y={130} width={128} height={131} fill="var(--accent)" opacity={0.12} />
      <line x1={181} x2={309} y1={130} y2={130} stroke="var(--accent)" />
      <text x={186} y={124} fill="var(--accent)">800 mL</text>
      <rect x={232} y={182} width={26} height={30} fill="var(--fg)" opacity={0.75} />
      <text x={200} y={230} fill="var(--muted)">200 g brass</text>
      <line x1={290} x2={290} y1={92} y2={235} stroke="var(--plot-3)" strokeWidth={3} strokeLinecap="round" />
      <text x={298} y={98} fill="var(--plot-3)">temperature probe ±0.5 °C</text>
      <rect x={160} y={268} width={170} height={14} fill="var(--panel)" stroke="var(--line)" />
      <text x={245} y={278} textAnchor="middle" fill="var(--muted)">hot plate</text>
      <text x={340} y={170} fill="var(--muted)">F_b = W_air − W_water(T)</text>
    </svg>
  );
}

const errors: [string, string, string][] = [
  ["Convection currents", "Heating from below drives vertical flow past the mass, adding a drag force the sensor can't tell apart from buoyancy. Grows with temperature.", "Thermostatic circulating bath instead of a hot plate, so the water is the same temperature throughout."],
  ["Bubbles on the mass", "Dissolved air comes out of solution as water heats and clings to the brass, changing the displaced volume.", "Degassed water, or a wetting agent to stop bubbles sticking."],
  ["Thermal stratification", "The bottom of the beaker runs hotter than the top, so the probe and the mass can sit at different temperatures.", "Stir between readings (stirrer off while measuring) and use two probes to measure the vertical gradient."],
  ["Sensor drift", "The force sensor's electronics sit above a hot plate, and their zero can shift as they warm.", "Heat shield between beaker and sensor; re-zero in air before every trial."],
  ["Evaporation", "Near 90 °C the water level drops, changing immersion depth.", "Fitted lid with a slot for the wire, and a mechanical stop fixing the depth."],
];

export default function Buoyancy() {
  const data = loadData();
  const T = data.map((d) => d.T);
  const F = data.map((d) => d.mean);
  const fit = linfit(T, F);
  const mass = 0.2;
  const theory = (t: number) => brassBuoyancy(t, { massKg: mass }).Fb;
  const th5 = theory(5);
  const th90 = theory(90);
  // Density-only line anchored at the measured 5 °C value (as in the IA): same relative change as theory.
  const scale = data[0].mean / th5;
  const thSlope = ((th90 - th5) * scale) / 85;
  const sci = (v: number) => {
    const e = Math.floor(Math.log10(Math.abs(v)));
    return `${(Math.abs(v) / 10 ** e).toFixed(1)} \\times 10^{${e}}`;
  };
  const ratio = fit.m / thSlope;
  const measDrop = (100 * (data[data.length - 1].mean - data[0].mean)) / data[0].mean;
  const thDrop = (100 * (th90 - th5)) / th5;
  const dRho = (100 * (waterDensityKell(5) - waterDensityKell(90))) / waterDensityKell(5);
  const Vcm3 = (brassBuoyancy(20, { massKg: mass }).V * 1e6).toFixed(1);

  const bars: Series[] = data.map((d) => ({ points: [[d.T, d.mean - d.half - 0.01], [d.T, d.mean + d.half + 0.01]], color: "var(--fg)", width: 1.2 }));
  const fitLine: [number, number][] = [[0, fit.b], [95, fit.m * 95 + fit.b]];
  const thLine: [number, number][] = Array.from({ length: 91 }, (_, i) => [i + 2, theory(i + 2) * scale]);

  return (
    <Page>
      <ProjectHeader p={p} />

      <Section n="01" title="Question">
        <p>
          How does the temperature of fresh water, from 5 °C to 90 °C, affect the buoyant force on a fully submerged
          200 g brass mass?
        </p>
        <p>
          Water is densest near 4 °C and expands as it warms, so by Archimedes&apos; principle the buoyant force should
          fall as the water heats up. I set out to measure that fall, and then to test whether its size matched the
          density of water alone.
        </p>
      </Section>

      <Section n="02" title="Physics">
        <p>The upward force on a submerged object equals the weight of the water it displaces:</p>
        <Tex block>{"F_b = \\rho_w(T)\\, V g, \\qquad F_b = W_{\\text{air}} - W_{\\text{water}}(T)."}</Tex>
        <p>
          The second form is what a force sensor measures: the mass&apos;s weight in air minus its apparent weight in
          water. Between 5 °C and 90 °C, the density of water falls by about{" "}
          <span className="font-mono">{dRho.toFixed(1)}%</span> (Kell, 1975). Brass also expands slightly, which works
          the other way but is about ten times smaller. For a 200 g brass mass (about {Vcm3} cm³), that predicts a
          buoyant force falling from <span className="font-mono">{th5.toFixed(3)} N</span> to{" "}
          <span className="font-mono">{th90.toFixed(3)} N</span>: a change of {Math.abs(thDrop).toFixed(1)}%.
        </p>
      </Section>

      <Section n="03" title="Method">
        <Figure provenance="Illustrative" caption={<>The set-up: a 200 g brass mass hung from a PASCO force sensor into 800 mL of water in a 1000 mL beaker, with a temperature probe beside it.</>}>
          <Apparatus />
        </Figure>
        <ol className="list-decimal pl-5 space-y-2 mt-6">
          <li>Zero the force sensor, hang the brass mass and record its weight in air.</li>
          <li>Bring 800 mL of tap water to each of ten target temperatures, 5 to 90 °C: pre-cooled in a freezer for 5 and 10 °C, heated on a hot plate above that.</li>
          <li>Once the probe reads within ±0.5 °C of the target, lower the mass until fully submerged and centred, clear of the walls.</li>
          <li>Record the submerged weight once the reading settles. A trial is discarded if the temperature drifts by more than 0.5 °C.</li>
          <li>Lift the mass out and resubmerge it for three independent trials per temperature; check the sensor zero in air between temperatures.</li>
        </ol>
        <Pending title="Photo of the real apparatus" items={["A photograph would replace the sketch above"]} />
      </Section>

      <Section n="04" title="Results">
        <div className="overflow-x-auto">
          <table className="min-w-[520px] w-full text-sm font-mono">
            <thead>
              <tr className="text-faint text-left text-[0.72rem] uppercase tracking-[0.08em]">
                <th className="font-normal py-2">T (°C)</th>
                <th className="font-normal py-2 text-right">W in water (N), trials 1–3</th>
                <th className="font-normal py-2 text-right">F_b trials (N)</th>
                <th className="font-normal py-2 text-right">mean F_b (N)</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.T} className="border-t border-line">
                  <td className="py-1.5">{d.T}</td>
                  <td className="py-1.5 text-right text-muted">{d.w.map((x) => x.toFixed(2)).join("  ")}</td>
                  <td className="py-1.5 text-right text-muted">{d.fb.map((x) => x.toFixed(2)).join("  ")}</td>
                  <td className="py-1.5 text-right">{d.mean.toFixed(2)} ± 0.01</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted mt-3">
          Weight in air 1.96 N at every temperature. Instrument uncertainties: force ±0.01 N, temperature ±0.5 °C.
        </p>

        <Figure
          provenance="Computed"
          caption={
            <>
              Mean buoyant force against temperature, with error bars (half-range of three trials plus the ±0.01 N sensor
              resolution). Solid line: least-squares fit. Dashed: the change the density of water alone predicts, starting from the measured value at 5 °C.
            </>
          }
        >
          <Plot
            ariaLabel="Buoyant force against temperature"
            x={[0, 95]}
            y={[0, 0.6]}
            xTicks={[0, 15, 30, 45, 60, 75, 90]}
            yTicks={[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]}
            xLabel="water temperature (°C)"
            yLabel="buoyant force (N)"
            series={[
              ...bars,
              { points: fitLine, color: "var(--accent)", width: 2, label: "measured: linear fit" },
              { points: data.map((d) => [d.T, d.mean] as [number, number]), dots: true, dotR: 3.4, color: "var(--accent)", label: "measured: mean of 3 trials" },
              { points: thLine, color: "var(--plot-3)", width: 1.8, dash: "6 4", label: "density of water only" },
            ]}
          />
        </Figure>
        <p>The fit, with uncertainties from maximum and minimum gradient lines, is</p>
        <Tex block>{`F_b = (${fit.m.toFixed(4)} \\pm 0.0003)\\,T + (${fit.b.toFixed(3)} \\pm 0.014)\\ \\text{N}, \\qquad R^2 = ${fit.r2.toFixed(3)}.`}</Tex>
        <p>
          The direction is exactly as predicted: buoyancy falls steadily as the water warms, the means sit close to a
          straight line, and there are no outliers.
        </p>
      </Section>

      <Section n="05" title="Measured against theory">
        <p>
          The size is not. The measured force fell by <strong>{Math.abs(measDrop).toFixed(0)}%</strong> over the range;
          the density of water accounts for {Math.abs(thDrop).toFixed(1)}%. In gradients,
        </p>
        <Tex block>{`\\frac{m_{\\text{exp}}}{m_{\\text{th}}} = \\frac{${sci(fit.m)}\\ \\text{N}\\,{}^{\\circ}\\text{C}^{-1}}{${sci(thSlope)}\\ \\text{N}\\,{}^{\\circ}\\text{C}^{-1}} \\approx ${Math.round(ratio)}.`}</Tex>
        <p>
          A disagreement that large can&apos;t come from the scatter between trials: the maximum and minimum gradient
          lines are close together. It means something other than buoyancy was acting on the mass, systematically, and
          more strongly the hotter the water. Even at 5 °C the measured force (0.41 N) is above the{" "}
          {th5.toFixed(2)} N expected for a 200 g brass mass, so part of the offset is present before heating starts.
        </p>
        <div className="overflow-x-auto mt-6">
          <table className="min-w-[640px] w-full text-sm">
            <thead>
              <tr className="text-faint text-left font-mono text-[0.72rem] uppercase tracking-[0.08em]">
                <th className="font-normal py-2 pr-4">systematic effect</th>
                <th className="font-normal py-2 pr-4">how it biases the reading</th>
                <th className="font-normal py-2">improvement</th>
              </tr>
            </thead>
            <tbody>
              {errors.map(([a, b, c]) => (
                <tr key={a} className="border-t border-line align-top">
                  <td className="py-2 pr-4 font-medium">{a}</td>
                  <td className="py-2 pr-4 text-muted">{b}</td>
                  <td className="py-2 text-muted">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-5">
          The experiment confirms the physics qualitatively and shows why a precise measurement of it is hard: the
          density effect is a few millinewtons, and a hot plate under an open beaker creates forces many times larger.
          The next version would separate the two by varying salinity at fixed temperature, comparing polished and
          roughened brass, and testing stirred against still water.
        </p>
      </Section>

      <Section n="06" title="Beyond the beaker: Argo floats">
        <p>
          After the experiment I read about where this physics matters at scale. The Argo programme operates several
          thousand autonomous floats that profile the temperature and salinity of the upper 2000 m of the ocean. A float
          controls its depth through buoyancy alone: it pumps oil between an internal reservoir and an external bladder,
          changing its volume while its mass stays the same. It drifts near 1000 m, sinks to about 2000 m, then rises to
          the surface measuring as it goes, roughly every ten days.
        </p>
        <p>
          A float settles where its average density matches the water around it, and seawater density depends on
          temperature, salinity and pressure. Passing from warm surface water into colder, denser layers changes the
          buoyant force in the same way as in my beaker, and the float&apos;s volume has to be adjusted to compensate.
        </p>
      </Section>
    </Page>
  );
}
