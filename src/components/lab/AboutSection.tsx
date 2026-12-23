import { Panel, Section } from "./primitives";

const LIMITATIONS = [
  "All data is synthetic and generated for this demo. It represents no real company, supplier or ERP system, and no exam dataset, original result, regression equation, slide or chart is included or reproduced.",
  "Results illustrate the methods, not actual supplier or company performance. This is a learning prototype, not a business tool.",
  "The true relationships are linear and additive by construction, so OLS fits well; real operations data is messier. Clipping at range limits adds slight non-linearity at the extremes.",
  "Rows are independent with constant-variance noise; there is no time, supplier grouping or seasonality.",
  "Standard errors, p-values and intervals use classical OLS assumptions and describe only these generated observations. Generating effects are illustrative choices, not estimates of any real-world effect.",
];

export function AboutSection() {
  return (
    <Section id="about" eyebrow="About" title="Context, attribution and limitations">
      <Panel>
        <div className="grid gap-6 text-sm leading-relaxed text-muted-foreground md:grid-cols-2">
          <div>
            <h3 className="font-semibold text-foreground">Original coursework (2024)</h3>
            <p className="mt-1">
              The original Business Intelligence and Big Data coursework at SRH University was
              collaborative work by Rogy Jacob, Harsh Patil, Mohammad Alkhasawneh and Shivam Singh.
              This demo revisits only Question 3: multivariate descriptive statistics, scatter plots
              and Pearson correlations between delivery performance and nine independent variables,
              a correlation-matrix and VIF multicollinearity check, a regression assessed by R²,
              adjusted R² and significance, a refit after removing high-VIF predictors, and
              interpreting the regression equation.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">This rebuild (2026)</h3>
            <p className="mt-1">
              An independent interactive implementation by Harsh Patil, built with AI assistance
              (Lovable and Codex), on a fresh deterministic synthetic dataset.
            </p>
          </div>
        </div>
        <div className="mt-6 border-t border-border pt-5">
          <h3 className="text-sm font-semibold text-foreground">Limitations</h3>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            {LIMITATIONS.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      </Panel>
    </Section>
  );
}
