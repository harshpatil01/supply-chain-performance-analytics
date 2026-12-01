import { FileText } from "lucide-react";
import type { LabResult } from "@/lib/analysis/lab";

export function InterpretationPanel({ result }: { result: LabResult }) {
  return (
    <section id="interpretation" aria-labelledby="interpretation-title" className="scroll-mt-24 rounded-xl border border-primary/30 bg-primary/5 p-5">
      <div className="flex items-center gap-2">
        <FileText aria-hidden className="size-4 text-primary" />
        <h2 id="interpretation-title" className="text-sm font-semibold text-foreground">
          Plain-language interpretation
        </h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Generated from the current results. Applies only to these synthetic observations.
      </p>
      <div aria-live="polite" className="mt-3 space-y-2 text-sm leading-relaxed text-foreground/90">
        {result.interpretation.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
    </section>
  );
}
