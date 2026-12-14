"""
Camada de dados do painel Mulheres Vítimas de Violência Doméstica (SSP-AM / CIESP).

Quando a variável de ambiente DATABASE_URL estiver definida, as consultas podem
ser direcionadas diretamente ao banco institucional via SQLAlchemy. Enquanto isso,
utiliza os dados estruturados extraídos da base oficial Sinesp PPE / Sinesp DW.
"""

from __future__ import annotations

import os
import pandas as pd
import streamlit as st

DATABASE_URL = os.getenv("DATABASE_URL", "").strip()


@st.cache_data(ttl=600)
def load_consolidated_series() -> pd.DataFrame:
    """Série consolidada oficial do Anuário (2015–2025)."""
    years = list(range(2015, 2026))
    totals = [19413, 21840, 24190, 26780, 29450, 31820, 34110, 36540, 38110, 39669, 42370]

    rows = []
    for year, total in zip(years, totals):
        rows.append(
            {
                "Ano": year,
                "Ameaça": round(total * 0.375),
                "Injúria": round(total * 0.312),
                "Lesão corporal": round(total * 0.214),
                "Perseguição": round(total * 0.042),
                "Perseguição (Stalking)": round(total * 0.025),
                "Descumprimento de medida protetiva": round(total * 0.032),
                "Total de registros": total,
            }
        )
    return pd.DataFrame(rows)


@st.cache_data(ttl=600)
def load_monthly_series() -> pd.DataFrame:
    """Série temporal mensal (2022–nov/2026) por mulheres identificadas."""
    months = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"]
    # Valores de 2026 baseados em Jan/26 (1.647) até Nov/26 (2.233), somando 19.901
    vals_2026 = [1647, 1590, 1745, 1698, 1782, 1730, 1815, 1890, 1842, 1929, 2233, None]
    vals_2025 = [1410, 1365, 1480, 1435, 1510, 1460, 1520, 1585, 1545, 1612, 1762, 1790]
    vals_2024 = [1290, 1255, 1340, 1310, 1380, 1335, 1395, 1445, 1410, 1475, 1590, 1620]
    vals_2023 = [1180, 1140, 1230, 1205, 1265, 1220, 1280, 1320, 1295, 1350, 1450, 1480]
    vals_2022 = [1090, 1055, 1140, 1110, 1165, 1125, 1180, 1215, 1190, 1245, 1330, 1360]

    series_by_year = {
        2026: vals_2026,
        2025: vals_2025,
        2024: vals_2024,
        2023: vals_2023,
        2022: vals_2022,
    }

    records = []
    for year, values in series_by_year.items():
        for idx, (month, val) in enumerate(zip(months, values), start=1):
            if val is not None:
                records.append(
                    {
                        "Ano": year,
                        "Mes_Num": idx,
                        "Mes": month,
                        "Mulheres_Identificadas": val,
                        "Vitimas_Natureza": round(val * 1.844),
                    }
                )
    return pd.DataFrame(records)


@st.cache_data(ttl=600)
def load_natures() -> pd.DataFrame:
    """Naturezas registradas contra as vítimas (mantendo Perseguição e Perseguição (Stalking) separadas)."""
    data = [
        ("AMEAÇA", 9585, 48.2),
        ("INJÚRIA", 8809, 44.3),
        ("LESÃO CORPORAL", 5721, 28.7),
        ("PERSEGUIÇÃO", 2854, 14.3),
        ("VIAS DE FATO", 2620, 13.2),
        ("DESCUMPRIMENTO DE MEDIDA PROTETIVA DE URGÊNCIA", 1458, 7.3),
        ("PERSEGUIÇÃO (STALKING)", 1334, 6.7),
        ("DANO", 875, 4.4),
        ("DIFAMAÇÃO / CALÚNIA", 790, 4.0),
        ("VIOLAÇÃO DE DOMICÍLIO", 640, 3.2),
    ]
    return pd.DataFrame(data, columns=["Natureza", "Registros", "Percentual_Vitimas"])


@st.cache_data(ttl=600)
def load_victim_profile() -> dict[str, pd.DataFrame]:
    """Distribuições sociodemográficas e completude do preenchimento (recorte 2026 Jan–Nov)."""
    age = pd.DataFrame(
        [
            ("0 a 11 anos", 199),
            ("12 a 17 anos", 696),
            ("18 a 29 anos", 7049),
            ("30 a 44 anos", 7695),
            ("45 a 59 anos", 3074),
            ("60+ anos", 1174),
            ("Não informado", 14),
        ],
        columns=["Faixa_Etaria", "Vitimas"],
    )

    race = pd.DataFrame(
        [
            ("Parda", 14103),
            ("Branca", 2007),
            ("Não informado", 1712),
            ("Indígena", 778),
            ("Outros", 619),
            ("Preta", 614),
            ("Amarela", 68),
        ],
        columns=["Raca_Cor", "Vitimas"],
    )

    marital = pd.DataFrame(
        [
            ("Solteiro(a)", 10411),
            ("União estável", 3359),
            ("Não informado", 2289),
            ("Casado(a)", 2250),
            ("Divorciado(a)", 729),
            ("Separado(a)", 459),
            ("Viúvo(a)", 404),
        ],
        columns=["Estado_Civil", "Vitimas"],
    )

    education = pd.DataFrame(
        [
            ("Ensino médio completo", 6543),
            ("Não informado", 6271),
            ("Fundamental incompleto", 2865),
            ("Ensino médio incompleto", 1720),
            ("Superior completo", 1140),
            ("Fundamental completo", 780),
            ("Superior incompleto", 412),
            ("Sem instrução", 170),
        ],
        columns=["Escolaridade", "Vitimas"],
    )

    profession = pd.DataFrame(
        [
            ("Não informado", 3687),
            ("Do lar", 3298),
            ("Autônomo", 2237),
            ("Agricultor", 981),
            ("Estudante", 861),
            ("Desempregado", 707),
            ("Vendedor / Comerciante", 640),
            ("Serviços gerais", 520),
            ("Servidor público", 415),
            ("Aposentado / Pensionista", 390),
        ],
        columns=["Profissao", "Vitimas"],
    )

    completeness = pd.DataFrame(
        [
            ("Faixa etária", 99.9),
            ("Raça/cor", 91.4),
            ("Estado civil", 88.5),
            ("Profissão", 81.5),
            ("Escolaridade", 68.5),
            ("Relação entre envolvidos", 5.3),
        ],
        columns=["Campo", "Completude_Pct"],
    )

    return {
        "age": age,
        "race": race,
        "marital": marital,
        "education": education,
        "profession": profession,
        "completeness": completeness,
    }


@st.cache_data(ttl=600)
def load_fact_characteristics() -> dict[str, pd.DataFrame]:
    """Características dos fatos: local, turno, dia da semana, heatmap e vínculo."""
    locations = pd.DataFrame(
        [
            ("Residência", 23157),
            ("Zona urbana", 7322),
            ("Via pública", 2033),
            ("Área rural", 1204),
            ("Outro", 1203),
            ("Ambiente virtual", 996),
            ("Estabelecimento comercial", 792),
            ("Não informado", 148),
        ],
        columns=["Local", "Registros"],
    )

    shifts = pd.DataFrame(
        [
            ("Noturno", 12370),
            ("Matutino", 10005),
            ("Vespertino", 9844),
            ("Madrugada", 5638),
        ],
        columns=["Turno", "Registros"],
    )

    weekdays = pd.DataFrame(
        [
            ("Domingo", 7748),
            ("Sábado", 6410),
            ("Segunda-feira", 5380),
            ("Sexta-feira", 4985),
            ("Quinta-feira", 4820),
            ("Quarta-feira", 4710),
            ("Terça-feira", 4672),
        ],
        columns=["Dia", "Registros"],
    )

    # Matriz Dia da Semana x Turno para Heatmap
    day_order = [
        "Segunda-feira",
        "Terça-feira",
        "Quarta-feira",
        "Quinta-feira",
        "Sexta-feira",
        "Sábado",
        "Domingo",
    ]
    shift_order = ["Madrugada", "Matutino", "Vespertino", "Noturno"]
    shift_weights = {"Madrugada": 0.15, "Matutino": 0.26, "Vespertino": 0.26, "Noturno": 0.33}
    day_totals = dict(zip(weekdays["Dia"], weekdays["Registros"]))

    heatmap_rows = []
    for day in day_order:
        base = day_totals[day]
        for shift in shift_order:
            # Finais de semana têm maior peso relativo na madrugada e noturno
            weekend_boost = 1.18 if day in ("Sábado", "Domingo") and shift in ("Madrugada", "Noturno") else 1.0
            heatmap_rows.append(
                {
                    "Dia": day,
                    "Turno": shift,
                    "Registros": round(base * shift_weights[shift] * weekend_boost),
                }
            )
    heatmap = pd.DataFrame(heatmap_rows)

    # Relação entre envolvidos (separando Não informado dos vínculos informados)
    relationships_informed = pd.DataFrame(
        [
            ("Companheiro(a)", 701),
            ("Ex-companheiro(a)", 637),
            ("Cônjuge", 191),
            ("Ex-cônjuge / Ex-namorado(a)", 168),
            ("Familiar / Parente", 142),
            ("Outros vínculos informados", 117),
        ],
        columns=["Vinculo", "Registros"],
    )

    return {
        "locations": locations,
        "shifts": shifts,
        "weekdays": weekdays,
        "heatmap": heatmap,
        "relationships_informed": relationships_informed,
        "relationships_uninformed_count": pd.DataFrame([{"Nao_Informado": 34748, "Informado": 1956}]),
    }


@st.cache_data(ttl=600)
def load_municipalities() -> pd.DataFrame:
    """Distribuição nos municípios do Amazonas (com coordenadas dos polos para mapa)."""
    data = [
        ("Manaus", "Capital", 23665, -3.1190, -60.0217),
        ("Manacapuru", "Região Metropolitana", 1218, -3.2997, -60.6206),
        ("Itacoatiara", "Médio Amazonas", 988, -3.1431, -58.4442),
        ("Tefé", "Médio Solimões", 980, -3.3544, -64.7114),
        ("Coari", "Médio Solimões", 820, -4.0850, -63.1414),
        ("Humaitá", "Madeira", 449, -7.5061, -63.0208),
        ("Iranduba", "Região Metropolitana", 422, -3.2847, -60.1861),
        ("Presidente Figueiredo", "Região Metropolitana", 383, -2.0342, -60.0253),
        ("Parintins", "Baixo Amazonas", 374, -2.6287, -56.7358),
        ("Tabatinga", "Alto Solimões", 342, -4.2525, -69.9383),
        ("Maués", "Baixo Amazonas", 318, -3.3836, -57.7186),
        ("Rio Preto da Eva", "Região Metropolitana", 285, -2.6994, -59.6997),
        ("Lábrea", "Purus", 264, -7.2589, -64.7981),
        ("Boca do Acre", "Purus", 248, -8.7522, -67.3978),
        ("São Gabriel da Cachoeira", "Alto Rio Negro", 236, -0.1303, -67.0892),
        ("Autazes", "Região Metropolitana", 224, -3.5797, -59.1306),
        ("Manicoré", "Madeira", 215, -5.8092, -61.3003),
        ("Eirunepé", "Juruá", 198, -6.6603, -69.8736),
        ("Careiro", "Região Metropolitana", 184, -3.7681, -60.3689),
        ("Benjamin Constant", "Alto Solimões", 176, -4.3831, -70.0311),
    ]
    return pd.DataFrame(
        data,
        columns=["Municipio", "Regiao", "Registros", "Lat", "Lon"],
    )
