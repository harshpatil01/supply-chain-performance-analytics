import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Download, Container } from "lucide-react";
import { Button } from "@/components/ui/button";
import { datasetToCsv, generateDataset } from "@/lib/analysis/dataset";
import { DEFAULT_SETTINGS, computeLab, type LabSettings } from "@/lib/analysis/lab";
import { downloadBlob } from "@/lib/download";
import { cn } from "@/lib/utils";
import { AboutSection } from "./AboutSection";
import { CaseStudy } from "./CaseStudy";
import { ComparisonSection } from "./ComparisonSection";
import { ControlPanel } from "./ControlPanel";
import { CorrelationSection } from "./CorrelationSection";
import { CourseworkScope } from "./CourseworkScope";
import { DataSection } from "./DataSection";
import { InterpretationPanel } from "./InterpretationPanel";
import { MulticollinearitySection } from "./MulticollinearitySection";
import { Overview } from "./Overview";
import { RegressionSection } from "./RegressionSection";
import { RecalcContext } from "./recalc";

const TRACE_ORDERS = 64;

const NAV = [
  ["Shortfalls", "#exceptions"],
  ["Model", "#main"],
  ["Correlation", "#correlation"],
  ["Regression", "#regression"],
  ["VIF", "#multicollinearity"],
  ["Compare", "#comparison"],
  ["Coursework", "#coursework-scope"],
  ["About", "#about"],
] as const;

const LINKS = [
  ["LinkedIn", "https://linkedin.com/in/harshpatil05"],
  ["GitHub", "https://github.com/harshpatil01"],
] as const;

export function LabPage() {
  const [settings, setSettings] = useState<LabSettings>(DEFAULT_SETTINGS);
  const deferred = useDeferredValue(settings);
  const running = deferred !== settings;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { result, ms } = useMemo(() => {
    const t0 = typeof performance !== "undefined" ? performance.now() : 0;
    const res = computeLab(deferred);
    const t1 = typeof performance !== "undefined" ? performance.now() : 0;
    return { result: res, ms: t1 - t0 };
  }, [deferred]);

  const { preview, trace, rows } = useMemo(() => {
    const rows = generateDataset({
      noise: deferred.noise,
      correlation: deferred.correlation,
      overlap: deferred.overlap,
    });
    return {
      rows: rows.slice(0, result.n),
      preview: rows.slice(0, 6),
      trace: rows.slice(0, Math.min(TRACE_ORDERS, result.n)).map((r) => r.deliveryPerformance),
    };
  }, [deferred.noise, deferred.correlation, deferred.overlap, result.n]);

  // Counts real recomputations (not renders) so highlights only follow an actual change.
  const [recalcs, setRecalcs] = useState(0);
  const lastResult = useRef(result);
  useEffect(() => {
    if (lastResult.current === result) return;
    lastResult.current = result;
    setRecalcs((c) => c + 1);
  }, [result]);

  const update = useCallback(
    (patch: Partial<LabSettings>) => setSettings((s) => ({ ...s, ...patch })),
    [],
  );
  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), []);
  const download = useCallback(() => {
    const rows = generateDataset({
      noise: settings.noise,
      correlation: settings.correlation,
      overlap: settings.overlap,
    });
    const blob = new Blob([datasetToCsv(rows)], { type: "text/csv;charset=utf-8" });
    downloadBlob(
      blob,
      `delivery-lab-synthetic_noise-${settings.noise.toFixed(2)}_corr-${settings.correlation.toFixed(2)}_overlap-${settings.overlap}.csv`,
    );
  }, [settings.noise, settings.correlation, settings.overlap]);

  return (
    <RecalcContext.Provider value={recalcs}>
      <div className="min-h-screen bg-background text-foreground">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
        >
          Skip to analysis
        </a>
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6 lg:px-8">
            <a href="#overview" className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-md bg-primary font-mono text-xs font-semibold text-primary-foreground"
              >
                <Container size={19} />
              </span>
              <span className="text-[13px] font-semibold whitespace-nowrap sm:text-sm">
                Delivery Performance
              </span>
            </a>
            <div className="flex min-w-0 items-center gap-4">
              <nav
                aria-label="Sections"
                className="hidden items-center gap-4 text-xs whitespace-nowrap text-muted-foreground lg:flex"
              >
                {NAV.map(([label, href]) => (
                  <a
                    key={href}
                    href={href}
                    className="rounded transition-colors hover:text-foreground focus-visible:text-foreground"
                  >
                    {label}
                  </a>
                ))}
              </nav>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={download}
                aria-label="Download synthetic CSV"
                className="shrink-0 px-2.5 sm:px-3"
              >
                <Download aria-hidden /> <span className="hidden sm:inline">Full CSV</span>
              </Button>
            </div>
          </div>
        </header>

        <Overview
          result={result}
          trace={trace}
          rows={rows}
          explore={(scatterKey) => update({ scatterKey })}
        />

        <div
          id="main"
          className="scroll-mt-14 mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[19rem_minmax(0,1fr)] lg:px-8"
        >
          <aside
            aria-labelledby="controls-title"
            className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto"
          >
            <ControlPanel
              settings={settings}
              onChange={update}
              onReset={reset}
              onDownload={download}
              running={running}
              lastMs={mounted ? ms : null}
            />
          </aside>
          <main
            className={cn(
              "min-w-0 space-y-14 transition-opacity duration-200",
              running && "opacity-75",
            )}
          >
            <InterpretationPanel result={result} />
            <CorrelationSection
              result={result}
              onScatterChange={(scatterKey) => update({ scatterKey })}
            />
            <RegressionSection result={result} />
            <MulticollinearitySection result={result} />
            <ComparisonSection result={result} onDropChange={(dropKey) => update({ dropKey })} />
            <DataSection preview={preview} onDownload={download} />
            <AboutSection />
          </main>
        </div>

        <div className="mx-auto max-w-7xl space-y-12 px-4 pb-12 sm:px-6 lg:px-8">
          <CourseworkScope />
          <CaseStudy result={result} />
        </div>

        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between sm:px-6 lg:px-8">
            <p>
              Built by Harsh Patil
              {LINKS.map(([label, href]) => (
                <span key={href}>
                  {" · "}
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded text-foreground underline-offset-4 hover:text-primary hover:underline"
                  >
                    {label}
                  </a>
                </span>
              ))}
            </p>
            <p>MIT License · 2026</p>
          </div>
        </footer>
      </div>
    </RecalcContext.Provider>
  );
}
