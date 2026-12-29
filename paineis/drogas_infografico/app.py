from __future__ import annotations

from pathlib import Path
from typing import Annotated

import polars as pl
import uvicorn
from fastapi import FastAPI, Query
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles

from data_engine import (
    ALL_MONTHS,
    ALL_MUNICIPALITIES,
    ALL_SUBSTANCES,
    ALL_YEARS,
    CONSOLIDATED_ALL,
    DEFAULT_MONTHS,
    compute_snapshot,
)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(
    title="Apreensões de Drogas · SSP-AM",
    version="1.0.0",
)


@app.middleware("http")
async def add_no_cache_headers(request, call_next):
    response = await call_next(request)
    if request.url.path == "/" or request.url.path.startswith("/static/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    return response


app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/")
def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/geojson")
def get_geojson() -> FileResponse:
    return FileResponse(BASE_DIR / "data" / "amazonas_municipios.geojson", media_type="application/json")


@app.get("/api/meta")
def get_meta() -> dict:
    return {
        "years": [str(y) for y in ALL_YEARS],
        "months": ALL_MONTHS,
        "municipalities": ALL_MUNICIPALITIES,
        "substances": ALL_SUBSTANCES,
        "default_years": [str(ALL_YEARS[0])],
        "default_months": DEFAULT_MONTHS,
    }


def _run_snapshot(
    years: list[int] | None,
    months: list[str] | None,
    muns: list[str] | None,
    substances: list[str] | None,
    force: list[str] | None,
    modal: list[str] | None,
    shift: list[str] | None,
    weekday: list[str] | None,
):
    return compute_snapshot(
        selected_years=years if years else [ALL_YEARS[0]],
        selected_months=months if months else DEFAULT_MONTHS,
        selected_muns=muns or [],
        selected_substances=substances or [],
        extra_filters={
            "force": force or [],
            "modal": modal or [],
            "shift": shift or [],
            "weekday": weekday or [],
        },
    )


@app.get("/api/snapshot")
def get_snapshot(
    years: Annotated[list[int] | None, Query()] = None,
    months: Annotated[list[str] | None, Query()] = None,
    muns: Annotated[list[str] | None, Query()] = None,
    substances: Annotated[list[str] | None, Query()] = None,
    force: Annotated[list[str] | None, Query()] = None,
    modal: Annotated[list[str] | None, Query()] = None,
    shift: Annotated[list[str] | None, Query()] = None,
    weekday: Annotated[list[str] | None, Query()] = None,
) -> dict:
    snap = _run_snapshot(years, months, muns, substances, force, modal, shift, weekday)
    return {
        "kpis": snap.kpis,
        "monthly": snap.monthly,
        "years": snap.years_comp,
        "presentations": snap.presentations,
        "natures": snap.natures,
        "forces": snap.forces,
        "modals": snap.modals,
        "specific_places": snap.specific_places,
        "shifts": snap.shifts,
        "weekdays": snap.weekdays,
        "heatmap": snap.heatmap,
        "completeness": snap.completeness,
        "neighborhoods": snap.neighborhoods,
        "municipalities": snap.municipalities,
        "municipalities_map": snap.municipalities_map,
        "regions_yoy": snap.regions_yoy,
        "capital_interior_yoy": snap.capital_interior_yoy,
        "region_years": snap.region_years,
        "consolidated_all": snap.consolidated_all,
        "prep_audit": snap.prep_audit,
    }


@app.get("/api/export/municipalities.csv")
def export_municipalities(
    years: Annotated[list[int] | None, Query()] = None,
    months: Annotated[list[str] | None, Query()] = None,
    muns: Annotated[list[str] | None, Query()] = None,
    substances: Annotated[list[str] | None, Query()] = None,
    force: Annotated[list[str] | None, Query()] = None,
    modal: Annotated[list[str] | None, Query()] = None,
    shift: Annotated[list[str] | None, Query()] = None,
    weekday: Annotated[list[str] | None, Query()] = None,
) -> Response:
    snap = _run_snapshot(years, months, muns, substances, force, modal, shift, weekday)
    csv_text = pl.DataFrame(snap.municipalities).select(["Municipio", "Regiao", "Registros"]).write_csv(separator=";")
    return Response(
        content=csv_text.encode("utf-8-sig"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="ssp-am-drogas-municipios.csv"'},
    )


@app.get("/api/export/consolidated.csv")
def export_consolidated() -> Response:
    csv_text = pl.DataFrame(CONSOLIDATED_ALL).write_csv(separator=";")
    return Response(
        content=csv_text.encode("utf-8-sig"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="ssp-am-drogas-consolidado-2015-2025.csv"'},
    )


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8508, log_level="info")
