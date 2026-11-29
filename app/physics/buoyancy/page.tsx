import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Page } from "@/components/Layout";
import { Figure, Note, Pending, ProjectHeader, References, Section } from "@/components/Blocks";
import { Plot } from "@/components/Plot";
import { Tex } from "@/components/Tex";
import { bySlug } from "@/content/projects";
import { brassBuoyancy, waterDensityKell } from "@/lib/num/physics";

const p = bySlug("buoyancy");
export const metadata: Metadata = { title: "Temperature, density and buoyancy", description: p.summary };

/**
 * Measured data, once supplied, goes in public/data/buoyancy.csv with columns:
 * temperature_C,buoyant_force_N,force_uncertainty_N
 */
function loadData() {
  const f = path.join(process.cwd(), "public/data/buoyancy.csv");
  if (!fs.existsSync(f)) return null;
  const [, ...rows] = fs.readFileSync(f, "utf8").trim().split(/\r?\n/);
  return rows.map((r) => r.split(",").map(Number)) as [number, number, number][];
}

function Apparatus() {
  return (
    <svg viewBox="0 0 520 300" className="w-full h-auto font-mono text-[10.5px]" role="img" aria-label="Apparatus sketch">
      <line x1={60} x2={460} y1={30} y2={30} stroke="var(--fg)" strokeWidth={2} />
      <line x1={120} x2={120} y1={30} y2={270} stroke="var(--fg)" strokeWidth={2} />
      <rect x={210} y={40} width={70} height={36} rx={2} fill="var(--panel)" stroke="var(--fg)" />
      <text x={245} y={62} textAnchor="middle" fill="var(--fg)">force sensor</text>
      <line x1={245} x2={245} y1={30} y2={40} stroke="var(--fg)" />
      <line x1={245} x2={245} y1={76} y2={182} stroke="var(--fg)" />
      <path d="M180 110 L180 250 Q180 262 192 262 L298 262 Q310 262 310 250 L310 110" fill="none" stroke="var(--fg)" strokeWidth={1.5} />
      <rect x={181} y={130} width={128} height={131} fill="var(--accent)" opacity={0.12} />
      <line x1={181} x2={309} y1={130} y2={130} stroke="var(--accent)" />
      <rect x={232} y={182} width={26} height={30} fill="var(--fg)" opacity={0.75} />
      <text x={266} y={202} fill="var(--muted)">brass</text>
      <line x1={290} x2={290} y1={92} y2={235} stroke="var(--plot-3)" strokeWidth={3} strokeLinecap="round" />
      <text x={298} y={98} fill="var(--plot-3)">thermometer</text>
      <rect x={160} y={268} width={170} height={14} fill="var(--panel)" stroke="var(--line)" />
      <text x={245} y={278} textAnchor="middle" fill="var(--muted)">hot plate</text>
      <text x={340} y={160} fill="var(--muted)">F_b = ρ_w(T) V(T) g</text>
      <text x={340} y={180} fill="var(--muted)">reading = mg − F_b</text>
    </svg>
  );
}

export default function Buoyancy() {
  const data = loadData();
  const temps = Array.from({ length: 91 }, (_, i) => i);
  const rho = temps.map((t) => [t, waterDensityKell(t)] as [number, number]);
  const pred = Array.from({ length: 86 }, (_, i) => 5 + i).map((t) => [t, brassBuoyancy(t).Fb * 1000] as [number, number]);
  const fb5 = brassBuoyancy(5).Fb;
  const fb90 = brassBuoyancy(90).Fb;
  const dRho = (100 * (waterDensityKell(5) - waterDensityKell(90))) / waterDensityKell(5);
  const dV = 100 * (brassBuoyancy(90).V / brassBuoyancy(5).V - 1);

  return (
    <Page>
      <ProjectHeader p={p} />

      <Section n="01" title="Experimental question">
        <p>
          How does the buoyant force on a submerged brass mass change as the surrounding water is heated from 5 °C to
          90 °C?
        </p>
        <p>
          I expected a straightforward confirmation of Archimedes&apos; principle, with a force that stayed constant.
          Instead, the mass appeared to get slightly heavier as the water warmed. This was my IB Physics Internal
          Assessment.
        </p>
      </Section>

      <Section n="02" title="Background">
        <p>Archimedes&apos; principle gives the upward force on a fully submerged object as</p>
        <Tex block>{"F_b = \\rho_w\\, V g ."}</Tex>
        <p>
          The textbook version treats both <Tex>{"\\rho_w"}</Tex> and <Tex>{"V"}</Tex> as constants. Neither is.
          Water expands as it warms above 4 °C, so its density falls. Brass expands too, increasing the displaced
          volume, but far less. With volumetric expansion coefficient <Tex>{"\\beta\\approx 3\\alpha"}</Tex>,
        </p>
        <Tex block>{"F_b(T) = \\rho_w(T)\\; V_0\\,\\big(1 + \\beta\\,(T - T_0)\\big)\\; g ."}</Tex>
        <p>
          Between 5 °C and 90 °C water density falls by about <span className="font-mono">{dRho.toFixed(1)}%</span>,
          while a brass mass grows in volume by only about <span className="font-mono">{dV.toFixed(2)}%</span>. The
          water wins, so buoyancy falls and the force sensor reads more.
        </p>
      </Section>

      <Section n="03" title="Apparatus">
        <Figure provenance="Illustrative" caption={<>Schematic of the set-up: a brass mass hung from a force sensor, submerged in water heated from below, with a thermometer beside it. Drawn for this page; a photograph of the real apparatus is pending.</>}>
          <Apparatus />
        </Figure>
        <Pending title="Add the original method" items={["Photo of the apparatus", "Sensor model and resolution", "Mass and dimensions of the brass object", "Heating and stirring procedure"]} />
      </Section>

      <Section n="04" title="Prediction">
        <Figure
          provenance="Computed"
          caption={
            <>
              <strong>Figure 1.</strong> Density of pure water from 0 to 90 °C, from Kell&apos;s empirical equation
              [1]. Density peaks near 4 °C.
            </>
          }
        >
          <Plot ariaLabel="Water density" x={[0, 90]} y={[960, 1002]} xTicks={[0, 15, 30, 45, 60, 75, 90]} xLabel="temperature (°C)" yLabel="ρ (kg/m³)" series={[{ points: rho, color: "var(--accent)", width: 2 }]} legend={false} />
        </Figure>
        <Figure
          provenance="Computed"
          caption={
            <>
              <strong>Figure 2.</strong> Predicted buoyant force on an <em>assumed</em> 100 g brass mass (density 8500
              kg/m³ at 20 °C, linear expansion 19 × 10⁻⁶ K⁻¹). These are textbook values, not my apparatus. The
              predicted drop from 5 °C to 90 °C is{" "}
              <span className="font-mono">{((fb5 - fb90) * 1000).toFixed(2)} mN</span>, about{" "}
              <span className="font-mono">{((100 * (fb5 - fb90)) / fb5).toFixed(1)}%</span> of a buoyant force of{" "}
              <span className="font-mono">{(fb5 * 1000).toFixed(1)} mN</span>. That is why the effect sat at the edge of
              what a school force sensor can resolve.
              {data && " Measured values are overlaid as dots."}
            </>
          }
        >
          <Plot
            ariaLabel="Predicted buoyant force"
            x={[0, 95]}
            y={[110, 118]}
            xTicks={[5, 20, 35, 50, 65, 80, 95]}
            xLabel="temperature (°C)"
            yLabel="buoyant force (mN)"
            series={[
              { points: pred, color: "var(--plot-1)", width: 1.8, label: "prediction (assumed mass)" },
              ...(data ? [{ points: data.map(([t, f]) => [t, f * 1000] as [number, number]), dots: true, color: "var(--accent)", label: "measured" }] : []),
            ]}
          />
        </Figure>
        {!data && (
          <Pending title="Measured data not yet added">
            Put the IA data in <code>public/data/buoyancy.csv</code> (columns: temperature_C, buoyant_force_N,
            force_uncertainty_N), and set the assumed mass to your real one in <code>lib/num/physics.ts</code>. The plot
            overlays it automatically.
          </Pending>
        )}
      </Section>

      <Section n="05" title="Uncertainty and limitations">
        <ul>
          <li>The whole effect is a few millinewtons, comparable to the resolution and drift of a typical school force sensor. Repeated readings and a clear statement of uncertainty matter more than any single value.</li>
          <li>Heating unevenly creates convection currents, which push on the mass and add noise.</li>
          <li>Near 90 °C, dissolved air comes out as bubbles that can cling to the mass and add buoyancy.</li>
          <li>Tap water isn&apos;t pure water, so Kell&apos;s equation is an approximation to the real liquid.</li>
        </ul>
        <Pending title="Replace with the IA's own uncertainty analysis and conclusion" />
      </Section>

      <Section n="06" title="Beyond the beaker: Argo floats">
        <Note label="Later research">
          This section is independent reading I did after the experiment. It is not part of the original investigation.
        </Note>
        <p>
          The Argo programme operates a global array of several thousand autonomous profiling floats that measure
          temperature and salinity in the upper 2000 m of the ocean [2, 3]. A float controls its depth through
          buoyancy alone: it pumps oil between an internal reservoir and an external bladder, changing its volume while
          its mass stays the same. It typically drifts at a parking depth around 1000 m, sinks to about 2000 m, then
          rises to the surface measuring as it goes, roughly every ten days.
        </p>
        <p>
          The physics is the same as in my beaker. A float settles where its average density matches the water around
          it, and seawater density depends on temperature, salinity and pressure [4]. As a float passes from warm
          surface water into colder, denser layers, the same temperature effect I measured changes the buoyant force,
          and the float&apos;s volume has to be adjusted to compensate. The accuracy of the data on how fast the ocean is
          warming depends partly on getting that physics right.
        </p>
      </Section>

      <Section n="07" title="References">
        <References
          items={[
            <>G. S. Kell, &ldquo;Density, thermal expansivity, and compressibility of liquid water from 0° to 150°C,&rdquo; <em>Journal of Chemical &amp; Engineering Data</em> 20(1), 97–105, 1975.</>,
            <>D. Roemmich et al., &ldquo;The Argo Program: observing the global ocean with profiling floats,&rdquo; <em>Oceanography</em> 22(2), 34–43, 2009.</>,
            <>Argo programme, <a className="link" href="https://argo.ucsd.edu/" rel="noopener">argo.ucsd.edu</a>.</>,
            <>IOC, SCOR and IAPSO, <em>The International Thermodynamic Equation of Seawater 2010 (TEOS-10)</em>, Intergovernmental Oceanographic Commission, 2010.</>,
          ]}
        />
      </Section>
    </Page>
  );
}
