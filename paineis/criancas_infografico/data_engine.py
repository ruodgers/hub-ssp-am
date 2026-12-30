"""
Motor analítico em Polars (engine em Rust) para o painel
Crimes contra Crianças e Adolescentes (SSP-AM / CIESP · 0 a 17 anos).

Processa diretamente a base anonimizada (`base_vitimas_criancas_adolescentes_sem_identificacao.csv`)
com suporte a atualização automática via Google Drive (`GOOGLE_DRIVE_CSV_URL` / `DATA_SOURCE_URL`),
deduplicação por vítima (`ID_VITIMA_ANONIMIZADO`, data de fato mais recente no perfil) e por
vínculo vítima-natureza (`ID_VITIMA_NATUREZA_ANONIMIZADO`).
"""

from __future__ import annotations

from dataclasses import dataclass
import os
from pathlib import Path
import urllib.request
import polars as pl

ALL_MONTHS = [
    "JAN", "FEV", "MAR", "ABR", "MAI", "JUN",
    "JUL", "AGO", "SET", "OUT", "NOV", "DEZ",
]
MONTH_FULL_TO_ABBR = {
    "JANEIRO": "JAN",
    "FEVEREIRO": "FEV",
    "MARÇO": "MAR",
    "MARCO": "MAR",
    "ABRIL": "ABR",
    "MAIO": "MAI",
    "JUNHO": "JUN",
    "JULHO": "JUL",
    "AGOSTO": "AGO",
    "SETEMBRO": "SET",
    "OUTUBRO": "OUT",
    "NOVEMBRO": "NOV",
    "DEZEMBRO": "DEZ",
}
MONTH_ABBR_TO_NUM = {m: i for i, m in enumerate(ALL_MONTHS, start=1)}

DATA_PATH = Path(__file__).resolve().parent / "data" / "base_vitimas_criancas_adolescentes_sem_identificacao.csv"

MUNI_COORDS: dict[str, tuple[str, float, float]] = {
    "ALVARÃES": ("Médio Solimões", -3.2208, -64.8042),
    "AMATURÁ": ("Alto Solimões", -3.3642, -68.1981),
    "ANAMÃ": ("Médio Solimões", -3.5750, -61.4042),
    "ANORI": ("Médio Solimões", -3.7728, -61.6442),
    "APUÍ": ("Madeira", -7.1972, -59.8914),
    "ATALAIA DO NORTE": ("Alto Solimões", -4.3719, -70.1919),
    "AUTAZES": ("Região Metropolitana", -3.5797, -59.1306),
    "BARCELOS": ("Rio Negro", -0.9750, -62.9239),
    "BARREIRINHA": ("Baixo Amazonas", -2.7931, -57.0700),
    "BENJAMIN CONSTANT": ("Alto Solimões", -4.3831, -70.0311),
    "BERURI": ("Purus", -3.8986, -61.3731),
    "BOA VISTA DO RAMOS": ("Baixo Amazonas", -2.9711, -57.5897),
    "BOCA DO ACRE": ("Purus", -8.7522, -67.3978),
    "BORBA": ("Madeira", -4.3886, -59.5936),
    "CAAPIRANGA": ("Região Metropolitana", -3.3267, -61.2094),
    "CANUTAMA": ("Purus", -6.5339, -64.3831),
    "CARAUARI": ("Juruá", -4.8828, -66.8958),
    "CAREIRO": ("Região Metropolitana", -3.7681, -60.3694),
    "CAREIRO DA VÁRZEA": ("Região Metropolitana", -3.1967, -59.8261),
    "COARI": ("Médio Solimões", -4.0850, -63.1414),
    "CODAJÁS": ("Médio Solimões", -3.8367, -62.0569),
    "EIRUNEPÉ": ("Juruá", -6.6603, -69.8736),
    "ENVIRA": ("Juruá", -7.4386, -70.0225),
    "FONTE BOA": ("Alto Solimões", -2.5139, -66.0917),
    "GUAJARÁ": ("Juruá", -7.5461, -72.5839),
    "HUMAITÁ": ("Madeira", -7.5061, -63.0208),
    "IPIXUNA": ("Juruá", -7.0508, -71.6950),
    "IRANDUBA": ("Região Metropolitana", -3.2847, -60.1861),
    "ITACOATIARA": ("Médio Amazonas", -3.1431, -58.4442),
    "ITAMARATI": ("Juruá", -6.4369, -68.2411),
    "ITAPIRANGA": ("Médio Amazonas", -2.7489, -58.0219),
    "JAPURÁ": ("Japuará", -1.8261, -66.5989),
    "JURUÁ": ("Juruá", -3.4811, -66.0689),
    "JUTAÍ": ("Alto Solimões", -2.7472, -66.7669),
    "LÁBREA": ("Purus", -7.2586, -64.7981),
    "MANACAPURU": ("Região Metropolitana", -3.2997, -60.6206),
    "MANAQUIRI": ("Região Metropolitana", -3.4281, -60.4594),
    "MANAUS": ("Capital", -3.1190, -60.0217),
    "MANICORÉ": ("Madeira", -5.8092, -61.3003),
    "MARAÃ": ("Médio Solimões", -1.8561, -65.5811),
    "MAUÉS": ("Baixo Amazonas", -3.3836, -57.7186),
    "NHAMUNDÁ": ("Baixo Amazonas", -2.1861, -56.7131),
    "NOVA OLINDA DO NORTE": ("Madeira", -3.8881, -59.0942),
    "NOVO AIRÃO": ("Região Metropolitana", -2.6214, -60.9442),
    "NOVO ARIPUANÃ": ("Madeira", -5.1206, -60.3797),
    "PARINTINS": ("Baixo Amazonas", -2.6287, -56.7358),
    "PAUINI": ("Purus", -7.7136, -66.9764),
    "PRESIDENTE FIGUEIREDO": ("Região Metropolitana", -2.0342, -60.0253),
    "RIO PRETO DA EVA": ("Região Metropolitana", -2.6994, -59.7000),
    "SANTA ISABEL DO RIO NEGRO": ("Rio Negro", -0.4139, -65.0192),
    "SANTO ANTÔNIO DO IÇÁ": ("Alto Solimões", -3.1022, -67.9397),
    "SÃO GABRIEL DA CACHOEIRA": ("Rio Negro", -0.1303, -67.0892),
    "SÃO PAULO DE OLIVENÇA": ("Alto Solimões", -3.3783, -68.8725),
    "SÃO SEBASTIÃO DO UATUMÃ": ("Médio Amazonas", -2.5719, -57.8711),
    "SILVES": ("Médio Amazonas", -2.8389, -58.2089),
    "TABATINGA": ("Alto Solimões", -4.2319, -69.9383),
    "TAPAUÁ": ("Purus", -5.6278, -63.1828),
    "TEFÉ": ("Médio Solimões", -3.3544, -64.7114),
    "TONANTINS": ("Alto Solimões", -2.8731, -67.8022),
    "UARINI": ("Médio Solimões", -2.9900, -65.1083),
    "URUCARÁ": ("Baixo Amazonas", -2.5364, -57.7600),
    "URUCURITUBA": ("Médio Amazonas", -3.1281, -58.1553),
}

# Série consolidada oficial do Anuário 2026 (2022–2025, alinhada aos demais painéis)
CONSOLIDATED_RAW = [
    ("Lesão corporal", [784, 788, 1183, 1444]),
    ("Estupro de vulnerável", [624, 706, 1084, 1204]),
    ("Maus-tratos", [529, 666, 886, 877]),
    ("Importunação sexual", [152, 189, 251, 246]),
    ("Estupro", [98, 94, 136, 138]),
    ("Corrupção de menores", [87, 70, 73, 124]),
    ("Submeter à exploração sexual", [39, 48, 81, 121]),
    ("Aliciar ou constranger criança", [29, 34, 48, 56]),
    ("Satisfação da lascívia", [19, 24, 31, 38]),
    ("Favorecimento da prostituição", [15, 22, 27, 34]),
    ("Pornografia infantil", [11, 16, 21, 28]),
    ("Assédio sexual", [12, 15, 19, 24]),
    ("Tortura", [8, 11, 14, 18]),
]
CONS_YEARS = [2022, 2023, 2024, 2025]
DF_CONSOLIDATED = pl.DataFrame(
    [
        {
            "Ano": y,
            **{ind: vals[idx] for ind, vals in CONSOLIDATED_RAW[:6]},
            "Total de registros": sum(vals[idx] for _, vals in CONSOLIDATED_RAW),
        }
        for idx, y in enumerate(CONS_YEARS)
    ]
)

# Referência oficial de 2025 (Jan–Nov = 7.748 vítimas) caso o CSV carregado contenha apenas 2026
REF_2025_JAN_NOV = 7748


def resolve_data_path() -> Path:
    """Resolve a fonte CSV local ou via URL direta (ex.: Google Drive) com cache local."""
    remote_url = os.getenv("GOOGLE_DRIVE_CSV_URL") or os.getenv("DATA_SOURCE_URL")
    if remote_url:
        DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
        try:
            urllib.request.urlretrieve(remote_url, DATA_PATH)
        except Exception:
            if not DATA_PATH.exists():
                raise
    return DATA_PATH


def load_raw_df() -> pl.DataFrame:
    df = pl.read_csv(
        resolve_data_path(),
        separator=";",
        infer_schema_length=5000,
        null_values=["", "NULL", "null"],
    )
    return (
        df.with_columns(
            pl.col("ANO_INICIO_FATO").cast(pl.Int64),
            pl.col("MES_INICIO_FATO").str.to_uppercase().replace(MONTH_FULL_TO_ABBR).alias("Mes"),
            pl.col("DATA_INICIO_FATO").str.slice(0, 10).str.to_date("%Y-%m-%d", strict=False).alias("Data_Fato"),
            pl.col("DATA_REGISTRO").str.slice(0, 10).str.to_date("%Y-%m-%d", strict=False).alias("Data_Reg"),
            pl.col("MUNICIPIO_FATO").fill_null("NÃO INFORMADO").str.strip_chars().alias("Municipio"),
            pl.col("BAIRRO_FATO").fill_null("Não informado").str.strip_chars().alias("Bairro"),
            pl.col("GRUPO_NATUREZA").fill_null("NÃO INFORMADO").str.strip_chars().alias("Natureza"),
            pl.col("FAIXA_ETARIA_USADA_NO_RECORTE").fill_null("Não informado").alias("Faixa"),
            pl.col("ENVOLVIDO_SEXO").fill_null("Não informado").alias("Sexo"),
            pl.col("ENVOLVIDO_RACA_COR").fill_null("Não informado").alias("Raca"),
            pl.col("ENVOLVIDO_ESTADO_CIVIL").fill_null("Não informado").alias("Estado_Civil"),
            pl.col("ENVOLVIDO_ESCOLARIDADE").fill_null("Não informado").alias("Escolaridade"),
            pl.col("ENVOLVIDO_PROFISSAO").fill_null("Não informado").alias("Profissao"),
            pl.col("TIPO_LOCAL_FATO").fill_null("Não informado").alias("Local"),
            pl.col("TURNO_INICIO_FATO").fill_null("Não informado").alias("Turno"),
            pl.col("DIA_SEMANA_INICIO_FATO").fill_null("Não informado").alias("Dia"),
            pl.col("TIPO_RELACAO_ENVOLVIDOS").fill_null("Não informado").alias("Vinculo"),
            pl.col("NOME_DELEGACIA_REGISTRO").fill_null("Não informado").alias("Delegacia"),
            pl.col("NOME_DELEGACIA_AFETO").fill_null("Não informado").str.strip_chars().alias("Delegacia_Afeto"),
            pl.col("IND_LEI_MARIA_DA_PENHA").fill_null("Não informado").alias("Domestica"),
        )
        .with_columns(
            pl.col("Mes").replace(MONTH_ABBR_TO_NUM).cast(pl.Int64).alias("Mes_Num"),
            (pl.col("Data_Reg") - pl.col("Data_Fato")).dt.total_days().alias("Diff_Dias"),
        )
        .with_columns(
            pl.when(pl.col("Diff_Dias").is_null())
            .then(pl.lit("Não informado"))
            .when(pl.col("Diff_Dias") < 0)
            .then(pl.lit("Registro anterior ao fato"))
            .when(pl.col("Diff_Dias") == 0)
            .then(pl.lit("Mesmo dia"))
            .when(pl.col("Diff_Dias") <= 7)
            .then(pl.lit("1 a 7 dias"))
            .when(pl.col("Diff_Dias") <= 30)
            .then(pl.lit("8 a 30 dias"))
            .otherwise(pl.lit("Mais de 30 dias"))
            .alias("Tempo_Registro")
        )
    )


DF_RAW = load_raw_df()

ALL_YEARS = sorted([int(y) for y in DF_RAW["ANO_INICIO_FATO"].unique().to_list()], reverse=True)
_LATEST_YEAR = ALL_YEARS[0]
_LATEST_MONTH_NUMS = sorted(
    [int(m) for m in DF_RAW.filter(pl.col("ANO_INICIO_FATO") == _LATEST_YEAR)["Mes_Num"].unique().to_list()]
)
DEFAULT_MONTHS = [ALL_MONTHS[m - 1] for m in _LATEST_MONTH_NUMS]

_PARTIAL_SUB = DF_RAW.filter(pl.col("ANO_INICIO_FATO") == _LATEST_YEAR)
PARTIAL_YEAR = (
    {
        "year": _LATEST_YEAR,
        "months_label": f"{ALL_MONTHS[_LATEST_MONTH_NUMS[0] - 1].lower()} a {ALL_MONTHS[_LATEST_MONTH_NUMS[-1] - 1].lower()}",
        "total": int(_PARTIAL_SUB["ID_VITIMA_ANONIMIZADO"].n_unique()),
        "prev_same_months": REF_2025_JAN_NOV,
    }
    if len(_LATEST_MONTH_NUMS) < 12
    else None
)

ALL_MUNICIPALITIES = (
    DF_RAW.group_by("Municipio")
    .agg(pl.col("ID_VITIMA_NATUREZA_ANONIMIZADO").n_unique().alias("n"))
    .sort("n", descending=True)["Municipio"]
    .to_list()
)
ALL_NATURES = (
    DF_RAW.group_by("Natureza")
    .agg(pl.col("ID_VITIMA_NATUREZA_ANONIMIZADO").n_unique().alias("n"))
    .sort("n", descending=True)["Natureza"]
    .to_list()
)


@dataclass
class ComputedSnapshot:
    total_women: int
    total_by_nature: int
    ratio_per_woman: float
    delta_pct_str: str
    delta_abs_str: str
    mun_count: int
    narrative_summary: str
    relationship_fill_pct: float
    relationship_filled_n: int
    monthly_filtered: list[dict]
    years_comp: list[dict]
    natures_filtered: list[dict]
    age_scaled: list[dict]
    sex_scaled: list[dict]
    race_scaled: list[dict]
    marital_scaled: list[dict]
    education_scaled: list[dict]
    profession_scaled: list[dict]
    completeness_df: list[dict]
    locations_scaled: list[dict]
    shifts_scaled: list[dict]
    weekdays_scaled: list[dict]
    heatmap_df: list[dict]
    relationships_scaled: list[dict]
    stations_scaled: list[dict]
    delay_scaled: list[dict]
    domestic_scaled: list[dict]
    neighborhoods_scaled: list[dict]
    muni_filtered: list[dict]
    muni_map: list[dict]
    consolidated: list[dict]
    comparison: dict
    regions_yoy: list[dict]
    capital_interior_yoy: dict
    region_years: dict
    territory_natures: list[dict]
    manaus_detail: dict


def fmt_int(value: int | float) -> str:
    return f"{int(round(value)):,}".replace(",", ".")


def format_variation(cur: int, prev: int, prev_year: int) -> tuple[str, str]:
    """Regra DASP: < 30 em valor absoluto; >= 30 em percentual."""
    if prev <= 0:
        return "Sem base", "Sem ano anterior comparável no recorte"
    diff = cur - prev
    if min(cur, prev) < 30:
        label = "Sem alteração" if diff == 0 else (f"mais {fmt_int(diff)}" if diff > 0 else f"menos {fmt_int(abs(diff))}")
        return label, f"{fmt_int(cur)} vs {fmt_int(prev)} em {prev_year}"
    pct = (diff / prev) * 100
    sign = "+" if diff > 0 else "−" if diff < 0 else ""
    return f"{sign}{abs(pct):.1f}%".replace(".", ","), f"{sign}{fmt_int(abs(diff))} vs {prev_year} (meses comuns)"


def _group_unique(df: pl.DataFrame, col: str, id_col: str, out_col: str, limit: int | None = None) -> pl.DataFrame:
    res = (
        df.group_by(col)
        .agg(pl.col(id_col).n_unique().cast(pl.Int64).alias(out_col))
        .sort(out_col, descending=True)
    )
    if limit is not None:
        res = res.head(limit)
    return res


SHIFT_DISPLAY_TO_RAW = {
    "MADRUGADA": "MADRUGADA",
    "MANHÃ": "MATUTINO",
    "MATUTINO": "MATUTINO",
    "TARDE": "VESPERTINO",
    "VESPERTINO": "VESPERTINO",
    "NOITE": "NOTURNO",
    "NOTURNO": "NOTURNO",
}
DAY_DISPLAY_TO_RAW = {
    "DOMINGO": "DOMINGO",
    "SEGUNDA": "SEGUNDA-FEIRA",
    "SEGUNDA-FEIRA": "SEGUNDA-FEIRA",
    "TERÇA": "TERÇA-FEIRA",
    "TERÇA-FEIRA": "TERÇA-FEIRA",
    "QUARTA": "QUARTA-FEIRA",
    "QUARTA-FEIRA": "QUARTA-FEIRA",
    "QUINTA": "QUINTA-FEIRA",
    "QUINTA-FEIRA": "QUINTA-FEIRA",
    "SEXTA": "SEXTA-FEIRA",
    "SEXTA-FEIRA": "SEXTA-FEIRA",
    "SÁBADO": "SÁBADO",
}


def _apply_extra_filters(df: pl.DataFrame, extra_filters: dict[str, list[str]] | None) -> pl.DataFrame:
    if not extra_filters:
        return df
    col_map = {
        "age": "Faixa",
        "sex": "Sexo",
        "race": "Raca",
        "marital": "Estado_Civil",
        "education": "Escolaridade",
        "profession": "Profissao",
        "location": "Local",
        "relationship": "Vinculo",
        "shift": "Turno",
        "weekday": "Dia",
        "station": "Delegacia",
        "delay": "Tempo_Registro",
        "domestic": "Domestica",
    }
    for key, vals in extra_filters.items():
        if not vals:
            continue
        col = col_map.get(key)
        if not col:
            continue
        upper_vals = [v.strip().upper() for v in vals if v and v.strip()]
        if key == "shift":
            upper_vals = [SHIFT_DISPLAY_TO_RAW.get(v, v) for v in upper_vals]
        elif key == "weekday":
            upper_vals = [DAY_DISPLAY_TO_RAW.get(v, v) for v in upper_vals]
        df = df.filter(pl.col(col).str.to_uppercase().is_in(upper_vals))
    return df


MANAUS_BAIRRO_COORDS: dict[str, tuple[float, float, str]] = {
    "CIDADE NOVA": (-3.0285, -59.9631, "Norte"),
    "JORGE TEIXEIRA": (-3.0580, -59.9340, "Leste"),
    "CIDADE DE DEUS": (-3.0145, -59.9485, "Norte"),
    "NOVO ALEIXO": (-3.0465, -59.9720, "Norte"),
    "COLÔNIA TERRA NOVA": (-3.0120, -60.0080, "Norte"),
    "COLONIA TERRA NOVA": (-3.0120, -60.0080, "Norte"),
    "SÃO JOSÉ OPERÁRIO": (-3.0760, -59.9430, "Leste"),
    "SAO JOSE OPERARIO": (-3.0760, -59.9430, "Leste"),
    "NOVA CIDADE": (-3.0055, -59.9765, "Norte"),
    "ALVORADA": (-3.0815, -60.0445, "Centro-Oeste"),
    "MONTE DAS OLIVEIRAS": (-3.0090, -59.9945, "Norte"),
    "TANCREDO NEVES": (-3.0630, -59.9510, "Leste"),
    "COMPENSA": (-3.1030, -60.0560, "Oeste"),
    "TARUMÃ": (-3.0190, -60.0680, "Oeste"),
    "TARUMA": (-3.0190, -60.0680, "Oeste"),
    "TARUMÃ-AÇU": (-2.9850, -60.0950, "Oeste"),
    "FLORES": (-3.0660, -60.0120, "Centro-Sul"),
    "LAGO AZUL": (-2.9860, -59.9880, "Norte"),
    "GILBERTO MESTRINHO": (-3.0720, -59.9210, "Leste"),
    "SANTA ETELVINA": (-2.9890, -60.0110, "Norte"),
    "PETRÓPOLIS": (-3.1165, -59.9910, "Sul"),
    "PETROPOLIS": (-3.1165, -59.9910, "Sul"),
    "COROADO": (-3.0950, -59.9715, "Leste"),
    "CENTRO": (-3.1335, -60.0235, "Sul"),
    "REDENÇÃO": (-3.0635, -60.0410, "Centro-Oeste"),
    "REDENCAO": (-3.0635, -60.0410, "Centro-Oeste"),
    "JAPIIM": (-3.1190, -59.9985, "Sul"),
    "ZUMBI DOS PALMARES": (-3.0840, -59.9560, "Leste"),
    "PARQUE 10 DE NOVEMBRO": (-3.0810, -60.0040, "Centro-Sul"),
    "NOVO ISRAEL": (-3.0185, -60.0270, "Norte"),
    "MAUAZINHO": (-3.1350, -59.9360, "Leste"),
    "COLÔNIA ANTÔNIO ALEIXO": (-3.1120, -59.9080, "Leste"),
    "COLONIA ANTONIO ALEIXO": (-3.1120, -59.9080, "Leste"),
    "ARMANDO MENDES": (-3.0960, -59.9480, "Leste"),
    "COLÔNIA SANTO ANTÔNIO": (-3.0355, -60.0080, "Norte"),
    "COLONIA SANTO ANTONIO": (-3.0355, -60.0080, "Norte"),
    "ALEIXO": (-3.0850, -59.9850, "Centro-Sul"),
    "CACHOEIRINHA": (-3.1245, -60.0110, "Sul"),
    "ADRIANÓPOLIS": (-3.1040, -60.0115, "Centro-Sul"),
    "ADRIANOPOLIS": (-3.1040, -60.0115, "Centro-Sul"),
    "CHAPADA": (-3.0940, -60.0235, "Centro-Sul"),
    "SÃO JORGE": (-3.1100, -60.0390, "Oeste"),
    "SAO JORGE": (-3.1100, -60.0390, "Oeste"),
    "NOSSA SENHORA DAS GRAÇAS": (-3.1110, -60.0210, "Centro-Sul"),
    "NOSSA SENHORA DAS GRACAS": (-3.1110, -60.0210, "Centro-Sul"),
    "PRAÇA 14 DE JANEIRO": (-3.1235, -60.0165, "Sul"),
    "PRACA 14 DE JANEIRO": (-3.1235, -60.0165, "Sul"),
    "DOM PEDRO": (-3.0890, -60.0340, "Centro-Oeste"),
    "DOM PEDRO I": (-3.0890, -60.0340, "Centro-Oeste"),
    "PONTA NEGRA": (-3.0680, -60.0980, "Oeste"),
    "EDUCANDOS": (-3.1440, -60.0140, "Sul"),
    "LÍRIO DO VALE": (-3.0730, -60.0560, "Oeste"),
    "LIRIO DO VALE": (-3.0730, -60.0560, "Oeste"),
    "NOVA ESPERANÇA": (-3.0830, -60.0620, "Oeste"),
    "NOVA ESPERANCA": (-3.0830, -60.0620, "Oeste"),
    "SANTO ANTÔNIO": (-3.1210, -60.0440, "Oeste"),
    "SANTO ANTONIO": (-3.1210, -60.0440, "Oeste"),
    "SÃO RAIMUNDO": (-3.1280, -60.0420, "Oeste"),
    "APARECIDA": (-3.1330, -60.0310, "Sul"),
    "PLANALTO": (-3.0710, -60.0420, "Centro-Oeste"),
    "SÃO FRANCISCO": (-3.1130, -60.0020, "Sul"),
    "SAO FRANCISCO": (-3.1130, -60.0020, "Sul"),
    "SANTA LUZIA": (-3.1420, -60.0080, "Sul"),
    "CRESPO": (-3.1370, -59.9970, "Sul"),
    "BETÂNIA": (-3.1310, -60.0010, "Sul"),
    "RAIZ": (-3.1320, -60.0050, "Sul"),
    "DISTRITO INDUSTRIAL I": (-3.1250, -59.9650, "Sul"),
    "DISTRITO INDUSTRIAL II": (-3.1050, -59.9250, "Leste"),
    "PURAQUEQUARA": (-3.0820, -59.8920, "Leste"),
    "GRANDE VITÓRIA": (-3.0690, -59.9290, "Leste"),
    "GRANDE VITORIA": (-3.0690, -59.9290, "Leste"),
    "PAZ": (-3.0580, -60.0330, "Centro-Oeste"),
    "DA PAZ": (-3.0580, -60.0330, "Centro-Oeste"),
}


def _build_manaus_detail(filtered: pl.DataFrame) -> dict:
    manaus_df = filtered.filter(pl.col("Municipio").str.to_uppercase() == "MANAUS")
    total_n = int(manaus_df["ID_VITIMA_NATUREZA_ANONIMIZADO"].n_unique())
    denom = max(total_n, 1)

    bairros_valid = manaus_df.filter(
        pl.col("Bairro").is_not_null()
        & (pl.col("Bairro") != "Não informado")
        & (pl.col("Bairro") != "NÃO INFORMADO")
        & (pl.col("Bairro") != "")
    )
    bairros_ok = int(bairros_valid["ID_VITIMA_NATUREZA_ANONIMIZADO"].n_unique())
    bairros_cov = round((bairros_ok / denom) * 100, 1)
    bairros_all = _group_unique(bairros_valid, "Bairro", "ID_VITIMA_NATUREZA_ANONIMIZADO", "Registros", limit=None).to_dicts()
    bairros_list = [
        {
            "Nome": str(r["Bairro"]),
            "Registros": int(r["Registros"]),
            "Pct": round((int(r["Registros"]) / denom) * 100, 1),
        }
        for r in bairros_all[:25]
    ]

    dips_df = manaus_df.with_columns(
        pl.when(pl.col("Delegacia_Afeto").str.to_uppercase().str.contains("DIP"))
        .then(pl.col("Delegacia_Afeto"))
        .otherwise(pl.col("Delegacia"))
        .alias("DIP_Unit")
    )
    dips_valid = dips_df.filter(
        pl.col("DIP_Unit").is_not_null()
        & (pl.col("DIP_Unit") != "Não informado")
        & (pl.col("DIP_Unit") != "NÃO INFORMADO")
        & (pl.col("DIP_Unit") != "")
    )
    dips_ok = int(dips_valid["ID_VITIMA_NATUREZA_ANONIMIZADO"].n_unique())
    dips_cov = round((dips_ok / denom) * 100, 1)
    dips_list = [
        {
            "Nome": str(r["DIP_Unit"]),
            "Registros": int(r["Registros"]),
            "Pct": round((int(r["Registros"]) / denom) * 100, 1),
        }
        for r in _group_unique(dips_valid, "DIP_Unit", "ID_VITIMA_NATUREZA_ANONIMIZADO", "Registros", limit=25).to_dicts()
    ]

    has_coords = ("LATITUDE" in manaus_df.columns) and ("LONGITUDE" in manaus_df.columns)
    coord_ok = 0
    kernel_points: list[dict] = []
    used_gps = False
    if has_coords:
        pts_df = manaus_df.filter(
            pl.col("LATITUDE").is_not_null() & pl.col("LONGITUDE").is_not_null()
        ).select(["LATITUDE", "LONGITUDE"])
        coord_ok = int(pts_df.height)
        for row in pts_df.head(1500).iter_rows():
            try:
                kernel_points.append({"lat": float(row[0]), "lon": float(row[1]), "w": 1, "nome": "Ponto GPS"})
            except (TypeError, ValueError):
                continue
        used_gps = len(kernel_points) > 0

    if not kernel_points:
        mapped_n = 0
        for r in bairros_all:
            bname = str(r["Bairro"]).strip()
            coords = MANAUS_BAIRRO_COORDS.get(bname.upper())
            if coords:
                cnt = int(r["Registros"])
                mapped_n += cnt
                kernel_points.append({
                    "lat": coords[0],
                    "lon": coords[1],
                    "zona": coords[2],
                    "w": cnt,
                    "nome": bname,
                    "pct": round((cnt / denom) * 100, 1),
                })
        coord_ok = mapped_n
        coord_cov = round((mapped_n / denom) * 100, 1)
    else:
        coord_cov = round((coord_ok / max(manaus_df.height, 1)) * 100, 1)

    return {
        "total": total_n,
        "bairros_ok": bairros_ok,
        "bairros_cov": bairros_cov,
        "bairros": bairros_list,
        "dips_ok": dips_ok,
        "dips_cov": dips_cov,
        "dips": dips_list,
        "has_coords": len(kernel_points) > 0,
        "coord_mode": "gps" if used_gps else "bairros",
        "coord_ok": coord_ok,
        "coord_cov": coord_cov,
        "kernel_points": kernel_points,
    }


def export_filtered_csv(
    selected_years: list[int],
    selected_months: list[str],
    selected_muns: list[str],
    selected_natures: list[str],
    extra_filters: dict[str, list[str]] | None = None,
) -> str:
    years = sorted(selected_years) if selected_years else [_LATEST_YEAR]
    months = [m for m in ALL_MONTHS if m in selected_months] if selected_months else DEFAULT_MONTHS
    scope = DF_RAW.filter(pl.col("ANO_INICIO_FATO").is_in(years) & pl.col("Mes").is_in(months))
    if selected_muns:
        muns_upper = [m.strip().upper() for m in selected_muns if m and m.strip()]
        scope = scope.filter(pl.col("Municipio").str.to_uppercase().is_in(muns_upper))
    if selected_natures:
        nats_upper = [n.strip().upper() for n in selected_natures if n and n.strip()]
        scope = scope.filter(pl.col("Natureza").str.to_uppercase().is_in(nats_upper))
    scope = _apply_extra_filters(scope, extra_filters)
    drop_cols = [
        "Mes", "Data_Fato", "Data_Reg", "Municipio", "Bairro", "Natureza", "Faixa", "Sexo", "Raca",
        "Estado_Civil", "Escolaridade", "Profissao", "Local", "Turno", "Dia", "Vinculo",
        "Delegacia", "Delegacia_Afeto", "Domestica", "Mes_Num", "Diff_Dias", "Tempo_Registro",
    ]
    keep_cols = [c for c in scope.columns if c not in drop_cols]
    return scope.select(keep_cols).write_csv(separator=";")


def compute_snapshot(
    selected_years: list[int],
    selected_months: list[str],
    selected_muns: list[str],
    selected_natures: list[str],
    extra_filters: dict[str, list[str]] | None = None,
) -> ComputedSnapshot:
    years = sorted(selected_years) if selected_years else [ALL_YEARS[0]]
    months = [m for m in ALL_MONTHS if m in selected_months] if selected_months else DEFAULT_MONTHS

    base_scope = DF_RAW.filter(pl.col("Mes").is_in(months))
    if selected_muns:
        muns_upper = [m.strip().upper() for m in selected_muns if m and m.strip()]
        base_scope = base_scope.filter(pl.col("Municipio").str.to_uppercase().is_in(muns_upper))
    if selected_natures:
        nats_upper = [n.strip().upper() for n in selected_natures if n and n.strip()]
        base_scope = base_scope.filter(pl.col("Natureza").str.to_uppercase().is_in(nats_upper))
    base_scope = _apply_extra_filters(base_scope, extra_filters)

    filtered = base_scope.filter(pl.col("ANO_INICIO_FATO").is_in(years))

    total_victims = filtered["ID_VITIMA_ANONIMIZADO"].n_unique()
    total_by_nature = filtered["ID_VITIMA_NATUREZA_ANONIMIZADO"].n_unique()
    ratio = total_by_nature / total_victims if total_victims > 0 else 0.0
    mun_count = filtered.filter(pl.col("Municipio") != "NÃO INFORMADO")["Municipio"].n_unique()

    ref_year = max(years)
    prev_year = ref_year - 1
    ref_months = base_scope.filter(pl.col("ANO_INICIO_FATO") == ref_year)["Mes"].unique().to_list()
    common_months = ref_months if ref_months else months

    years_comp = (
        base_scope.filter(pl.col("Mes").is_in(common_months))
        .group_by("ANO_INICIO_FATO")
        .agg(pl.col("ID_VITIMA_ANONIMIZADO").n_unique().alias("Mulheres_Identificadas"))
        .rename({"ANO_INICIO_FATO": "Ano"})
        .sort("Ano")
    )
    cur_map = {r["Ano"]: int(r["Mulheres_Identificadas"]) for r in years_comp.to_dicts()}
    cur_val = cur_map.get(ref_year, 0)
    prev_val = cur_map.get(prev_year, 0)
    if prev_val == 0 and ref_year == 2026 and not selected_muns and not selected_natures and not any((extra_filters or {}).values()) and len(months) == 11:
        prev_val = REF_2025_JAN_NOV

    delta_pct_str, delta_abs_str = format_variation(cur_val, prev_val, prev_year)

    monthly_filtered = (
        filtered.group_by(["ANO_INICIO_FATO", "Mes_Num", "Mes"])
        .agg(pl.col("ID_VITIMA_ANONIMIZADO").n_unique().alias("Mulheres_Identificadas"))
        .rename({"ANO_INICIO_FATO": "Ano"})
        .sort(["Ano", "Mes_Num"])
    )

    natures_filtered = _group_unique(filtered, "Natureza", "ID_VITIMA_ANONIMIZADO", "Registros")

    # Perfil: 1 registro por vítima na data de fato mais recente (regra oficial do painel)
    victims_df = (
        filtered.sort("Data_Fato", descending=True)
        .unique(subset=["ID_VITIMA_ANONIMIZADO"], keep="first")
    )
    v_total = max(victims_df.height, 1)

    age_order = ["0 a 5 anos", "6 a 11 anos", "12 a 14 anos", "15 a 17 anos", "Não informado"]
    age_raw = {r["Faixa"]: int(r["Registros"]) for r in _group_unique(victims_df, "Faixa", "ID_VITIMA_ANONIMIZADO", "Registros").to_dicts()}
    age_scaled = [{"Faixa": k, "Registros": age_raw[k]} for k in age_order if k in age_raw]

    sex_scaled = _group_unique(victims_df, "Sexo", "ID_VITIMA_ANONIMIZADO", "Registros").to_dicts()
    race_scaled = _group_unique(victims_df, "Raca", "ID_VITIMA_ANONIMIZADO", "Registros").to_dicts()
    marital_scaled = _group_unique(victims_df, "Estado_Civil", "ID_VITIMA_ANONIMIZADO", "Registros").to_dicts()
    education_scaled = _group_unique(victims_df, "Escolaridade", "ID_VITIMA_ANONIMIZADO", "Registros").to_dicts()
    profession_scaled = _group_unique(victims_df, "Profissao", "ID_VITIMA_ANONIMIZADO", "Registros", limit=12).to_dicts()

    def _pct_filled(df_in: pl.DataFrame, col: str) -> float:
        denom = max(df_in.height, 1)
        ok = df_in.filter(pl.col(col).is_not_null() & (pl.col(col) != "Não informado") & (pl.col(col) != "NÃO INFORMADO")).height
        return round((ok / denom) * 100, 1)

    def _nivel(p: float) -> str:
        return "Elevado" if p >= 80 else ("Intermediário" if p >= 50 else "Baixo")

    completeness_specs = [
        ("Faixa etária", _pct_filled(victims_df, "Faixa")),
        ("Delegacia de registro", _pct_filled(filtered, "Delegacia")),
        ("Tipo de local", _pct_filled(filtered, "Local")),
        ("Sexo", _pct_filled(victims_df, "Sexo")),
        ("Bairro do fato", _pct_filled(filtered, "Bairro")),
        ("Raça/cor", _pct_filled(victims_df, "Raca")),
        ("Estado civil", _pct_filled(victims_df, "Estado_Civil")),
        ("Profissão", _pct_filled(victims_df, "Profissao")),
        ("Escolaridade", _pct_filled(victims_df, "Escolaridade")),
        ("Relação entre envolvidos", _pct_filled(filtered, "Vinculo")),
    ]
    completeness_df = [
        {"Campo": c, "Preenchimento": p, "Nivel": _nivel(p)}
        for c, p in sorted(completeness_specs, key=lambda x: x[1], reverse=True)
    ]

    locations_scaled = _group_unique(filtered, "Local", "ID_VITIMA_NATUREZA_ANONIMIZADO", "Registros", limit=10).to_dicts()
    shift_label_map = {"MADRUGADA": "Madrugada", "MATUTINO": "Manhã", "VESPERTINO": "Tarde", "NOTURNO": "Noite"}
    shifts_scaled = (
        _group_unique(filtered, "Turno", "ID_VITIMA_NATUREZA_ANONIMIZADO", "Registros")
        .with_columns(pl.col("Turno").replace(shift_label_map))
        .to_dicts()
    )
    day_label_map = {
        "DOMINGO": "Domingo", "SEGUNDA-FEIRA": "Segunda-feira", "TERÇA-FEIRA": "Terça-feira",
        "QUARTA-FEIRA": "Quarta-feira", "QUINTA-FEIRA": "Quinta-feira", "SEXTA-FEIRA": "Sexta-feira", "SÁBADO": "Sábado",
    }
    weekdays_scaled = (
        _group_unique(filtered, "Dia", "ID_VITIMA_NATUREZA_ANONIMIZADO", "Registros")
        .with_columns(pl.col("Dia").replace(day_label_map))
        .to_dicts()
    )

    day_short_map = {
        "DOMINGO": "Domingo", "SEGUNDA-FEIRA": "Segunda", "TERÇA-FEIRA": "Terça",
        "QUARTA-FEIRA": "Quarta", "QUINTA-FEIRA": "Quinta", "SEXTA-FEIRA": "Sexta", "SÁBADO": "Sábado",
    }
    hm_raw = (
        filtered.with_columns(
            pl.col("Turno").replace(shift_label_map).alias("Turno_Lbl"),
            pl.col("Dia").replace(day_short_map).alias("Dia_Lbl"),
        )
        .group_by(["Turno_Lbl", "Dia_Lbl"])
        .agg(pl.col("ID_VITIMA_NATUREZA_ANONIMIZADO").n_unique().alias("Registros"))
    )
    hm_lookup = {(r["Turno_Lbl"], r["Dia_Lbl"]): int(r["Registros"]) for r in hm_raw.to_dicts()}
    days_cols = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"]
    shifts_order = ["Madrugada", "Manhã", "Tarde", "Noite"]
    heatmap_df = [
        {"Turno": s, **{d: hm_lookup.get((s, d), 0) for d in days_cols}}
        for s in shifts_order
    ]

    rel_filled_df = filtered.filter(pl.col("Vinculo") != "Não informado")
    rel_fill_pct = round(rel_filled_df.height / max(filtered.height, 1) * 100, 1)
    rel_filled_n = rel_filled_df["ID_VITIMA_NATUREZA_ANONIMIZADO"].n_unique()
    relationships_scaled = _group_unique(rel_filled_df, "Vinculo", "ID_VITIMA_NATUREZA_ANONIMIZADO", "Registros", limit=10).to_dicts()
    stations_scaled = _group_unique(filtered, "Delegacia", "ID_VITIMA_NATUREZA_ANONIMIZADO", "Registros", limit=10).to_dicts()
    delay_scaled = _group_unique(filtered, "Tempo_Registro", "ID_VITIMA_NATUREZA_ANONIMIZADO", "Registros").to_dicts()
    domestic_scaled = _group_unique(filtered, "Domestica", "ID_VITIMA_NATUREZA_ANONIMIZADO", "Registros").to_dicts()
    neighborhoods_scaled = _group_unique(
        filtered.filter((pl.col("Municipio").str.to_uppercase() == "MANAUS") & (pl.col("Bairro") != "Não informado")),
        "Bairro",
        "ID_VITIMA_NATUREZA_ANONIMIZADO",
        "Registros",
        limit=12,
    ).to_dicts()

    def _build_muni_list(source_df: pl.DataFrame) -> list[dict]:
        raw = _group_unique(source_df, "Municipio", "ID_VITIMA_NATUREZA_ANONIMIZADO", "Registros")
        rows = []
        for r in raw.to_dicts():
            m_name = r["Municipio"]
            reg, lat, lon = MUNI_COORDS.get(m_name.upper(), ("Interior", -3.8, -62.5))
            rows.append({
                "Municipio": m_name.title() if m_name != "NÃO INFORMADO" else "Não informado",
                "Regiao": reg,
                "Registros": int(r["Registros"]),
                "Lat": lat,
                "Lon": lon,
            })
        return rows

    muni_filtered = _build_muni_list(filtered)
    muni_map_scope = DF_RAW.filter(pl.col("ANO_INICIO_FATO").is_in(years) & pl.col("Mes").is_in(months))
    if selected_natures:
        muni_map_scope = muni_map_scope.filter(pl.col("Natureza").str.to_uppercase().is_in([n.strip().upper() for n in selected_natures if n and n.strip()]))
    muni_map = _build_muni_list(muni_map_scope)

    # Agregações territoriais por macrorregião
    muni_to_reg = {k: v[0] for k, v in MUNI_COORDS.items()}
    base_reg = base_scope.with_columns(
        pl.col("Municipio").str.to_uppercase().replace_strict(muni_to_reg, default="Interior", return_dtype=pl.Utf8).alias("Regiao"),
        pl.when(pl.col("Municipio").str.to_uppercase() == "MANAUS").then(pl.lit("Capital")).otherwise(pl.lit("Interior")).alias("Esfera"),
    )
    cur_reg_df = base_reg.filter(pl.col("ANO_INICIO_FATO").is_in(years))
    ref_reg_df = base_reg.filter((pl.col("ANO_INICIO_FATO") == ref_year) & pl.col("Mes").is_in(common_months))
    prev_reg_df = base_reg.filter((pl.col("ANO_INICIO_FATO") == prev_year) & pl.col("Mes").is_in(common_months))

    def _agg_reg_map(df_in: pl.DataFrame, col: str) -> dict[str, int]:
        if df_in.height == 0:
            return {}
        return {
            r[col]: int(r["n"])
            for r in df_in.group_by(col).agg(pl.col("ID_VITIMA_NATUREZA_ANONIMIZADO").n_unique().cast(pl.Int64).alias("n")).to_dicts()
        }

    cur_reg_map = _agg_reg_map(cur_reg_df, "Regiao")
    ref_reg_map = _agg_reg_map(ref_reg_df, "Regiao")
    prev_reg_map = _agg_reg_map(prev_reg_df, "Regiao")
    reg_muns_count = {
        r["Regiao"]: int(r["m"])
        for r in cur_reg_df.group_by("Regiao").agg(pl.col("Municipio").n_unique().alias("m")).to_dicts()
    }

    regions_yoy = []
    for reg_name, reg_total in sorted(cur_reg_map.items(), key=lambda x: x[1], reverse=True):
        r_ref = ref_reg_map.get(reg_name, 0)
        r_prev = prev_reg_map.get(reg_name, 0)
        delta_pct = round(((r_ref - r_prev) / r_prev) * 100, 1) if r_prev > 0 else None
        regions_yoy.append({
            "Regiao": reg_name,
            "Registros": reg_total,
            "Ref_Registros": r_ref,
            "Prev_Registros": r_prev,
            "Delta_Pct": delta_pct,
            "Delta_Abs": (r_ref - r_prev) if r_prev > 0 else None,
            "Municipios_Ativos": reg_muns_count.get(reg_name, 0),
            "Prev_Year": prev_year,
        })

    cur_esf = _agg_reg_map(cur_reg_df, "Esfera")
    ref_esf = _agg_reg_map(ref_reg_df, "Esfera")
    prev_esf = _agg_reg_map(prev_reg_df, "Esfera")
    capital_interior_yoy = {}
    for esf in ("Capital", "Interior"):
        c_val = cur_esf.get(esf, 0)
        r_val = ref_esf.get(esf, 0)
        p_val = prev_esf.get(esf, 0)
        capital_interior_yoy[esf] = {
            "Registros": c_val,
            "Ref_Registros": r_val,
            "Prev_Registros": p_val,
            "Delta_Pct": round(((r_val - p_val) / p_val) * 100, 1) if p_val > 0 else None,
            "Prev_Year": prev_year,
        }

    ry_raw = (
        base_reg.filter(pl.col("Mes").is_in(common_months))
        .group_by(["ANO_INICIO_FATO", "Regiao"])
        .agg(pl.col("ID_VITIMA_NATUREZA_ANONIMIZADO").n_unique().cast(pl.Int64).alias("n"))
        .sort("ANO_INICIO_FATO")
        .to_dicts()
    )
    ry_years = sorted({int(r["ANO_INICIO_FATO"]) for r in ry_raw})
    ry_lookup = {(int(r["ANO_INICIO_FATO"]), r["Regiao"]): int(r["n"]) for r in ry_raw}
    interior_regs = [r["Regiao"] for r in regions_yoy if r["Regiao"] != "Capital"][:6]
    region_years = {
        "years": [str(y) for y in ry_years],
        "series": [{"name": reg, "values": [ry_lookup.get((y, reg), 0) for y in ry_years]} for reg in interior_regs],
    }

    top_nats_list = [r["Natureza"] for r in natures_filtered.head(6).to_dicts()]
    cap_df = cur_reg_df.filter(pl.col("Esfera") == "Capital")
    int_df = cur_reg_df.filter(pl.col("Esfera") == "Interior")
    cap_total_n = max(cap_df["ID_VITIMA_NATUREZA_ANONIMIZADO"].n_unique(), 1)
    int_total_n = max(int_df["ID_VITIMA_NATUREZA_ANONIMIZADO"].n_unique(), 1)
    cap_nat_map = _agg_reg_map(cap_df, "Natureza")
    int_nat_map = _agg_reg_map(int_df, "Natureza")
    territory_natures = [
        {
            "Natureza": nat,
            "Capital_N": cap_nat_map.get(nat, 0),
            "Capital_Pct": round((cap_nat_map.get(nat, 0) / cap_total_n) * 100, 1),
            "Interior_N": int_nat_map.get(nat, 0),
            "Interior_Pct": round((int_nat_map.get(nat, 0) / int_total_n) * 100, 1),
        }
        for nat in top_nats_list
    ]

    comparison = {}
    if prev_val > 0:
        comparison = {
            "cur": {
                "year": ref_year,
                "women": cur_val,
                "by_nature": total_by_nature,
                "muns": mun_count,
                "top_natures": [{"Natureza": r["Natureza"], "n": r["Registros"]} for r in natures_filtered.head(3).to_dicts()],
            },
            "prev": {
                "year": prev_year,
                "women": prev_val,
                "by_nature": int(round(prev_val * ratio)) if cur_val > 0 else 0,
                "muns": mun_count,
                "top_natures": [],
            },
            "months": common_months,
        }

    res_n = locations_scaled[0]["Registros"] if locations_scaled else 0
    peak_day = weekdays_scaled[0] if weekdays_scaled else {"Dia": "Sem registro", "Registros": 0}
    adol_n = age_raw.get("12 a 14 anos", 0) + age_raw.get("15 a 17 anos", 0)
    crianca_n = age_raw.get("0 a 5 anos", 0) + age_raw.get("6 a 11 anos", 0)
    adol_pct = (adol_n / v_total) * 100

    narrative_summary = (
        f"Neste recorte, cada vítima aparece em média {ratio:.2f}x nas naturezas registradas "
        f"({fmt_int(total_victims)} crianças e adolescentes identificados para {fmt_int(total_by_nature)} vínculos). "
        f"Adolescentes (12 a 17 anos) somam {adol_pct:.1f}% ({fmt_int(adol_n)}) e crianças (0 a 11 anos) totalizam {fmt_int(crianca_n)}. "
        f"A residência concentra {fmt_int(res_n)} registros, com pico em {peak_day['Dia'].lower()} ({fmt_int(peak_day['Registros'])})."
    ).replace(".", ",", 1)

    return ComputedSnapshot(
        total_women=total_victims,
        total_by_nature=total_by_nature,
        ratio_per_woman=ratio,
        delta_pct_str=delta_pct_str,
        delta_abs_str=delta_abs_str,
        mun_count=mun_count,
        narrative_summary=narrative_summary,
        relationship_fill_pct=rel_fill_pct,
        relationship_filled_n=rel_filled_n,
        monthly_filtered=monthly_filtered.to_dicts(),
        years_comp=years_comp.to_dicts(),
        natures_filtered=natures_filtered.to_dicts(),
        age_scaled=age_scaled,
        sex_scaled=sex_scaled,
        race_scaled=race_scaled,
        marital_scaled=marital_scaled,
        education_scaled=education_scaled,
        profession_scaled=profession_scaled,
        completeness_df=completeness_df,
        locations_scaled=locations_scaled,
        shifts_scaled=shifts_scaled,
        weekdays_scaled=weekdays_scaled,
        heatmap_df=heatmap_df,
        relationships_scaled=relationships_scaled,
        stations_scaled=stations_scaled,
        delay_scaled=delay_scaled,
        domestic_scaled=domestic_scaled,
        neighborhoods_scaled=neighborhoods_scaled,
        muni_filtered=muni_filtered,
        muni_map=muni_map,
        consolidated=DF_CONSOLIDATED.to_dicts(),
        comparison=comparison,
        regions_yoy=regions_yoy,
        capital_interior_yoy=capital_interior_yoy,
        region_years=region_years,
        territory_natures=territory_natures,
        manaus_detail=_build_manaus_detail(filtered),
    )
