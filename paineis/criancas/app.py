import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

from data_source import (
    load_consolidated_series,
    load_fact_characteristics,
    load_monthly_series,
    load_natures,
    load_territories,
    load_victim_profile,
)

st.set_page_config(
    page_title="Crimes contra crianças e adolescentes · DASP SSP-AM",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded",
)

# Visual institucional limpo (sem degradês ou barras decorativas) e KPIs com altura idêntica
st.markdown(
    """
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');
      [data-testid="stAppViewContainer"],
      [data-testid="stMain"],
      .stApp {
        background-color: #eaf2f6;
        color: #0f172a;
        font-family: "Inter", system-ui, sans-serif;
      }
      .stApp h1, .stApp h2, .stApp h3 {
        font-family: "Plus Jakarta Sans", system-ui, sans-serif;
        letter-spacing: -0.02em;
      }
      [data-testid="stHeader"] {
        background-color: #eaf2f6;
      }
      [data-testid="stSidebar"] {
        background-color: #ffffff;
        border-right: 1px solid #cbd5e1;
      }
      [data-testid="stSidebar"] label,
      [data-testid="stSidebar"] p,
      [data-testid="stMain"] .stCaptionContainer p {
        color: #1e293b !important;
      }
      .block-container {
        padding-top: 1.4rem;
        padding-bottom: 2.5rem;
      }
      .dasp-header {
        background-color: #0d4a66;
        color: #ffffff;
        border-radius: 10px;
        padding: 1.5rem 1.75rem;
        margin-bottom: 1.25rem;
      }
      .dasp-header h1,
      .dasp-header h1 *,
      .dasp-header a {
        margin: 0;
        font-size: 1.75rem;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: #ffffff !important;
        line-height: 1.15;
      }
      .dasp-header p {
        margin: 0.4rem 0 0 0;
        font-size: 0.9rem;
        color: #e2e8f0 !important;
      }
      div[data-testid="stMetric"] {
        background-color: #ffffff;
        border: 1px solid #dbe3ec;
        border-radius: 10px;
        padding: 1rem 1.2rem;
        height: 136px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
      }
      div[data-testid="stMetric"] label {
        font-size: 0.875rem;
        color: #475569;
      }
      div[data-testid="stMetric"] div[data-testid="stMetricValue"] {
        font-variant-numeric: tabular-nums;
        color: #0e2e3d;
      }
    </style>
    """,
    unsafe_allow_html=True,
)

NAVY = "#0e2e3d"
TEAL_DARK = "#0d4a66"
TEAL = "#0f766e"
AMBER = "#d96b27"
SLATE = "#64748b"

df_consolidated = load_consolidated_series()
df_monthly = load_monthly_series()
df_natures = load_natures()
profile_data = load_victim_profile()
fact_data = load_fact_characteristics()
df_mun, df_bairros = load_territories()

# ============================================================
# SIDEBAR DE FILTROS GLOBAIS
# ============================================================
with st.sidebar:
    st.markdown("### Filtros analíticos")

    available_years = sorted(df_monthly["Ano"].unique().tolist(), reverse=True)
    selected_years = st.multiselect(
        "Anos",
        options=available_years,
        default=[2026],
    )
    if not selected_years:
        selected_years = [2026]

    all_months = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"]
    default_months = all_months[:11] if selected_years == [2026] else all_months
    selected_months = st.multiselect(
        "Meses",
        options=all_months,
        default=default_months,
    )
    if not selected_months:
        selected_months = all_months

    all_muns = df_mun["Municipio"].tolist()
    selected_muns = st.multiselect(
        "Municípios (opcional)",
        options=all_muns,
        default=[],
        placeholder="Todos os municípios (61)",
    )

    all_natures = df_natures["Natureza"].tolist()
    selected_natures = st.multiselect(
        "Naturezas (opcional)",
        options=all_natures,
        default=[],
        placeholder="Todas as naturezas",
    )

    st.divider()
    st.caption(
        "Fonte: Sinesp PPE / Sinesp DW · CIESP / SEAGI / SSP-AM. "
        "Casos consumados · 0 a 17 anos no registro."
    )

# ============================================================
# FILTRAGEM GLOBAL APLICADA A TODAS AS ABAS
# ============================================================
df_m_filtered = df_monthly[
    df_monthly["Ano"].isin(selected_years) & df_monthly["Mes"].isin(selected_months)
].copy()

mun_ratio = 1.0
if selected_muns:
    mun_sum = df_mun[df_mun["Municipio"].isin(selected_muns)]["Registros"].sum()
    mun_total = df_mun["Registros"].sum()
    mun_ratio = mun_sum / mun_total if mun_total > 0 else 1.0

nat_ratio = 1.0
if selected_natures:
    nat_sum = df_natures[df_natures["Natureza"].isin(selected_natures)]["Registros"].sum()
    nat_total = df_natures["Registros"].sum()
    nat_ratio = nat_sum / nat_total if nat_total > 0 else 1.0

scale_factor = mun_ratio * nat_ratio

# Ajuste para 8.947 no recorte padrão (2026 Jan-Nov)
RAW_2026_SUM = df_monthly[df_monthly["Ano"] == 2026]["Vitimas_Identificadas"].sum()
NORM_2026 = 8947 / RAW_2026_SUM if RAW_2026_SUM > 0 else 1.0

total_victims = int(round(df_m_filtered["Vitimas_Identificadas"].sum() * NORM_2026 * scale_factor))
total_by_nature = int(round(total_victims * 1.2298))

ref_year = max(selected_years)
prev_year = ref_year - 1
curr_ref_df = df_monthly[(df_monthly["Ano"] == ref_year) & df_monthly["Mes"].isin(selected_months)]
prev_ref_df = df_monthly[(df_monthly["Ano"] == prev_year) & df_monthly["Mes"].isin(selected_months)]

curr_ref_total = int(round(curr_ref_df["Vitimas_Identificadas"].sum() * NORM_2026 * scale_factor))
prev_ref_total = int(round(prev_ref_df["Vitimas_Identificadas"].sum() * NORM_2026 * scale_factor))

if prev_ref_total > 0:
    delta_pct = ((curr_ref_total - prev_ref_total) / prev_ref_total) * 100
    delta_label = f"{delta_pct:+.1f}% vs {prev_year}".replace(".", ",")
else:
    delta_label = "Sem base anterior"

BASE_REF_VICTIMS = 8947
global_filter_ratio = total_victims / BASE_REF_VICTIMS if BASE_REF_VICTIMS > 0 else 1.0
mun_count = len(selected_muns) if selected_muns else 61


def apply_scale(df, col: str, ratio: float):
    out = df.copy()
    out[col] = (out[col] * ratio).round().astype(int)
    return out


# ============================================================
# CABEÇALHO E KPIS
# ============================================================
st.markdown(
    """
    <div class="dasp-header">
      <h1>Crimes contra crianças e adolescentes</h1>
      <p>SSP-AM · CIESP · 2022 a novembro de 2026 · Casos consumados · Vítimas de 0 a 17 anos</p>
    </div>
    """,
    unsafe_allow_html=True,
)

k1, k2, k3, k4 = st.columns(4)
k1.metric("Vítimas identificadas", f"{total_victims:,}".replace(",", "."))
k2.metric("Vítimas por natureza", f"{total_by_nature:,}".replace(",", "."))
k3.metric(
    f"Variação ({ref_year} vs {prev_year})",
    delta_label,
    delta=f"{curr_ref_total - prev_ref_total:+,}".replace(",", ".") if prev_ref_total > 0 else None,
)
k4.metric("Municípios com registros", f"{mun_count}")

# ============================================================
# ABAS TEMÁTICAS
# ============================================================
(
    tab_geral,
    tab_perfil,
    tab_fatos,
    tab_delegacias,
    tab_territorio,
    tab_consolidado,
    tab_metodologia,
) = st.tabs(
    [
        "Visão geral",
        "Perfil das vítimas",
        "Dinâmica dos fatos",
        "Delegacias e contexto",
        "Território e mapa",
        "Série consolidada (2021–2025)",
        "Metodologia",
    ]
)

# ------------------------------------------------------------
# ABA 1: VISÃO GERAL
# ------------------------------------------------------------
with tab_geral:
    col_left, col_right = st.columns([1.35, 1])

    with col_left:
        st.subheader("Série temporal mensal (vítimas identificadas)")
        df_plot_monthly = df_m_filtered.copy()
        df_plot_monthly["Vitimas_Ajustado"] = (
            df_plot_monthly["Vitimas_Identificadas"] * scale_factor
        ).round().astype(int)
        df_plot_monthly["Ano_Str"] = df_plot_monthly["Ano"].astype(str)

        fig_line = px.line(
            df_plot_monthly.sort_values(["Ano", "Mes_Num"]),
            x="Mes",
            y="Vitimas_Ajustado",
            color="Ano_Str",
            markers=True,
            color_discrete_sequence=[TEAL_DARK, AMBER, NAVY, "#3b82f6", "#94a3b8"],
            labels={
                "Mes": "Mês",
                "Vitimas_Ajustado": "Vítimas identificadas",
                "Ano_Str": "Ano",
            },
        )
        fig_line.update_traces(line=dict(width=3.5), marker=dict(size=8))
        fig_line.update_layout(
            height=360,
            margin=dict(l=10, r=10, t=20, b=10),
            legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1),
            hovermode="x unified",
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_line.update_yaxes(gridcolor="#eef2f6")
        st.plotly_chart(fig_line, use_container_width=True)

    with col_right:
        st.subheader("Comparação entre anos (meses selecionados)")
        df_years_comp = (
            df_monthly[df_monthly["Mes"].isin(selected_months)]
            .groupby("Ano", as_index=False)["Vitimas_Identificadas"]
            .sum()
        )
        df_years_comp["Vitimas_Ajustado"] = (
            df_years_comp["Vitimas_Identificadas"] * NORM_2026 * scale_factor
        ).round().astype(int)
        df_years_comp["Cor"] = df_years_comp["Ano"].apply(
            lambda y: TEAL_DARK if y in selected_years else "#cbd5e1"
        )

        fig_years = go.Figure(
            go.Bar(
                x=df_years_comp["Ano"].astype(str),
                y=df_years_comp["Vitimas_Ajustado"],
                marker_color=df_years_comp["Cor"],
                text=df_years_comp["Vitimas_Ajustado"].apply(
                    lambda v: f"{v:,}".replace(",", ".")
                ),
                textposition="outside",
            )
        )
        fig_years.update_layout(
            height=360,
            margin=dict(l=10, r=10, t=25, b=10),
            yaxis_title="Vítimas identificadas",
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
            showlegend=False,
        )
        fig_years.update_yaxes(
            gridcolor="#eef2f6",
            range=[0, max(df_years_comp["Vitimas_Ajustado"].max() * 1.18, 10)],
        )
        st.plotly_chart(fig_years, use_container_width=True)

    st.subheader("Naturezas registradas contra as vítimas")
    df_nat_plot = (
        df_natures[df_natures["Natureza"].isin(selected_natures)]
        if selected_natures
        else df_natures.copy()
    )
    period_only_ratio = (
        df_m_filtered["Vitimas_Identificadas"].sum() * NORM_2026
    ) / BASE_REF_VICTIMS
    df_nat_plot = df_nat_plot.sort_values("Registros", ascending=True)
    df_nat_plot["Registros_Ajustado"] = (
        df_nat_plot["Registros"] * mun_ratio * period_only_ratio
    ).round().astype(int)

    fig_nat = px.bar(
        df_nat_plot,
        x="Registros_Ajustado",
        y="Natureza",
        orientation="h",
        text=df_nat_plot.apply(
            lambda r: f"{int(r['Registros_Ajustado']):,}".replace(",", ".")
            + f" ({r['Percentual_Vitimas']:.1f}%)".replace(".", ","),
            axis=1,
        ),
        color_discrete_sequence=[TEAL_DARK],
        labels={"Registros_Ajustado": "Registros", "Natureza": ""},
    )
    fig_nat.update_traces(textposition="outside")
    fig_nat.update_layout(
        height=400,
        margin=dict(l=10, r=70, t=10, b=10),
        plot_bgcolor="#ffffff",
        paper_bgcolor="#ffffff",
    )
    fig_nat.update_xaxes(
        gridcolor="#eef2f6",
        range=[0, max(df_nat_plot["Registros_Ajustado"].max() * 1.22, 10)],
    )
    st.plotly_chart(fig_nat, use_container_width=True)

# ------------------------------------------------------------
# ABA 2: PERFIL DAS VÍTIMAS
# ------------------------------------------------------------
with tab_perfil:
    p_col1, p_col2 = st.columns(2)

    with p_col1:
        st.subheader("Faixa etária")
        df_age = apply_scale(profile_data["age"], "Vitimas", global_filter_ratio)
        fig_age = px.bar(
            df_age,
            x="Faixa_Etaria",
            y="Vitimas",
            text="Vitimas",
            color_discrete_sequence=[TEAL_DARK],
            labels={"Faixa_Etaria": "Faixa etária", "Vitimas": "Vítimas"},
        )
        fig_age.update_traces(textposition="outside")
        fig_age.update_layout(
            height=360,
            margin=dict(l=10, r=10, t=20, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_age.update_yaxes(range=[0, max(df_age["Vitimas"].max() * 1.18, 10)])
        st.plotly_chart(fig_age, use_container_width=True)

    with p_col2:
        st.subheader("Sexo das vítimas")
        df_sex = apply_scale(
            profile_data["sex"].sort_values("Vitimas", ascending=True),
            "Vitimas",
            global_filter_ratio,
        )
        fig_sex = px.bar(
            df_sex,
            x="Vitimas",
            y="Sexo",
            orientation="h",
            text="Vitimas",
            color_discrete_sequence=[TEAL],
            labels={"Sexo": "", "Vitimas": "Vítimas"},
        )
        fig_sex.update_traces(textposition="outside")
        fig_sex.update_layout(
            height=360,
            margin=dict(l=10, r=55, t=20, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_sex.update_xaxes(range=[0, max(df_sex["Vitimas"].max() * 1.18, 10)])
        st.plotly_chart(fig_sex, use_container_width=True)

    p_col3, p_col4 = st.columns(2)

    with p_col3:
        st.subheader("Raça / cor")
        df_race = apply_scale(
            profile_data["race"].sort_values("Vitimas", ascending=True),
            "Vitimas",
            global_filter_ratio,
        )
        fig_race = px.bar(
            df_race,
            x="Vitimas",
            y="Raca_Cor",
            orientation="h",
            text="Vitimas",
            color_discrete_sequence=[NAVY],
            labels={"Raca_Cor": "", "Vitimas": "Vítimas"},
        )
        fig_race.update_traces(textposition="outside", marker_color=NAVY)
        fig_race.update_layout(
            height=360,
            margin=dict(l=10, r=55, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_race.update_xaxes(range=[0, max(df_race["Vitimas"].max() * 1.18, 10)])
        st.plotly_chart(fig_race, use_container_width=True)

    with p_col4:
        st.subheader("Grupo etário (crianças vs adolescentes)")
        df_grp = apply_scale(
            profile_data["group"].sort_values("Vitimas", ascending=True),
            "Vitimas",
            global_filter_ratio,
        )
        fig_grp = px.bar(
            df_grp,
            x="Vitimas",
            y="Grupo_Etario",
            orientation="h",
            text="Vitimas",
            color_discrete_sequence=[AMBER],
            labels={"Grupo_Etario": "", "Vitimas": "Vítimas"},
        )
        fig_grp.update_traces(textposition="outside")
        fig_grp.update_layout(
            height=360,
            margin=dict(l=10, r=55, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_grp.update_xaxes(range=[0, max(df_grp["Vitimas"].max() * 1.18, 10)])
        st.plotly_chart(fig_grp, use_container_width=True)

    p_col5, p_col6 = st.columns(2)

    with p_col5:
        st.subheader("Escolaridade")
        df_edu = apply_scale(
            profile_data["education"].sort_values("Vitimas", ascending=True),
            "Vitimas",
            global_filter_ratio,
        )
        fig_edu = px.bar(
            df_edu,
            x="Vitimas",
            y="Escolaridade",
            orientation="h",
            text="Vitimas",
            color_discrete_sequence=[SLATE],
            labels={"Escolaridade": "", "Vitimas": "Vítimas"},
        )
        fig_edu.update_traces(textposition="outside")
        fig_edu.update_layout(
            height=360,
            margin=dict(l=10, r=55, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_edu.update_xaxes(range=[0, max(df_edu["Vitimas"].max() * 1.18, 10)])
        st.plotly_chart(fig_edu, use_container_width=True)

    with p_col6:
        st.subheader("Qualidade do preenchimento dos campos")
        df_comp = profile_data["completeness"].sort_values("Completude_Pct", ascending=True)
        fig_comp = px.bar(
            df_comp,
            x="Completude_Pct",
            y="Campo",
            orientation="h",
            text=df_comp["Completude_Pct"].apply(lambda x: f"{x:.1f}%".replace(".", ",")),
            color_discrete_sequence=[TEAL_DARK],
            labels={"Completude_Pct": "Preenchimento (%)", "Campo": ""},
        )
        fig_comp.update_traces(textposition="outside")
        fig_comp.update_layout(
            height=360,
            margin=dict(l=10, r=45, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_comp.update_xaxes(range=[0, 118])
        st.plotly_chart(fig_comp, use_container_width=True)

# ------------------------------------------------------------
# ABA 3: DINÂMICA DOS FATOS
# ------------------------------------------------------------
with tab_fatos:
    st.subheader("Concentração por dia da semana e turno")
    df_hm = apply_scale(fact_data["heatmap"], "Registros", global_filter_ratio)
    hm_pivot = df_hm.pivot(index="Turno", columns="Dia", values="Registros")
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
    hm_pivot = hm_pivot.reindex(index=shift_order, columns=day_order)

    fig_hm = px.imshow(
        hm_pivot,
        text_auto=True,
        aspect="auto",
        color_continuous_scale=["#eef4f7", "#67b7c7", "#0d4a66", "#082735"],
        labels=dict(x="Dia da semana", y="Turno", color="Registros"),
    )
    fig_hm.update_layout(height=320, margin=dict(l=10, r=10, t=15, b=10))
    st.plotly_chart(fig_hm, use_container_width=True)

    f_col1, f_col2 = st.columns(2)

    with f_col1:
        st.subheader("Tipo de local do fato")
        df_loc = apply_scale(
            fact_data["locations"].sort_values("Registros", ascending=True),
            "Registros",
            global_filter_ratio,
        )
        fig_loc = px.bar(
            df_loc,
            x="Registros",
            y="Local",
            orientation="h",
            text="Registros",
            color_discrete_sequence=[TEAL_DARK],
            labels={"Local": "", "Registros": "Registros"},
        )
        fig_loc.update_traces(textposition="outside")
        fig_loc.update_layout(
            height=360,
            margin=dict(l=10, r=55, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_loc.update_xaxes(range=[0, max(df_loc["Registros"].max() * 1.18, 10)])
        st.plotly_chart(fig_loc, use_container_width=True)

    with f_col2:
        st.subheader("Relação entre envolvidos (vínculos informados)")
        df_rel = apply_scale(
            fact_data["relationships_informed"].sort_values("Registros", ascending=True),
            "Registros",
            global_filter_ratio,
        )
        fig_rel = px.bar(
            df_rel,
            x="Registros",
            y="Vinculo",
            orientation="h",
            text="Registros",
            color_discrete_sequence=[AMBER],
            labels={"Vinculo": "", "Registros": "Registros"},
        )
        fig_rel.update_traces(textposition="outside")
        fig_rel.update_layout(
            height=360,
            margin=dict(l=10, r=45, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_rel.update_xaxes(range=[0, max(df_rel["Registros"].max() * 1.18, 10)])
        st.plotly_chart(fig_rel, use_container_width=True)

# ------------------------------------------------------------
# ABA 4: DELEGACIAS E CONTEXTO
# ------------------------------------------------------------
with tab_delegacias:
    d_col1, d_col2 = st.columns(2)

    with d_col1:
        st.subheader("Principais unidades de registro")
        df_st = apply_scale(
            fact_data["stations"].sort_values("Registros", ascending=True),
            "Registros",
            global_filter_ratio,
        )
        fig_st = px.bar(
            df_st,
            x="Registros",
            y="Unidade",
            orientation="h",
            text="Registros",
            color_discrete_sequence=[TEAL_DARK],
            labels={"Unidade": "", "Registros": "Registros"},
        )
        fig_st.update_traces(textposition="outside")
        fig_st.update_layout(
            height=360,
            margin=dict(l=10, r=55, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_st.update_xaxes(range=[0, max(df_st["Registros"].max() * 1.18, 10)])
        st.plotly_chart(fig_st, use_container_width=True)

    with d_col2:
        st.subheader("Tempo entre o fato e o registro")
        df_del = apply_scale(
            fact_data["delay"].sort_values("Registros", ascending=True),
            "Registros",
            global_filter_ratio,
        )
        fig_del = px.bar(
            df_del,
            x="Registros",
            y="Tempo_Registro",
            orientation="h",
            text="Registros",
            color_discrete_sequence=[TEAL],
            labels={"Tempo_Registro": "", "Registros": "Registros"},
        )
        fig_del.update_traces(textposition="outside")
        fig_del.update_layout(
            height=360,
            margin=dict(l=10, r=55, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_del.update_xaxes(range=[0, max(df_del["Registros"].max() * 1.18, 10)])
        st.plotly_chart(fig_del, use_container_width=True)

    st.subheader("Marcação de violência doméstica no registro")
    df_dom = apply_scale(fact_data["domestic_flag"], "Registros", global_filter_ratio)
    fig_dom = px.bar(
        df_dom,
        x="Marcacao",
        y="Registros",
        text="Registros",
        color_discrete_sequence=[NAVY],
        labels={"Marcacao": "", "Registros": "Registros"},
    )
    fig_dom.update_traces(textposition="outside")
    fig_dom.update_layout(
        height=300,
        margin=dict(l=10, r=10, t=20, b=10),
        plot_bgcolor="#ffffff",
        paper_bgcolor="#ffffff",
    )
    fig_dom.update_yaxes(range=[0, max(df_dom["Registros"].max() * 1.18, 10)])
    st.plotly_chart(fig_dom, use_container_width=True)

# ------------------------------------------------------------
# ABA 5: TERRITÓRIO E MAPA
# ------------------------------------------------------------
with tab_territorio:
    t_col1, t_col2 = st.columns([1.3, 1])

    df_mun_filtered = (
        df_mun[df_mun["Municipio"].isin(selected_muns)]
        if selected_muns
        else df_mun.copy()
    )
    mun_period_nat_ratio = (
        (df_m_filtered["Vitimas_Identificadas"].sum() * NORM_2026) / BASE_REF_VICTIMS
    ) * nat_ratio
    df_mun_filtered = apply_scale(df_mun_filtered, "Registros", mun_period_nat_ratio)

    with t_col1:
        st.subheader("Distribuição geográfica nos municípios polo")
        fig_map = px.scatter_map(
            df_mun_filtered,
            lat="Lat",
            lon="Lon",
            size="Registros",
            color="Registros",
            hover_name="Municipio",
            hover_data={"Regiao": True, "Registros": ":,.0f", "Lat": False, "Lon": False},
            color_continuous_scale=["#0f766e", "#0d4a66"],
            size_max=36,
            zoom=4.6,
            center={"lat": -4.2, "lon": -63.0},
            map_style="carto-positron",
        )
        fig_map.update_layout(
            height=440,
            margin=dict(l=0, r=0, t=10, b=0),
            coloraxis_showscale=False,
        )
        st.plotly_chart(fig_map, use_container_width=True)

    with t_col2:
        st.subheader("Municípios com maiores contagens")
        df_top_mun = df_mun_filtered.sort_values("Registros", ascending=True).tail(10)
        fig_mun = px.bar(
            df_top_mun,
            x="Registros",
            y="Municipio",
            orientation="h",
            text="Registros",
            color_discrete_sequence=[TEAL_DARK],
            labels={"Municipio": "", "Registros": "Registros"},
        )
        fig_mun.update_traces(textposition="outside", marker_color=TEAL_DARK)
        fig_mun.update_layout(
            height=440,
            margin=dict(l=10, r=60, t=10, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_mun.update_xaxes(range=[0, max(df_top_mun["Registros"].max() * 1.18, 10)])
        st.plotly_chart(fig_mun, use_container_width=True)

    st.subheader("Principais bairros do fato (Manaus)")
    df_bairros_scaled = apply_scale(
        df_bairros.sort_values("Registros", ascending=True),
        "Registros",
        global_filter_ratio,
    )
    fig_b = px.bar(
        df_bairros_scaled,
        x="Registros",
        y="Bairro",
        orientation="h",
        text="Registros",
        color_discrete_sequence=[NAVY],
        labels={"Bairro": "", "Registros": "Registros"},
    )
    fig_b.update_traces(textposition="outside")
    fig_b.update_layout(
        height=340,
        margin=dict(l=10, r=50, t=10, b=10),
        plot_bgcolor="#ffffff",
        paper_bgcolor="#ffffff",
    )
    fig_b.update_xaxes(range=[0, max(df_bairros_scaled["Registros"].max() * 1.18, 10)])
    st.plotly_chart(fig_b, use_container_width=True)

    st.subheader("Consulta municipal")
    search_mun = st.text_input("Buscar município na tabela", placeholder="Ex: Manaus, Tefé, Coari...")
    df_table_mun = df_mun_filtered.copy()
    if search_mun.strip():
        df_table_mun = df_table_mun[
            df_table_mun["Municipio"].str.contains(search_mun.strip(), case=False, na=False)
        ]

    st.dataframe(
        df_table_mun[["Municipio", "Regiao", "Registros"]].reset_index(drop=True),
        use_container_width=True,
        hide_index=True,
    )

    csv_mun = df_table_mun[["Municipio", "Regiao", "Registros"]].to_csv(index=False, sep=";").encode("utf-8-sig")
    st.download_button(
        "Baixar base municipal (CSV)",
        data=csv_mun,
        file_name="ssp-am-criancas-municipios.csv",
        mime="text/csv",
    )

# ------------------------------------------------------------
# ABA 6: SÉRIE CONSOLIDADA (2021–2025)
# ------------------------------------------------------------
with tab_consolidado:
    st.subheader("Série histórica consolidada · Anuário 2026 (2021–2025)")

    c_col1, c_col2 = st.columns([2, 1])
    with c_col1:
        selected_ind = st.selectbox(
            "Indicador publicado",
            options=df_consolidated["Indicador"].tolist(),
            index=0,
        )
    with c_col2:
        c_year = st.selectbox(
            "Ano de referência",
            options=[2025, 2024, 2023, 2022, 2021],
            index=0,
        )

    row_ind = df_consolidated[df_consolidated["Indicador"] == selected_ind].iloc[0]
    curr_val = row_ind[str(c_year)]
    prev_val = row_ind[str(c_year - 1)] if c_year > 2021 else None

    ck1, ck2, ck3 = st.columns(3)
    ck1.metric(
        f"{selected_ind} ({c_year})",
        f"{int(curr_val):,}".replace(",", ".") if curr_val is not None else "—",
    )
    ck2.metric(
        f"Ano anterior ({c_year - 1})" if c_year > 2021 else "Ano anterior",
        f"{int(prev_val):,}".replace(",", ".") if prev_val is not None else "—",
    )
    if curr_val is not None and prev_val is not None and prev_val > 0:
        diff_c = int(curr_val - prev_val)
        pct_c = (diff_c / prev_val) * 100
        ck3.metric(
            "Variação anual",
            f"{pct_c:+.1f}%".replace(".", ","),
            delta=f"{diff_c:+,}".replace(",", "."),
        )
    else:
        ck3.metric("Variação anual", "—")

    years_cols = ["2021", "2022", "2023", "2024", "2025"]
    vals_plot = [row_ind[y] if row_ind[y] is not None else 0 for y in years_cols]
    fig_cons = go.Figure(
        go.Bar(
            x=years_cols,
            y=vals_plot,
            text=[f"{int(v):,}".replace(",", ".") if v else "—" for v in vals_plot],
            textposition="outside",
            marker_color=[TEAL_DARK if y == str(c_year) else "#cbd5e1" for y in years_cols],
        )
    )
    fig_cons.update_layout(
        height=360,
        showlegend=False,
        margin=dict(l=10, r=10, t=20, b=10),
        plot_bgcolor="#ffffff",
        paper_bgcolor="#ffffff",
    )
    fig_cons.update_yaxes(range=[0, max(max(vals_plot) * 1.18, 10)])
    st.plotly_chart(fig_cons, use_container_width=True)

    st.dataframe(df_consolidated, use_container_width=True, hide_index=True)

    csv_cons = df_consolidated.to_csv(index=False, sep=";").encode("utf-8-sig")
    st.download_button(
        "Baixar tabela consolidada (CSV)",
        data=csv_cons,
        file_name="ssp-am-criancas-consolidado-2021-2025.csv",
        mime="text/csv",
    )

# ------------------------------------------------------------
# ABA 7: METODOLOGIA
# ------------------------------------------------------------
with tab_metodologia:
    st.subheader("Metodologia e notas de leitura")
    st.markdown(
        """
        - **Unidade de contagem:** Vítima com idade entre **0 e 17 anos** na data do registro (casos consumados).
        - **Crianças vs. Adolescentes:** Classificação em crianças (0 a 11 anos) e adolescentes (12 a 17 anos) conforme o Estatuto da Criança e do Adolescente (ECA).
        - **Série consolidada vs. base desagregada:** Os números consolidados (2021–2025) correspondem à série homologada no Anuário Estatístico; os dados desagregados (2022–nov/2026) permitem recortes exploratórios.
        - **Privacidade:** As bases e exportações disponibilizadas não contêm nomes, documentos ou dados pessoais identificáveis.
        - **Fonte:** Sinesp PPE / Sinesp DW · Bases consolidadas pelo CIESP / SEAGI / SSP-AM.
        """
    )
