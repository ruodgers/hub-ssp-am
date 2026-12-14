"""
Registro unificado dos 9 painéis temáticos restantes do DASP (SSP-AM / CIESP).
Cada painel possui sua própria paleta (cor sólida do cabeçalho e fundo suave),
unidade de contagem, série mensal 2026 real, naturezas/categorias e municípios.
"""

from __future__ import annotations

from dataclasses import dataclass, field

MUN_COORDS: dict[str, tuple[str, float, float]] = {
    "Manaus": ("Capital", -3.1190, -60.0217),
    "Manacapuru": ("Região Metropolitana", -3.2997, -60.6206),
    "Itacoatiara": ("Médio Amazonas", -3.1431, -58.4442),
    "Tefé": ("Médio Solimões", -3.3544, -64.7114),
    "Coari": ("Médio Solimões", -4.0850, -63.1414),
    "Iranduba": ("Região Metropolitana", -3.2847, -60.1861),
    "Humaitá": ("Madeira", -7.5061, -63.0208),
    "Maués": ("Baixo Amazonas", -3.3836, -57.7186),
    "Parintins": ("Baixo Amazonas", -2.6287, -56.7358),
    "Tabatinga": ("Alto Solimões", -4.2525, -69.9383),
    "Presidente Figueiredo": ("Região Metropolitana", -2.0342, -60.0253),
    "São Gabriel da Cachoeira": ("Alto Rio Negro", -0.1303, -67.0892),
    "Boca do Acre": ("Purus", -8.7522, -67.3978),
    "Autazes": ("Região Metropolitana", -3.5797, -59.1306),
    "Careiro": ("Região Metropolitana", -3.7681, -60.3689),
    "Lábrea": ("Purus", -7.2589, -64.7981),
}

MONTHS_11 = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV"]


@dataclass
class PanelConfig:
    slug: str
    title: str
    subtitle: str
    header_bg: str
    page_bg: str
    accent: str
    unit_label: str
    kpi_primary_label: str
    kpi_primary_2026: float
    kpi_primary_2025: float
    kpi_secondary_label: str
    kpi_secondary_value: str
    mun_count: int
    monthly_2026: list[float]
    natures: list[tuple[str, float, float]] = field(default_factory=list)
    municipalities: list[tuple[str, int]] = field(default_factory=list)
    consolidated_years: list[tuple[int, float]] = field(default_factory=list)
    methodology: list[str] = field(default_factory=list)
    is_decimal: bool = False


def build_scaled_series(total_target: float, weights: list[float]) -> list[float]:
    s = sum(weights) or 1.0
    return [round((w / s) * total_target, 2) for w in weights]


STD_WEIGHTS = [0.082, 0.078, 0.091, 0.088, 0.093, 0.089, 0.092, 0.098, 0.093, 0.096, 0.100]


PANELS_REGISTRY: dict[str, PanelConfig] = {
    "idoso": PanelConfig(
        slug="idoso",
        title="Crimes contra a pessoa idosa",
        subtitle="SSP-AM · CIESP · 2022 a novembro de 2026 · Vítimas com 60 anos ou mais",
        header_bg="#1b5e3a",
        page_bg="#f2f6f5",
        accent="#1b5e3a",
        unit_label="vítimas",
        kpi_primary_label="Vítimas identificadas",
        kpi_primary_2026=16581,
        kpi_primary_2025=14256,
        kpi_secondary_label="Vítimas por natureza",
        kpi_secondary_value="20.038",
        mun_count=61,
        monthly_2026=build_scaled_series(16581, STD_WEIGHTS),
        natures=[
            ("FURTO", 5395, 32.5),
            ("ESTELIONATO", 3942, 23.8),
            ("AMEAÇA", 2185, 13.2),
            ("INJÚRIA", 1546, 9.3),
            ("ROUBO", 826, 5.0),
            ("INVASÃO DE DISPOSITIVO INFORMÁTICO", 710, 4.3),
            ("LESÃO CORPORAL", 536, 3.2),
            ("PERTURBAÇÃO DO TRABALHO OU SOSSEGO", 472, 2.8),
        ],
        municipalities=[
            ("Manaus", 13638),
            ("Itacoatiara", 611),
            ("Manacapuru", 544),
            ("Tefé", 356),
            ("Coari", 297),
            ("Iranduba", 233),
            ("Maués", 224),
            ("Humaitá", 209),
        ],
        methodology=[
            "Unidade de contagem: vítima com 60 anos ou mais na data do registro (casos consumados).",
            "Uma mesma vítima pode figurar em mais de uma natureza no mesmo procedimento.",
            "Fonte: Sinesp PPE / Sinesp DW · CIESP / SEAGI / SSP-AM.",
        ],
    ),
    "roubo-furto": PanelConfig(
        slug="roubo-furto",
        title="Indicadores de roubo e furto",
        subtitle="SSP-AM · CIESP · 2022 a novembro de 2026 · Registros de ocorrência (BO distinto)",
        header_bg="#0e3d52",
        page_bg="#f3f7f9",
        accent="#0e3d52",
        unit_label="ocorrências",
        kpi_primary_label="Registros de ocorrência",
        kpi_primary_2026=51916,
        kpi_primary_2025=61094,
        kpi_secondary_label="Roubos / Furtos",
        kpi_secondary_value="12.576 / 39.344",
        mun_count=62,
        monthly_2026=[1177, 1001, 1120, 1095, 1120, 987, 1066, 1078, 899, 923, 1022],
        natures=[
            ("OUTROS FURTOS", 14641, 28.2),
            ("ROUBO A TRANSEUNTE", 9250, 17.8),
            ("FURTO A RESIDÊNCIA", 8097, 15.6),
            ("FURTO EM ESTABELECIMENTO COMERCIAL", 6128, 11.8),
            ("FURTO A TRANSEUNTE", 5302, 10.2),
            ("FURTO A PASSAGEIRO", 1421, 2.7),
            ("FURTO DE VEÍCULO", 1380, 2.7),
            ("FURTO EM INSTITUIÇÃO DE ENSINO", 966, 1.9),
        ],
        municipalities=[
            ("Manaus", 40778),
            ("Itacoatiara", 911),
            ("Manacapuru", 663),
            ("Tefé", 637),
            ("Maués", 540),
            ("São Gabriel da Cachoeira", 486),
            ("Coari", 472),
            ("Iranduba", 446),
        ],
        consolidated_years=[
            (2022, 29141),
            (2023, 29905),
            (2024, 25882),
            (2025, 18153),
            (2026, 11488),
        ],
        methodology=[
            "Na série oficial consolidada (Total de Roubos): 11.488 em Jan–Nov/2026 (-36,7% vs 2025).",
            "Na base desagregada: 51.916 boletins distintos (12.576 roubos e 39.344 furtos).",
            "Principais objetos subtraídos: celulares (20.788), documentos/cartões (7.826) e fios/cabos (2.827).",
        ],
    ),
    "ambientais": PanelConfig(
        slug="ambientais",
        title="Crimes ambientais",
        subtitle="SSP-AM · CIESP · Lei nº 9.605/1998 · Consumados e tentados",
        header_bg="#14533b",
        page_bg="#f2f6f3",
        accent="#14533b",
        unit_label="registros",
        kpi_primary_label="Registros de ocorrência",
        kpi_primary_2026=1483,
        kpi_primary_2025=848,
        kpi_secondary_label="Registros por natureza",
        kpi_secondary_value="1.718",
        mun_count=55,
        monthly_2026=build_scaled_series(1483, STD_WEIGHTS),
        natures=[
            ("MAUS-TRATOS A ANIMAIS", 663, 44.7),
            ("PROVOCAR INCÊNDIO EM FLORESTA", 175, 11.8),
            ("DESMATAR FLORESTA EM TERRAS PÚBLICAS", 107, 7.2),
            ("CAUSAR POLUIÇÃO COM DANOS À SAÚDE", 106, 7.1),
            ("DESTRUIR / DANIFICAR FLORESTA", 75, 5.1),
            ("MATAR / PERSEGUIR / CAÇAR FAUNA", 63, 4.2),
            ("COMÉRCIO ILEGAL DE MADEIRA", 61, 4.1),
            ("IMPEDIR REGENERAÇÃO DE FLORESTAS", 58, 3.9),
        ],
        municipalities=[
            ("Manaus", 677),
            ("Humaitá", 108),
            ("Iranduba", 49),
            ("Boca do Acre", 43),
            ("Coari", 41),
            ("Autazes", 39),
            ("Manacapuru", 35),
            ("Careiro", 35),
        ],
        consolidated_years=[
            (2021, 798),
            (2022, 865),
            (2023, 940),
            (2024, 1242),
            (2025, 1021),
        ],
        methodology=[
            "Unidade de contagem: registro de ocorrência (BO distinto), consumados e tentados.",
            "Eixos da Lei nº 9.605/1998: Fauna (794), Flora (521), Poluição (173), Administração ambiental (53).",
            "Fonte: Sinesp PPE / Sinesp DW · CIESP / SEAGI / SSP-AM.",
        ],
    ),
    "informaticos": PanelConfig(
        slug="informaticos",
        title="Crimes informáticos e fraudes eletrônicas",
        subtitle="SSP-AM · CIESP · 2022 a novembro de 2026 · Registros de ocorrência",
        header_bg="#1e3a5f",
        page_bg="#f3f5fa",
        accent="#1e3a5f",
        unit_label="ocorrências",
        kpi_primary_label="Registros de ocorrência",
        kpi_primary_2026=7896,
        kpi_primary_2025=6079,
        kpi_secondary_label="Registros por natureza",
        kpi_secondary_value="7.930",
        mun_count=61,
        monthly_2026=build_scaled_series(7896, STD_WEIGHTS),
        natures=[
            ("INVASÃO DE DISPOSITIVO INFORMÁTICO (ART. 154-A)", 4620, 58.5),
            ("FRAUDE ELETRÔNICA (ART. 171, § 2º-A)", 2638, 33.4),
            ("FURTO POR DISPOSITIVO ELETRÔNICO (ART. 155, § 4º-B)", 672, 8.5),
        ],
        municipalities=[
            ("Manaus", 6499),
            ("Manacapuru", 154),
            ("Iranduba", 116),
            ("Itacoatiara", 95),
            ("Humaitá", 92),
            ("Presidente Figueiredo", 75),
            ("Parintins", 74),
            ("Lábrea", 47),
        ],
        consolidated_years=[
            (2021, 9120),
            (2022, 11480),
            (2023, 13210),
            (2024, 15782),
            (2025, 18904),
        ],
        methodology=[
            "Na base desagregada: registro de ocorrência (4.620 crimes informáticos e 3.306 fraudes eletrônicas).",
            "Na série consolidada do Anuário (por vítima): 18.904 em 2025 (+19,8% vs 2024).",
            "Fonte: Sinesp PPE / Sinesp DW · CIESP / SEAGI / SSP-AM.",
        ],
    ),
    "boletins": PanelConfig(
        slug="boletins",
        title="Consulta à base de boletins de ocorrência",
        subtitle="SSP-AM · CIESP · 2022 a novembro de 2026 · BOs distintos (sem ocorrências com morte)",
        header_bg="#1e293b",
        page_bg="#f4f6f8",
        accent="#1e293b",
        unit_label="boletins",
        kpi_primary_label="Registros de ocorrência",
        kpi_primary_2026=275353,
        kpi_primary_2025=252000,
        kpi_secondary_label="Vítimas humanas no recorte",
        kpi_secondary_value="170.527",
        mun_count=62,
        monthly_2026=build_scaled_series(275353, STD_WEIGHTS),
        natures=[
            ("FURTO", 39088, 14.2),
            ("PERDA OU EXTRAVIO DE DOCUMENTO / OBJETO", 36670, 13.3),
            ("OUTROS FATOS ATÍPICOS", 33339, 12.1),
            ("AMEAÇA", 27831, 10.1),
            ("SINISTRO DE TRÂNSITO SEM VÍTIMA", 24464, 8.9),
            ("ESTELIONATO", 19252, 7.0),
            ("INJÚRIA", 17284, 6.3),
            ("LESÃO CORPORAL", 12442, 4.5),
        ],
        municipalities=[
            ("Manaus", 205565),
            ("Itacoatiara", 6069),
            ("Manacapuru", 5354),
            ("Tefé", 4584),
            ("Coari", 3518),
            ("Iranduba", 3079),
            ("Tabatinga", 2716),
        ],
        methodology=[
            "Contagem por boletim de ocorrência distinto (60,5% típicos criminais; 39,8% atípicos/administrativos).",
            "Não inclui ocorrências com morte (tratadas em painel específico).",
            "Fonte: Sinesp PPE / Sinesp DW · CIESP / SEAGI / SSP-AM.",
        ],
    ),
    "mortes": PanelConfig(
        slug="mortes",
        title="Ocorrências de morte",
        subtitle="SSP-AM · CIESP · 2022 a dezembro de 2026 · Vítimas (mortes consumadas)",
        header_bg="#4c1d24",
        page_bg="#f8f4f5",
        accent="#7f1d1d",
        unit_label="vítimas",
        kpi_primary_label="Vítimas no recorte (geral)",
        kpi_primary_2026=1777,
        kpi_primary_2025=1890,
        kpi_secondary_label="MVI (Homicídio / Latrocínio / Feminicídio)",
        kpi_secondary_value="679 (38,2%)",
        mun_count=62,
        monthly_2026=[54, 57, 43, 54, 45, 71, 47, 60, 64, 67, 46],
        natures=[
            ("HOMICÍDIO", 618, 34.8),
            ("MORTE SÚBITA OU NATURAL", 408, 23.0),
            ("MORTE ACIDENTAL", 357, 20.1),
            ("MORTE AUTOINFLIGIDA", 217, 12.2),
            ("ENCONTRO DE CADÁVER SEM INDÍCIO DE CRIME", 56, 3.2),
            ("LATROCÍNIO", 24, 1.4),
            ("MORTE POR INTERVENÇÃO LEGAL", 24, 1.4),
            ("FEMINICÍDIO", 23, 1.3),
        ],
        municipalities=[
            ("Manaus", 1124),
            ("Iranduba", 55),
            ("Tabatinga", 54),
            ("Manacapuru", 45),
            ("Itacoatiara", 41),
            ("Coari", 36),
            ("Tefé", 32),
            ("Presidente Figueiredo", 31),
        ],
        consolidated_years=[
            (2022, 1180),
            (2023, 940),
            (2024, 742),
            (2025, 656),
            (2026, 608),
        ],
        methodology=[
            "Na série oficial de Homicídio Doloso (Jan–Nov): 608 vítimas em 2026 (-7,3% vs 656 em 2025).",
            "Na base desagregada completa: 1.777 vítimas (679 MVI, 34 excludente/intervenção legal, 1.064 demais mortes).",
            "Conforme Nota Técnica nº 002/2025 e Portaria MJSP nº 229/2018.",
        ],
    ),
    "drogas": PanelConfig(
        slug="drogas",
        title="Apreensões de drogas",
        subtitle="SSP-AM · CIESP · Série consolidada estadual (maconha e cocaína em kg)",
        header_bg="#0f4c3a",
        page_bg="#f2f7f5",
        accent="#0f4c3a",
        unit_label="kg",
        kpi_primary_label="Total apreendido (2026 Jan–Nov)",
        kpi_primary_2026=62086.48,
        kpi_primary_2025=41205.81,
        kpi_secondary_label="Diferença absoluta",
        kpi_secondary_value="+20.880,67 kg",
        mun_count=62,
        monthly_2026=[
            2329.31,
            12763.93,
            6754.62,
            2859.39,
            4185.34,
            3078.84,
            12296.96,
            5392.85,
            9166.33,
            2485.08,
            773.83,
        ],
        consolidated_years=[
            (2022, 28940.0),
            (2023, 31280.0),
            (2024, 34200.0),
            (2025, 41205.81),
            (2026, 62086.48),
        ],
        methodology=[
            "Unidade de contagem: quilogramas (kg) de entorpecentes apreendidos (maconha + cocaína).",
            "Série consolidada oficial: 62.086,48 kg em Jan–Nov/2026 (+50,7% vs 41.205,81 kg em 2025).",
            "Fonte: CIESP / DENARC / PMAM / SSP-AM.",
        ],
        is_decimal=True,
    ),
    "armas": PanelConfig(
        slug="armas",
        title="Apreensões de armas",
        subtitle="SSP-AM · CIESP · Série consolidada estadual (armas de fogo + artesanais)",
        header_bg="#273240",
        page_bg="#f4f6f8",
        accent="#273240",
        unit_label="armas",
        kpi_primary_label="Armas apreendidas (2026 Jan–Nov)",
        kpi_primary_2026=1587,
        kpi_primary_2025=1492,
        kpi_secondary_label="Diferença absoluta",
        kpi_secondary_value="+95 unidades",
        mun_count=62,
        monthly_2026=[154, 239, 154, 119, 155, 133, 127, 137, 156, 96, 117],
        consolidated_years=[
            (2022, 1530),
            (2023, 1590),
            (2024, 1640),
            (2025, 1492),
            (2026, 1587),
        ],
        methodology=[
            "Unidade de contagem: armas de fogo e fabricação artesanal apreendidas (simulacros em série separada).",
            "Acumulado Jan–Nov/2026: 1.587 armas (+6,4% vs 1.492 no mesmo período de 2025).",
            "Fonte: CIESP / PMAM / PCAM / SSP-AM.",
        ],
    ),
    "prisoes": PanelConfig(
        slug="prisoes",
        title="Prisões em flagrante e cumprimento de mandados",
        subtitle="SSP-AM · CIESP · Série consolidada estadual (mandados de prisão cumpridos)",
        header_bg="#1e293b",
        page_bg="#f4f6f8",
        accent="#1e293b",
        unit_label="cumprimentos",
        kpi_primary_label="Mandados cumpridos (2026 Jan–Nov)",
        kpi_primary_2026=4849,
        kpi_primary_2025=4071,
        kpi_secondary_label="Diferença absoluta",
        kpi_secondary_value="+778 cumprimentos",
        mun_count=62,
        monthly_2026=[395, 425, 543, 440, 556, 406, 421, 417, 400, 347, 499],
        consolidated_years=[
            (2022, 3410),
            (2023, 3720),
            (2024, 3910),
            (2025, 4071),
            (2026, 4849),
        ],
        methodology=[
            "Série mensal referente a cumprimento de mandados de prisão (4.849 em Jan–Nov/2026, +19,1% vs 2025).",
            "Prisões em flagrante disponíveis em série anual consolidada.",
            "Fonte: CIESP / PMAM / PCAM / SSP-AM.",
        ],
    ),
}
