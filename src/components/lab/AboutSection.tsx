import { Panel, Section } from "./primitives";
import { CONTEXT_LABEL } from "./Overview";

export function AboutSection() {
  return (
    <Section id="about" eyebrow="About" title="Context and attribution">
      <Panel>
        <p className="font-mono text-xs text-primary">{CONTEXT_LABEL}</p>
        <div className="mt-4 grid gap-6 text-sm leading-relaxed text-muted-foreground md:grid-cols-2">
          <div>
            <h3 className="font-semibold text-foreground">Original coursework (2024)</h3>
            <p className="mt-1">
              The original Business Intelligence and Big Data coursework at SRH Hamburg was collaborative work by Rogy
              Jacob, Harsh Patil, Mohammad Alkhasawneh and Shivam Singh. This demo revisits only one of its topics:
              examining delivery-performance drivers with correlation, multicollinearity (VIF) and regression.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">This rebuild (2026)</h3>
            <p className="mt-1">
              An independent interactive implementation by Harsh Patil, built with AI assistance (Lovable). It uses a fresh
              synthetic dataset; no exam dataset, source spreadsheet, original result, regression equation, slide or chart is
              included or reproduced. It is a learning prototype, not an analytical tool used in a business.
            </p>
          </div>
        </div>
      </Panel>
    </Section>
  );
}
