import { Download, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { type OverlapLevel, N_ROWS, PREDICTORS, PREDICTOR_KEYS, type PredictorKey } from "@/lib/analysis/dataset";
import { DEFAULT_SETTINGS, type LabSettings, type StressTest } from "@/lib/analysis/lab";
import { AnalysisStatus } from "./AnalysisStatus";

interface Props {
  settings: LabSettings;
  onChange: (patch: Partial<LabSettings>) => void;
  onReset: () => void;
  onDownload: () => void;
  running: boolean;
  lastMs: number | null;
}

function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  display,
  hint,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  hint: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span id={`${id}-label`} className="text-sm font-medium text-foreground">
          {label}
        </span>
        <span className="font-mono text-sm text-primary tabular" aria-hidden>
          {display}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        thumbLabel={label}
        aria-describedby={`${id}-hint`}
        onValueChange={(v) => onChange(v[0] ?? value)}
      />
      <p id={`${id}-hint`} className="mt-2 text-[11px] leading-snug text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}

const STRESS_OPTIONS: { value: StressTest; label: string; hint: string }[] = [
  { value: "none", label: "None", hint: "Analyse the nine predictors as generated." },
  { value: "duplicate", label: "Add duplicate predictor", hint: "Adds order volume re-expressed in pallets (÷ 40): a perfectly collinear copy." },
  { value: "constant", label: "Add constant predictor", hint: "Adds a region code that is 1 in every row: zero variance." },
];

export function ControlPanel({ settings, onChange, onReset, onDownload, running, lastMs }: Props) {
  const toggle = (key: PredictorKey, on: boolean) => {
    const set = new Set(settings.selected);
    if (on) set.add(key);
    else set.delete(key);
    onChange({ selected: PREDICTOR_KEYS.filter((k) => set.has(k)) });
  };

  return (
    <div className="rounded-xl border border-border bg-card shadow-panel">
      <div className="border-b border-border p-4">
        <h2 id="controls-title" className="text-sm font-semibold text-foreground">
          Control panel
        </h2>
        <AnalysisStatus running={running} lastMs={lastMs} />
      </div>

      <div className="space-y-6 p-4">
        <SliderField
          id="noise"
          label="Noise level"
          value={settings.noise}
          min={0.25}
          max={3}
          step={0.25}
          display={`${settings.noise.toFixed(2)}×`}
          hint={`Random outcome noise SD = 4 × level score points (now ${(4 * settings.noise).toFixed(1)}).`}
          onChange={(noise) => onChange({ noise })}
        />
        <SliderField
          id="correlation"
          label="Predictor correlation strength"
          value={settings.correlation}
          min={0}
          max={0.98}
          step={0.01}
          display={settings.correlation.toFixed(2)}
          hint="How strongly predictors share hidden common factors. Higher values create multicollinearity."
          onChange={(correlation) => onChange({ correlation })}
        />
        <fieldset aria-describedby="overlap-hint">
          <legend className="mb-2 text-sm font-medium text-foreground">Rating–efficiency overlap</legend>
          <ToggleGroup
            type="single"
            variant="outline"
            value={settings.overlap}
            onValueChange={(v) => {
              if (v === "low" || v === "high") onChange({ overlap: v as OverlapLevel });
            }}
            className="grid grid-cols-2 gap-1"
            aria-label="Rating–efficiency overlap"
          >
            <ToggleGroupItem value="low" className="h-8 text-xs data-[state=on]:border-primary/60 data-[state=on]:bg-primary/15 data-[state=on]:text-primary">
              Low
            </ToggleGroupItem>
            <ToggleGroupItem value="high" className="h-8 text-xs data-[state=on]:border-primary/60 data-[state=on]:bg-primary/15 data-[state=on]:text-primary">
              High
            </ToggleGroupItem>
          </ToggleGroup>
          <p id="overlap-hint" className="mt-2 text-[11px] leading-snug text-muted-foreground">
            High makes supplier rating and production efficiency measure nearly the same thing (VIF above 5). Low leaves only
            the shared reliability factor.
          </p>
        </fieldset>
        <SliderField
          id="sample"
          label="Observations used"
          value={settings.sampleSize}
          min={5}
          max={N_ROWS}
          step={5}
          display={`${settings.sampleSize} / ${N_ROWS}`}
          hint="Uses the first n generated rows. Small n widens uncertainty; too few rows stops the fit."
          onChange={(sampleSize) => onChange({ sampleSize })}
        />

        <fieldset>
          <div className="mb-2 flex items-center justify-between gap-2">
            <legend className="text-sm font-medium text-foreground">
              Predictors <span className="font-mono text-xs text-muted-foreground">({settings.selected.length}/9)</span>
            </legend>
            <div className="flex gap-1">
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => onChange({ selected: [...PREDICTOR_KEYS] })}>
                All
              </Button>
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => onChange({ selected: [] })}>
                None
              </Button>
            </div>
          </div>
          <ul className="space-y-1">
            {PREDICTORS.map((p) => {
              const id = `pred-${p.key}`;
              const checked = settings.selected.includes(p.key);
              return (
                <li key={p.key}>
                  <div className="flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted/60">
                    <Checkbox id={id} checked={checked} onCheckedChange={(v) => toggle(p.key, v === true)} />
                    <Label htmlFor={id} className="min-w-0 flex-1 cursor-pointer text-sm font-normal">
                      {p.label}
                    </Label>
                  </div>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-foreground">Diagnostics stress test</legend>
          <RadioGroup
            value={settings.stress}
            onValueChange={(v) => onChange({ stress: v as StressTest })}
            className="gap-1"
          >
            {STRESS_OPTIONS.map((o) => (
              <div key={o.value} className="flex items-start gap-3 rounded-md px-2 py-1.5">
                <RadioGroupItem value={o.value} id={`stress-${o.value}`} className="mt-0.5" aria-describedby={`stress-${o.value}-hint`} />
                <div className="min-w-0">
                  <Label htmlFor={`stress-${o.value}`} className="cursor-pointer text-sm font-normal">
                    {o.label}
                  </Label>
                  <p id={`stress-${o.value}-hint`} className="text-[11px] leading-snug text-muted-foreground">
                    {o.hint}
                  </p>
                </div>
              </div>
            ))}
          </RadioGroup>
        </fieldset>

        <div className="grid grid-cols-2 gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onReset} disabled={JSON.stringify(settings) === JSON.stringify(DEFAULT_SETTINGS)}>
            <RotateCcw aria-hidden /> Reset all
          </Button>
          <Button type="button" onClick={onDownload}>
            <Download aria-hidden /> CSV
          </Button>
          <p className="col-span-2 text-[11px] leading-snug text-muted-foreground">
            CSV contains all 400 synthetic rows at the current noise, correlation and overlap settings.
          </p>
        </div>
      </div>
    </div>
  );
}
