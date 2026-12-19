# Business Intelligence & Supply Chain Performance Analytics — interactive demo

**An interactive, recruiter-friendly demo of multivariate data analysis: correlation, OLS multiple regression and multicollinearity (VIF) checks on a deterministic synthetic delivery-performance dataset.**

> University project (SRH Hamburg), collaborative coursework, 2024; independently rebuilt as an interactive demo in 2026 with AI assistance · synthetic data

Built by Harsh Patil · [LinkedIn](https://linkedin.com/in/harshpatil05) · [GitHub](https://github.com/harshpatil01)

**Live demo:** https://supply-chain-performance-analytics.lovable.app · **Code:** https://github.com/harshpatil01/supply-chain-performance-analytics

*Regression and multicollinearity (VIF) analysis of delivery performance · interactive rebuild of Question 3 of an SRH Hamburg BI coursework exam (2024).*

## Coursework scope and rebuild boundary

The collaborative 2024 SRH Hamburg *Business Intelligence and Big Data* examination contained three questions. This README and the app's compact scope map summarize all three at a high level while keeping course datasets, answers and original visuals out of the rebuild:

1. **Q1 — Sales and margin exploration:** combine five transaction tables and explore sales and sales margin across 2008–2010; the original also included Qlik Sense and Excel dashboards for sales and margin analysis. **Coursework scope only; the analysis and dashboards are not rebuilt in this app.**
2. **Q2 — Three-group comparison:** use descriptive statistics, normality checks and ANOVA to compare three groups and interpret the hypothesis test. **Coursework scope only; not rebuilt in this app.**
3. **Q3 — Delivery-performance drivers:** use the course's *Delivery Performance Dataset* to:
   - perform multivariate descriptive statistics;
   - produce scatter plots and Pearson correlations between delivery performance and nine independent variables (Order Volume, Order Frequency, Supplier Capacity, Geographical Distance, Supplier Own Performance Metrics, Inventory Levels, Production Efficiency, Supply Chain Disruptions, Communication Effectiveness), and interpret each relationship;
   - check predictor multicollinearity using a correlation matrix and VIF;
   - fit a regression and assess R², adjusted R² and significance;
   - consider removing high-correlation / high-VIF predictors, refit, and compare fit and significance;
   - interpret the regression equation.

**The live interactive lab implements Q3 only.** It walks through the same six analytical steps on **fresh synthetic data** with nine matching predictors (for example, "Supplier Own Performance Metrics" becomes a 1–5 supplier performance rating, "Supply Chain Disruptions" a 0–10 disruption index). Q1 and Q2 are context, not features. No student grades, transaction rows, course dataset, original numeric result, correlation, VIF, regression equation, answer chart, slide visual or screenshot is used or reproduced.

## Problem and context

Operations teams often ask *which supplier and order factors drive on-time, in-full delivery?* Answering it well needs more than one chart: you look at simple associations, fit a model that holds other factors constant, check whether overlapping predictors make that model unstable, and explain the result in plain language. This lab walks through those steps on data you can reshape with a few controls, so a reviewer can see the reasoning in about 30 seconds.

This is a **learning prototype**, not an analytical tool used in a business. It represents **no real company, supplier or ERP system**.

## Attribution

- The original *Business Intelligence and Big Data* coursework (SRH Hamburg, Semester 2, 2024) was **collaborative work by Rogy Jacob, Harsh Patil, Mohammad Alkhasawneh and Shivam Singh**. This rebuild revisits only one of its topics: examining delivery-performance drivers with correlation, multicollinearity/VIF and regression.
- The 2026 interactive implementation is an **independent rebuild by Harsh Patil, made with AI assistance (Lovable)**.
- **No exam dataset, source spreadsheet, original numeric result, regression equation, slide layout, screenshot or chart is included or reproduced.** All data is freshly generated, and every displayed number is recomputed from it.

## Features

- **Delivery Insights** opens with a target tracker. Try changing the target from 70 to 80, select a factor, then choose **Inspect association** to open its scatterplot. **Export shortfalls** downloads all below-target records in the current sample, largest gaps first. **Full CSV** downloads all 400 synthetic records.
- **How the comparison works** — A score equal to the target counts as meeting it. Factors are ranked by the absolute difference in group means divided by the population standard deviation across the selected observations. The comparison uses all nine original factors, independently of the regression checkboxes. Constant factors and ties with zero difference are excluded. Without two groups there is no ranking. These are descriptive differences and cannot establish causes. The tracker was added with Codex assistance in 2026.
- **Model diagnostics** retain R², adjusted R², observations, highest VIF and the illustrated trace of up to 64 scores.
- **Three-question coursework scope map.** Q1 (sales/margin exploration) and Q2 (three-group ANOVA comparison) are clearly labelled as coursework context not rebuilt here; Q3 is labelled as the interactive module. The map includes attribution and an explicit no-exam-data/no-answers boundary.
- **Case study strip: coursework question → analysis → model comparison.** What Question 3 asked (course scope, 2024), the six-step analysis path with a current value per step (this synthetic rebuild, 2026), and what a visitor can change.
- **A built-in multicollinearity lesson.** By default, supplier performance rating and production efficiency overlap (r ≈ 0.90, VIF 5.86 and 5.47). In the full model production efficiency is not significant (p ≈ 0.30) even though the simulation gives it a real effect; refitting without the rating barely moves R² (0.801 → 0.786) but cuts efficiency's standard error by 42% and makes it clearly significant. A **Low / High overlap** switch shows the same data without the overlap (highest VIF 1.89, every factor significant).
- **"What this means" cards** after the regression and after the refit, written from the current numbers: which factors matter most, which effects are not pinned down and why, and what the VIF check changed.
- **Control panel:** noise level, predictor correlation strength, rating–efficiency overlap (low / high), number of observations, predictor selection, diagnostics stress tests (exact duplicate predictor, constant predictor), reset and CSV download.
- **Pearson correlation** of each selected predictor with delivery performance, plus an interactive scatterplot with a least-squares line for any predictor.
- **OLS multiple regression:** the fitted equation in raw units with a worked reading of its largest term, coefficients, intercept, standard errors, t, two-sided p-values, 95% confidence intervals, standardized β, R², adjusted R², F-test, sample size, residual summary, and the known generating slope for comparison.
- **Multicollinearity diagnostics:** predictor correlation heatmap and VIF by predictor, with 5 and 10 shown as screening guides, not pass/fail rules.
- **Baseline vs reduced model:** remove one predictor (each option shows its VIF) and see how R², adjusted R², residual SE, VIFs and the remaining coefficients, standard errors and p-values move; rows that change significance are highlighted.
- **Helpful failures** instead of broken numbers for no predictors, too few observations, zero-variance predictors, a constant outcome and singular matrices.
- **Plain-language interpretation panel** (screen-reader friendly, polite live region) generated from the current results.
- **Purposeful motion:** a luminous marker continuously travels along the hero line of real synthetic delivery scores, reading out the order and score it passes (captioned “Synthetic sample · interactive analysis”, with a Pause motion button; it stops when scrolled off-screen). Also analysis-path steps that light up in sequence when scrolled into view and again via **Replay analysis path**, count-up numbers, easing bars and chart transitions, a one-shot highlight across each chart panel and path step after every real recomputation, and computation timing in the control panel. An “Analysis running…” trace shows only while a deferred recomputation is pending. No fake live data, clocks or tickers; all motion is removed under `prefers-reduced-motion` (the marker rests on the last point).
- Keyboard accessible (sliders, checkboxes, radios, selects, skip link) and responsive down to phone widths.

## Methods and formulas

| Method | Formula / approach |
| --- | --- |
| Pearson correlation | r = Σ(x − x̄)(y − ȳ) / √(Σ(x − x̄)² Σ(y − ȳ)²) |
| OLS regression | ŷ = b₀ + Σ bⱼxⱼ, fitted on standardized predictors: b = D⁻¹R⁻¹(Zᵀy)/(n − 1), b₀ = ȳ − Σ bⱼx̄ⱼ |
| R² / adjusted R² | R² = 1 − SSE/SST; adj. R² = 1 − (1 − R²)(n − 1)/(n − k − 1) |
| Standard errors | Cov(b) = σ̂² D⁻¹R⁻¹D⁻¹/(n − 1), σ̂² = SSE/(n − k − 1); classical homoskedastic errors |
| p-values / CIs | Two-sided Student t with n − k − 1 df; overall F-test with (k, n − k − 1) df; 95% CI = b ± t₀.₉₇₅·SE |
| Standardized β | βⱼ = bⱼ · sd(xⱼ) / sd(y) |
| VIF | VIFⱼ = 1/(1 − R²ⱼ) = (R⁻¹)ⱼⱼ, the diagonal of the inverse predictor correlation matrix |
| Singularity | Gauss–Jordan inversion with partial pivoting; pivot < 1e-10 or VIF > 1e8 is reported as singular, with perfectly correlated pairs named |

The t and F distributions use the regularized incomplete beta function (Lentz continued fraction) and a Lanczos log-gamma.

## Data generation (synthetic)

- 400 rows, generated deterministically from fixed seed `20260412` with a Mulberry32 PRNG and Box–Muller normal draws. The same settings always give the same rows.
- Nine predictors: order volume, order frequency, supplier capacity, geographic distance, supplier performance rating, inventory availability, production efficiency, disruption level, communication effectiveness. Outcome: delivery performance (0–100 score). Definitions and units are shown in the app.
- Three shared latent factors (order scale, operational reliability, geography). Standardized predictor = a·factor + √(1 − a²)·own draw, where a = correlation strength × loading.
- **Overlap pair.** The buyer's supplier rating is assumed to be largely built from the supplier's own production metrics. With overlap **high** (default), production efficiency's own draw = 0.8 × the rating's own draw + √(1 − 0.8²) × its own, giving r ≈ 0.90 at the default correlation strength. With overlap **low**, the two are linked only through the shared reliability factor (r ≈ 0.53).
- Delivery score = 70 + Σ (generating effect × standardized predictor) + noise (SD = 4 × noise level), clipped to 0–100.
- **Limitations:** relationships are linear and additive by construction; clipping adds slight non-linearity at extremes; rows are independent with no time or supplier grouping; generating effects are illustrative choices, not real-world estimates; standard errors, p-values and intervals describe only these generated observations.

## Stack

TanStack Start (React 19, TanStack Router, Vite), TypeScript (strict), Tailwind CSS v4, shadcn/ui on Radix primitives, Recharts, Vitest. All statistics are implemented in plain TypeScript with no statistics library.

## Run locally

```bash
bun install
bun run dev        # http://localhost:8080
bun run test       # unit tests (Vitest)
```

## Project structure

```text
src/
  lib/analysis/
    rng.ts            seeded PRNG + normal draws
    dataset.ts        synthetic data definitions, generator, CSV export
    distributions.ts  t and F distributions (incomplete beta)
    stats.ts          Pearson, matrix inversion, OLS, VIF, edge-case handling
    lab.ts            one deterministic recomputation + plain-language interpretation
  components/lab/     overview, coursework scope map, control panel, charts, tables, sections
  hooks/              count-up and reduced-motion hooks
  routes/index.tsx    the single page
  test/               unit tests
```

## Testing (verified)

`bunx vitest run` on 2 December 2026: **4 test files, 32 tests, all passing.**

- `distributions.test.ts`: t two-sided p-values, t quantiles and F upper-tail p-values match SciPy 1.18 reference values.
- `stats.test.ts`: OLS coefficients, standard errors, t, p, R², adjusted R², F, confidence interval, residual quartiles, Pearson r and VIF match NumPy/SciPy references; no-predictor, too-few-rows, zero-variance, singular-duplicate and constant-outcome cases return explained failures.
- `lab.test.ts`: 400 rows × 9 predictors; identical output for identical settings; values within stated ranges; more noise lowers R²; stronger correlation raises max VIF (< 1.5 at 0, > 10 at 0.98); removing a predictor never raises R²; generating-slope signs recovered at low noise; stress tests produce the expected failures; the default dataset has rating–efficiency r between 0.85 and 0.95 with both VIFs above 5 (all VIFs below 5 at low overlap); the default refit loses less than 0.02 R² while production efficiency's SE falls by over 30% and it becomes significant at 5%; at low overlap the same effect is significant in the full model.
- `app-routing.test.tsx`: the home page route resolves.

The interface was also checked in headless Chromium: keyboard slider changes recompute the interpretation, stress tests show singular and zero-variance messages, deselecting all predictors shows the no-predictors message, the CSV download contains a header plus 400 rows, and the page has no horizontal scroll at 390 px width.

## Limitations and future improvements

- Classical OLS standard errors only; robust (HC3) errors, residual-vs-fitted plots and Q–Q plots would extend the diagnostics.
- Add ridge regression or principal-component regression as alternative responses to multicollinearity.
- Allow uploading a user's own CSV, with clear validation.
- Bootstrap intervals to show coefficient instability under high correlation.

## What I learned

- Correlation, coefficients and VIF answer different questions; a predictor can correlate positively with the outcome yet carry a negative coefficient once overlapping predictors are held constant.
- High VIF inflates uncertainty rather than biasing estimates, and VIF thresholds are prompts for judgement, not rules.
- Dropping a predictor trades collinearity against fit and can shift the remaining coefficients (omitted-variable effects), so “best model” depends on the question.
- Implementing the statistics from scratch, then testing them against an independent reference, makes the edge cases (singular matrices, zero variance, too few rows) concrete.

## License

[MIT](./LICENSE) © 2026 Harsh Patil
