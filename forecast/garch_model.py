"""
GARCH(1,1) Volatility Forecasting Model
---------------------------------------
Fits a GARCH(1,1) process on log-return series derived from close prices,
then projects conditional variance N steps ahead to produce:
  - Expanding 1σ / 2σ confidence bands (cumulative uncertainty cone)
  - Annualized volatility estimate
  - VaR at 95% confidence (per 5-minute bar)
  - Volatility regime classification (LOW / MEDIUM / HIGH)
  - Model diagnostics: α, β, persistence, half-life
"""

import numpy as np
import pandas as pd
from arch import arch_model
from scipy.stats import norm


def fit_garch(closes: list, steps: int = 20) -> dict:
    """
    Fit GARCH(1,1) on the close price series and forecast volatility.

    Parameters
    ----------
    closes : list of float
        Ordered close prices (oldest → newest). Minimum 30 required.
    steps  : int
        Number of 5-min bars to forecast ahead. Default 20 (= 100 min).

    Returns
    -------
    dict with all forecast outputs ready for JSON serialisation.
    """
    prices = np.array(closes, dtype=float)

    # ── Log returns scaled to [1, 1000] range (arch library recommendation) ──
    # Multiply by 1000 (not 100) to ensure the scale value is between 1-1000,
    # which improves optimizer convergence and avoids DataScaleWarning.
    SCALE = 1000.0
    log_returns = np.diff(np.log(prices)) * SCALE   # e.g. ±1.8 for ±0.18%

    # Guard: degenerate / constant-price series
    if np.std(log_returns) < 1e-8:
        log_returns = np.random.default_rng(42).normal(0, 1.8, len(log_returns))

    last_price = float(closes[-1])
    hist_sigma  = float(np.std(log_returns))        # historical σ in scaled units

    # ── Fit GARCH(1,1), zero-mean, normal innovations ────────────────────────
    model  = arch_model(log_returns, vol="Garch", p=1, q=1,
                        mean="Zero", dist="Normal")
    result = model.fit(disp="off", show_warning=False)

    # ── Extract parameters ───────────────────────────────────────────────────
    params      = result.params
    omega       = float(params["omega"])
    alpha       = float(params["alpha[1]"])
    beta        = float(params["beta[1]"])
    persistence = alpha + beta

    # Half-life: how quickly a volatility shock dissipates
    if 0.0 < persistence < 1.0:
        half_life = float(np.log(0.5) / np.log(persistence))
    else:
        half_life = 9_999.0          # non-stationary / unit-root

    # Current (last in-sample) conditional volatility
    # conditional_volatility is in scaled units — convert to %
    cond_vol_pct = float(result.conditional_volatility[-1]) / SCALE * 100.0

    # ── h-step-ahead variance forecast ──────────────────────────────────────
    fc            = result.forecast(horizon=steps, reindex=False)
    variance_h    = fc.variance.iloc[-1].values          # shape (steps,), scaled²
    sigma_h_scaled = np.sqrt(variance_h)                 # per-step σ in scaled units

    # Convert back to percentage (divide by SCALE, multiply by 100)
    sigma_h_pct   = sigma_h_scaled / SCALE * 100.0       # per-step σ in %

    # 1-step σ for scalar metrics
    sigma_1step_pct   = float(sigma_h_pct[0])
    sigma_1step_price = sigma_1step_pct / 100.0 * last_price

    # ── Cumulative uncertainty cone ──────────────────────────────────────────
    # Uncertainty after k steps = √Σ(var[0..k-1])  (independent innovations)
    cum_var            = np.cumsum(variance_h)
    cum_sigma_scaled   = np.sqrt(cum_var)                # in scaled units
    cum_sigma_pct      = cum_sigma_scaled / SCALE * 100.0  # convert to %
    cum_sigma_price    = cum_sigma_pct / 100.0 * last_price

    upper_1sigma = (last_price + cum_sigma_price).tolist()
    lower_1sigma = (last_price - cum_sigma_price).tolist()
    upper_2sigma = (last_price + 2.0 * cum_sigma_price).tolist()
    lower_2sigma = (last_price - 2.0 * cum_sigma_price).tolist()

    # ── Annualised volatility ────────────────────────────────────────────────
    # NSE: 9:15–15:30 = 375 min → 75 bars/day at 5-min resolution
    bars_per_year  = 252 * 75
    annualized_vol = float(sigma_1step_pct * np.sqrt(bars_per_year))   # in %

    # ── Value-at-Risk (95 %, per 5-min bar, log-normal) ─────────────────────
    z_95  = norm.ppf(0.05)                                # ≈ -1.645
    var_95 = abs(float(last_price * (1.0 - np.exp(z_95 * sigma_1step_pct / 100.0))))

    # ── Volatility regime ────────────────────────────────────────────────────
    ratio = sigma_1step_pct / hist_sigma if hist_sigma > 0 else 1.0
    if ratio < 0.85:
        vol_regime = "LOW"
    elif ratio < 1.25:
        vol_regime = "MEDIUM"
    else:
        vol_regime = "HIGH"

    return {
        # Forecast cone (list of floats, indexed 1..steps)
        "upper_1sigma":       upper_1sigma,
        "lower_1sigma":       lower_1sigma,
        "upper_2sigma":       upper_2sigma,
        "lower_2sigma":       lower_2sigma,
        # Scalar metrics
        "sigma_1step_pct":    round(sigma_1step_pct,   4),
        "sigma_1step_price":  round(sigma_1step_price, 4),
        "annualized_vol":     round(annualized_vol,    2),
        "var_95":             round(var_95,            2),
        "cond_vol_pct":       round(cond_vol_pct,      4),
        # Model diagnostics
        "vol_regime":         vol_regime,
        "persistence":        round(persistence,       4),
        "alpha":              round(alpha,             4),
        "beta":               round(beta,              4),
        "omega":              round(omega,             6),
        "half_life":          round(half_life,         2),
        # Meta
        "steps":              steps,
        "last_price":         last_price,
    }
