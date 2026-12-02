<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All statistics live as pure, deterministic TypeScript in `src/lib/analysis/`; UI code never computes statistics itself. Why: one tested source of truth for every displayed number.
- Data comes only from the seeded generator in `dataset.ts`; never use `Math.random`, real datasets or coursework material. Why: results must be reproducible and contain no exam data.
- The default dataset must demonstrate multicollinearity: `OVERLAP_PAIR` (supplier rating ↔ production efficiency) at `overlap: "high"` keeps both VIFs above 5 and the default refit (`dropKey`) barely lowers R² while changing the partner's SE/significance; guarded by `lab.test.ts`. Why: the VIF/refit lesson is the core of the demo.
- Plain-English "What this means" text is generated in `lab.ts` (`explainRegression`, `explainRefit`, `interpret`); copy that quotes numbers never hard-codes them in components. Why: read-outs must match the data after any generator change.
- Disclaimers: one context line at the top of the overview (`CONTEXT_LABEL`) plus the About/limitations section; other sections stay free of repeated hedges. Why: user preference for a recruiter-friendly page.
- Any new inferential statistic (p-value, interval) needs a test against an independent reference (SciPy/NumPy values) in `src/test/`. Why: never show unsupported p-values.
- Fit failures are returned as typed `FitFailure` objects with a user-facing message, not thrown. Why: edge cases must render helpful notices.
- Motion: CSS transitions/one-shot keyframes, `useCountUp`/`useTweenedSeries` and Recharts animations, plus exactly one continuous decorative loop: the hero signal marker in `HeroTrace.tsx` (rAF, follows real synthetic values, pause button, stops off-screen). All motion is off under `prefers-reduced-motion`. Count-ups never start from 0 or a placeholder: every number renders its real value on the server and first paint, and only tweens between two real results after an input change. Why: a tile mid-count contradicts the read-out text beside it. Recalculation highlights key on `RecalcContext` (counts real recomputes), and the running trace shows only while `useDeferredValue` is stale. Why: motion must be visible at first glance yet reflect real data, never imply live business data, and stay accessible.
- Coursework scope copy (Question 3 wording, nine course variable names) lives in `CaseStudy.tsx` and README; keep it in sync with the course-vs-rebuild boundary text. Why: recruiters must see the real project scope without any course data.
- One dark theme defined in `src/styles.css` tokens (`--positive`, `--negative`, `--caution` for chart semantics). Why: consistent colour meaning across charts.
- Every chart tooltip uses `tooltipContent()`/`ChartTooltipCard` from `ChartTooltip.tsx` (light `--tooltip*` tokens, dark text), never Recharts default content or `contentStyle`. Why: default tooltip text inherits series colours and becomes unreadable on the dark theme.
- Wrap scrollable tables in `relative overflow-x-auto`. Why: `sr-only` text is absolutely positioned and otherwise escapes the scroll container, causing page-wide horizontal scroll.
