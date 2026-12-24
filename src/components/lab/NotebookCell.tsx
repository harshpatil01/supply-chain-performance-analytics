import type { LabResult } from "@/lib/analysis/lab";
import { useRecalcVersion } from "./recalc";
import { coef, num, pValue, shortLabel } from "./format";

const ROWS = 6;

/**
 * Hero "notebook cell": the baseline OLS fit as a statistics notebook would
 * print it. Every number comes from result.ols; the component only orders
 * and formats. Rows replay a one-shot reveal after each real recalculation.
 */
export function NotebookCell({ result }: { result: LabResult }) {
  const version = useRecalcVersion();
  const ols = result.ols;
  const highVif = new Set(ols.ok ? ols.vif.filter((v) => v.vif > 5).map((v) => v.key) : []);
  const rows = ols.ok
    ? [...ols.coefficients]
        .sort((a, b) => Math.abs(b.standardized) - Math.abs(a.standardized))
        .slice(0, ROWS)
    : [];
  const scale = Math.max(0.01, ...rows.map((r) => Math.abs(r.standardized)));

  return (
    <figure className="dc-nb" aria-label="Baseline regression output">
      <div className="dc-nb-bar" aria-hidden="true">
        <i />
        <i />
        <i />
        <span>delivery_performance.ipynb</span>
      </div>
      <div className="dc-nb-cell">
        <span className="dc-nb-prompt">In [3]:</span>
        <code>
          <b>ols</b>(<em>&quot;delivery_score ~ {ols.ok ? ols.k : "…"} factors&quot;</em>, data=df).
          <b>fit</b>()
        </code>
      </div>
      <div className="dc-nb-cell out" key={version}>
        <span className="dc-nb-prompt">Out[3]:</span>
        {ols.ok ? (
          <div className="dc-nb-out">
            <p className="dc-nb-stats">
              <span>
                n <b>{ols.n}</b>
              </span>
              <span>
                R² <b>{num(ols.rSquared, 3)}</b>
              </span>
              <span>
                adj. R² <b>{num(ols.adjustedRSquared, 3)}</b>
              </span>
              <span>
                F p <b>{pValue(ols.fPValue)}</b>
              </span>
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">term</th>
                  <th scope="col">coef</th>
                  <th scope="col">p</th>
                  <th scope="col">std. β</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.key} style={{ animationDelay: i * 70 + "ms" }}>
                    <th scope="row">
                      {shortLabel(r.key, r.label)}
                      {highVif.has(r.key) && (
                        <small title="Variance inflation factor above 5">VIF&gt;5</small>
                      )}
                    </th>
                    <td>{coef(r.estimate)}</td>
                    <td className={r.pValue < 0.05 ? "sig" : ""}>{pValue(r.pValue)}</td>
                    <td>
                      <span className="dc-nb-beta" aria-label={num(r.standardized, 2)}>
                        <i
                          className={r.standardized >= 0 ? "pos" : "neg"}
                          style={{ width: (Math.abs(r.standardized) / scale) * 50 + "%" }}
                        />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="dc-nb-note">
              Top {rows.length} of {ols.k} terms by |standardised β| · seeded synthetic data
            </p>
          </div>
        ) : (
          <p className="dc-nb-note">{ols.message}</p>
        )}
      </div>
    </figure>
  );
}
