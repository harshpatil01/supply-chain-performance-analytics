import type { FitFailure } from "@/lib/analysis/stats";
import { Notice } from "./primitives";

const TITLES: Record<FitFailure["kind"], string> = {
  "no-predictors": "No predictors selected",
  "too-few-observations": "Too few observations",
  "zero-variance": "Zero-variance predictor",
  "outcome-constant": "Constant outcome",
  singular: "Singular predictor matrix",
};

export function FailureNotice({ failure }: { failure: FitFailure }) {
  return (
    <Notice tone="warning">
      <p className="font-medium">{TITLES[failure.kind]}</p>
      <p className="mt-1 text-muted-foreground">{failure.message}</p>
    </Notice>
  );
}
