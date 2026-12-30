from __future__ import annotations

from pathlib import Path
from typing import Annotated

import uvicorn
from fastapi import FastAPI, Query
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles

from data_engine import (
    ALL_MONTHS,
    ALL_MUNICIPALITIES,
    ALL_NATURES,
    ALL_YEARS,
    DEFAULT_MONTHS,
    DF_CONSOLIDATED,
    PARTIAL_YEAR,
    compute_snapshot,
    export_filtered_csv,
)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(
    title="Mulheres Vítimas de Violência Doméstica",
    version="2.0.0",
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
        "natures": ALL_NATURES,
        "default_years": [str(ALL_YEARS[0])],
        "default_months": DEFAULT_MONTHS,
    }


def _run_snapshot(
    years: list[int] | None,
    months: list[str] | None,
    muns: list[str] | None,
    natures: list[str] | None,
    age: list[str] | None,
    race: list[str] | None,
    marital: list[str] | None,
    education: list[str] | None,
    profession: list[str] | None,
    location: list[str] | None,
    relationship: list[str] | None,
    shift: list[str] | None,
    weekday: list[str] | None,
    situation: str = "consumado",
):
    return compute_snapshot(
        selected_years=years if years else [ALL_YEARS[0]],
        selected_months=months if months else DEFAULT_MONTHS,
        selected_muns=muns or [],
        selected_natures=natures or [],
        extra_filters={
            "age": age or [],
            "race": race or [],
            "marital": marital or [],
            "education": education or [],
            "profession": profession or [],
            "location": location or [],
            "relationship": relationship or [],
            "shift": shift or [],
            "weekday": weekday or [],
        },
        situation=situation,
    )


@app.get("/api/snapshot")
def get_snapshot(
    years: Annotated[list[int] | None, Query()] = None,
    months: Annotated[list[str] | None, Query()] = None,
    muns: Annotated[list[str] | None, Query()] = None,
    natures: Annotated[list[str] | None, Query()] = None,
    age: Annotated[list[str] | None, Query()] = None,
    race: Annotated[list[str] | None, Query()] = None,
    marital: Annotated[list[str] | None, Query()] = None,
    education: Annotated[list[str] | None, Query()] = None,
    profession: Annotated[list[str] | None, Query()] = None,
    location: Annotated[list[str] | None, Query()] = None,
    relationship: Annotated[list[str] | None, Query()] = None,
    shift: Annotated[list[str] | None, Query()] = None,
    weekday: Annotated[list[str] | None, Query()] = None,
    situation: Annotated[str, Query()] = "consumado",
) -> dict:
    snap = _run_snapshot(
        years, months, muns, natures,
        age, race, marital, education, profession,
        location, relationship, shift, weekday, situation,
    )

    return {
        "kpis": {
            "total_women": snap.total_women,
            "total_by_nature": snap.total_by_nature,
            "ratio_per_woman": round(snap.ratio_per_woman, 2),
            "delta_pct_str": snap.delta_pct_str,
            "delta_abs_str": snap.delta_abs_str,
            "mun_count": snap.mun_count,
            "narrative_summary": snap.narrative_summary,
            "relationship_fill_pct": snap.relationship_fill_pct,
            "relationship_filled_n": snap.relationship_filled_n,
        },
        "monthly": snap.monthly_filtered.to_dicts(),
        "years": snap.years_comp.to_dicts(),
        "natures": snap.natures_filtered.to_dicts(),
        "age": snap.age_scaled.to_dicts(),
        "race": snap.race_scaled.to_dicts(),
        "marital": snap.marital_scaled.to_dicts(),
        "education": snap.education_scaled.to_dicts(),
        "profession": snap.profession_scaled.to_dicts(),
        "completeness": snap.completeness_df.to_dicts(),
        "heatmap": snap.heatmap_df.to_dicts(),
        "locations": snap.locations_scaled.to_dicts(),
        "relationships": snap.relationships_scaled.to_dicts(),
        "shifts": snap.shifts_scaled.to_dicts(),
        "weekdays": snap.weekdays_scaled.to_dicts(),
        "municipalities": snap.muni_filtered.to_dicts(),
        "municipalities_map": snap.muni_map.to_dicts(),
        "regions_yoy": snap.regions_yoy,
        "capital_interior_yoy": snap.capital_interior_yoy,
        "region_years": snap.region_years,
        "territory_natures": snap.territory_natures,
        "manaus_detail": snap.manaus_detail,
        "consolidated": DF_CONSOLIDATED.to_dicts(),
        "partial_year": PARTIAL_YEAR,
        "comparison": snap.comparison,
    }


@app.get("/api/export/municipalities.csv")
def export_municipalities(
    years: Annotated[list[int] | None, Query()] = None,
    months: Annotated[list[str] | None, Query()] = None,
    muns: Annotated[list[str] | None, Query()] = None,
    natures: Annotated[list[str] | None, Query()] = None,
    age: Annotated[list[str] | None, Query()] = None,
    race: Annotated[list[str] | None, Query()] = None,
    marital: Annotated[list[str] | None, Query()] = None,
    education: Annotated[list[str] | None, Query()] = None,
    profession: Annotated[list[str] | None, Query()] = None,
    location: Annotated[list[str] | None, Query()] = None,
    relationship: Annotated[list[str] | None, Query()] = None,
    shift: Annotated[list[str] | None, Query()] = None,
    weekday: Annotated[list[str] | None, Query()] = None,
    situation: Annotated[str, Query()] = "consumado",
) -> Response:
    snap = _run_snapshot(
        years, months, muns, natures,
        age, race, marital, education, profession,
        location, relationship, shift, weekday, situation,
    )
    csv_text = snap.muni_filtered.select(["Municipio", "Regiao", "Registros"]).write_csv(separator=";")
    return Response(
        content=csv_text.encode("utf-8-sig"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="ssp-am-mulheres-municipios.csv"'},
    )


@app.get("/api/export/consolidated.csv")
def export_consolidated() -> Response:
    csv_text = DF_CONSOLIDATED.write_csv(separator=";")
    return Response(
        content=csv_text.encode("utf-8-sig"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="ssp-am-mulheres-consolidado-2015-2025.csv"'},
    )


@app.get("/api/export/filtered.csv")
def export_filtered(
    years: Annotated[list[int] | None, Query()] = None,
    months: Annotated[list[str] | None, Query()] = None,
    muns: Annotated[list[str] | None, Query()] = None,
    natures: Annotated[list[str] | None, Query()] = None,
    age: Annotated[list[str] | None, Query()] = None,
    race: Annotated[list[str] | None, Query()] = None,
    marital: Annotated[list[str] | None, Query()] = None,
    education: Annotated[list[str] | None, Query()] = None,
    profession: Annotated[list[str] | None, Query()] = None,
    location: Annotated[list[str] | None, Query()] = None,
    relationship: Annotated[list[str] | None, Query()] = None,
    shift: Annotated[list[str] | None, Query()] = None,
    weekday: Annotated[list[str] | None, Query()] = None,
    situation: Annotated[str, Query()] = "consumado",
) -> Response:
    csv_text = export_filtered_csv(
        selected_years=years if years else [ALL_YEARS[0]],
        selected_months=months if months else DEFAULT_MONTHS,
        selected_muns=muns or [],
        selected_natures=natures or [],
        extra_filters={
            "age": age or [],
            "race": race or [],
            "marital": marital or [],
            "education": education or [],
            "profession": profession or [],
            "location": location or [],
            "relationship": relationship or [],
            "shift": shift or [],
            "weekday": weekday or [],
        },
        situation=situation,
    )
    return Response(
        content=csv_text.encode("utf-8-sig"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="ssp-am-mulheres-recorte-filtrado.csv"'},
    )


@app.get("/api/export/methodology.txt")
def export_methodology() -> Response:
    txt = (
        "SSP-AM / CIESP — NOTA DE REPRODUTIBILIDADE\n"
        "Painel: Mulheres Vítimas de Violência Doméstica (Amazonas)\n\n"
        "1. UNIDADES DE CONTAGEM\n"
        "- Mulheres únicas: contagem distinta de ID_VITIMA_ANONIMIZADO no recorte filtrado.\n"
        "- Vínculos vítima-natureza: contagem distinta de ID_VITIMA_NATUREZA_ANONIMIZADO no recorte filtrado.\n"
        "Uma mesma mulher pode registrar mais de uma natureza ou mais de uma ocorrência no período.\n\n"
        "2. SÉRIE CONSOLIDADA VS. RECORTE DESAGREGADO\n"
        "- Números consolidados: anos com 12 meses completos fechados (2022–2025).\n"
        "- Dados desagregados: permitem cruzar mês, município, situação do crime (IND_TENTATIVA) e perfil.\n\n"
        "3. REGRAS DE LEITURA\n"
        "- PERSEGUIÇÃO e PERSEGUIÇÃO (STALKING) são mantidas separadas conforme tipificação na fonte.\n"
        "- O recorte territorial utiliza MUNICIPIO_FATO (local do fato) e BAIRRO_FATO / delegacia de registro.\n"
        "- A variação anual (YoY) compara exclusivamente os meses com cobertura comum ao ano de referência.\n"
    )
    return Response(
        content=txt.encode("utf-8"),
        media_type="text/plain; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="como-reproduzir-contagens-mulheres.txt"'},
    )


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8505, log_level="info")
