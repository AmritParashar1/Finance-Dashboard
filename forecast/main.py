"""
GARCH Forecast Service — FastAPI Entry Point
--------------------------------------------
Exposes:
  POST /forecast/garch   → run GARCH(1,1) and return volatility forecast
  GET  /health           → liveness probe for Node.js proxy
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List

from garch_model import fit_garch

app = FastAPI(
    title="GARCH Forecast Service",
    description="GARCH(1,1) volatility forecasting for NSE equities",
    version="1.0.0",
)

# Allow requests from the Node backend (localhost:3001) and Next.js (localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


# ── Request / Response models ────────────────────────────────────────────────

class ForecastRequest(BaseModel):
    closes: List[float] = Field(..., min_length=30, description="Close price series (oldest→newest)")
    steps:  int         = Field(20, ge=1, le=50,   description="Bars to forecast ahead")


class ForecastResponse(BaseModel):
    upper_1sigma:      List[float]
    lower_1sigma:      List[float]
    upper_2sigma:      List[float]
    lower_2sigma:      List[float]
    sigma_1step_pct:   float
    sigma_1step_price: float
    annualized_vol:    float
    var_95:            float
    cond_vol_pct:      float
    vol_regime:        str
    persistence:       float
    alpha:             float
    beta:              float
    omega:             float
    half_life:         float
    steps:             int
    last_price:        float


# ── Endpoints ────────────────────────────────────────────────────────────────

@app.get("/health", tags=["meta"])
def health():
    """Liveness probe — called by Node.js forecastService on startup."""
    return {"status": "ok", "service": "garch-forecast", "version": "1.0.0"}


@app.post("/forecast/garch", response_model=ForecastResponse, tags=["forecast"])
def forecast_garch(req: ForecastRequest):
    """
    Fit GARCH(1,1) on the supplied close-price series and return a
    multi-step volatility forecast with 1σ / 2σ confidence bands.
    """
    if len(req.closes) < 30:
        raise HTTPException(
            status_code=400,
            detail=f"Need at least 30 data points, received {len(req.closes)}."
        )

    try:
        result = fit_garch(req.closes, req.steps)
        return result
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
