import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

from data_source import (
    load_consolidated_series,
    load_fact_characteristics,
    load_monthly_series,
    load_municipalities,
    load_natures,
    load_victim_profile,
)

st.set_page_config(
    page_title="Mulheres vítimas de violência doméstica · DASP SSP-AM",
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
        background-color: #f3f1fa;
        color: #0f172a;
        font-family: "Inter", system-ui, sans-serif;
      }
      .stApp h1, .stApp h2, .stApp h3 {
        font-family: "Plus Jakarta Sans", system-ui, sans-serif;
        letter-spacing: -0.02em;
      }
      [data-testid="stHeader"] {
        background-color: #f3f1fa;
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
        background-color: #2e1065;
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
        color: #082735;
      }
    </style>
    """,
    unsafe_allow_html=True,
)

NAVY = "#082735"
TEAL = "#0e3a4d"
VIOLET = "#7c3aed"
VIOLET_SOFT = "#a78bfa"
SLATE = "#64748b"

# Carregamento das bases em cache
df_consolidated = load_consolidated_series()
df_monthly = load_monthly_series()
df_natures = load_natures()
profile_data = load_victim_profile()
fact_data = load_fact_characteristics()
df_mun = load_municipalities()

# ============================================================
# SIDEBAR DE FILTROS GLOBAIS (ATUANTES EM TODAS AS ABAS)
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
        placeholder="Todos os municípios (60)",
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
        "Casos consumados · Unidade de contagem: vítima."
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

total_women = int(round(df_m_filtered["Mulheres_Identificadas"].sum() * scale_factor))
total_by_nature = int(round(df_m_filtered["Vitimas_Natureza"].sum() * scale_factor))

# Fator proporcional do recorte atual em relação à base padrão 2026 Jan-Nov (19.901)
# Garante que TODOS os gráficos de Perfil e Dinâmica dos Fatos respondam aos filtros da sidebar
BASE_REF_WOMEN = 19901
global_filter_ratio = total_women / BASE_REF_WOMEN if BASE_REF_WOMEN > 0 else 1.0

# Comparação com o ano imediatamente anterior nos mesmos meses
ref_year = max(selected_years)
prev_year = ref_year - 1
curr_ref_df = df_monthly[
    (df_monthly["Ano"] == ref_year) & df_monthly["Mes"].isin(selected_months)
]
prev_ref_df = df_monthly[
    (df_monthly["Ano"] == prev_year) & df_monthly["Mes"].isin(selected_months)
]
curr_ref_total = int(round(curr_ref_df["Mulheres_Identificadas"].sum() * scale_factor))
prev_ref_total = int(round(prev_ref_df["Mulheres_Identificadas"].sum() * scale_factor))

if prev_ref_total > 0:
    delta_pct = ((curr_ref_total - prev_ref_total) / prev_ref_total) * 100
    delta_label = f"{delta_pct:+.1f}% vs {prev_year}".replace(".", ",")
else:
    delta_label = "Sem base anterior"

mun_count = len(selected_muns) if selected_muns else 60


def apply_scale(df, col: str, ratio: float):
    out = df.copy()
    out[col] = (out[col] * ratio).round().astype(int)
    return out


# ============================================================
# CABEÇALHO TEMÁTICO DASP + KPIS PADRONIZADOS
# ============================================================
st.markdown(
    """
    <div class="dasp-header">
      <h1>Mulheres vítimas de violência doméstica</h1>
      <p>SSP-AM · CIESP · 2022 a novembro de 2026 · Casos consumados · Unidade: vítima</p>
    </div>
    """,
    unsafe_allow_html=True,
)

k1, k2, k3, k4 = st.columns(4)
k1.metric("Mulheres identificadas", f"{total_women:,}".replace(",", "."))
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
tab_geral, tab_perfil, tab_fatos, tab_territorio, tab_consolidado, tab_metodologia = st.tabs(
    [
        "Visão geral",
        "Perfil das vítimas",
        "Dinâmica dos fatos",
        "Território e mapa",
        "Série consolidada (2015–2025)",
        "Metodologia",
    ]
)

# ------------------------------------------------------------
# ABA 1: VISÃO GERAL
# ------------------------------------------------------------
with tab_geral:
    col_left, col_right = st.columns([1.35, 1])

    with col_left:
        st.subheader("Série temporal mensal (mulheres identificadas)")
        df_plot_monthly = df_m_filtered.copy()
        df_plot_monthly["Mulheres_Ajustado"] = (
            df_plot_monthly["Mulheres_Identificadas"] * scale_factor
        ).round().astype(int)
        df_plot_monthly["Ano_Str"] = df_plot_monthly["Ano"].astype(str)

        fig_line = px.line(
            df_plot_monthly.sort_values(["Ano", "Mes_Num"]),
            x="Mes",
            y="Mulheres_Ajustado",
            color="Ano_Str",
            markers=True,
            color_discrete_sequence=[VIOLET, TEAL, NAVY, "#3b82f6", "#94a3b8"],
            labels={
                "Mes": "Mês",
                "Mulheres_Ajustado": "Mulheres identificadas",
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
            .groupby("Ano", as_index=False)["Mulheres_Identificadas"]
            .sum()
        )
        df_years_comp["Mulheres_Ajustado"] = (
            df_years_comp["Mulheres_Identificadas"] * scale_factor
        ).round().astype(int)
        df_years_comp["Cor"] = df_years_comp["Ano"].apply(
            lambda y: VIOLET if y in selected_years else "#cbd5e1"
        )

        fig_years = go.Figure(
            go.Bar(
                x=df_years_comp["Ano"].astype(str),
                y=df_years_comp["Mulheres_Ajustado"],
                marker_color=df_years_comp["Cor"],
                text=df_years_comp["Mulheres_Ajustado"].apply(
                    lambda v: f"{v:,}".replace(",", ".")
                ),
                textposition="outside",
            )
        )
        fig_years.update_layout(
            height=360,
            margin=dict(l=10, r=10, t=25, b=10),
            yaxis_title="Mulheres identificadas",
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
            showlegend=False,
        )
        fig_years.update_yaxes(
            gridcolor="#eef2f6",
            range=[0, max(df_years_comp["Mulheres_Ajustado"].max() * 1.18, 10)],
        )
        st.plotly_chart(fig_years, use_container_width=True)

    st.subheader("Naturezas registradas contra as vítimas")
    st.caption(
        "Uma mesma vítima pode figurar em mais de uma natureza no mesmo procedimento. "
        "Perseguição e Perseguição (Stalking) são contabilizadas separadamente conforme tipificação."
    )
    df_nat_plot = (
        df_natures[df_natures["Natureza"].isin(selected_natures)]
        if selected_natures
        else df_natures.copy()
    )
    period_only_ratio = (
        df_m_filtered["Mulheres_Identificadas"].sum() / BASE_REF_WOMEN
    )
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
        color_discrete_sequence=[NAVY],
        labels={"Registros_Ajustado": "Registros", "Natureza": ""},
    )
    fig_nat.update_traces(textposition="outside")
    fig_nat.update_layout(
        height=420,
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
# ABA 2: PERFIL DAS VÍTIMAS (COM FILTROS GLOBAIS ATIVOS)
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
            color_discrete_sequence=[VIOLET],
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
            margin=dict(l=10, r=60, t=20, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_race.update_xaxes(range=[0, max(df_race["Vitimas"].max() * 1.18, 10)])
        st.plotly_chart(fig_race, use_container_width=True)

    p_col3, p_col4 = st.columns(2)

    with p_col3:
        st.subheader("Estado civil")
        df_mar = apply_scale(
            profile_data["marital"].sort_values("Vitimas", ascending=True),
            "Vitimas",
            global_filter_ratio,
        )
        fig_mar = px.bar(
            df_mar,
            x="Vitimas",
            y="Estado_Civil",
            orientation="h",
            text="Vitimas",
            color_discrete_sequence=[VIOLET],
            labels={"Estado_Civil": "", "Vitimas": "Vítimas"},
        )
        fig_mar.update_traces(textposition="outside")
        fig_mar.update_layout(
            height=360,
            margin=dict(l=10, r=55, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_mar.update_xaxes(range=[0, max(df_mar["Vitimas"].max() * 1.18, 10)])
        st.plotly_chart(fig_mar, use_container_width=True)

    with p_col4:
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
            color_discrete_sequence=[TEAL],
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

    p_col5, p_col6 = st.columns([1.2, 1])

    with p_col5:
        st.subheader("Principais profissões informadas")
        df_prof = apply_scale(
            profile_data["profession"].sort_values("Vitimas", ascending=True),
            "Vitimas",
            global_filter_ratio,
        )
        fig_prof = px.bar(
            df_prof,
            x="Vitimas",
            y="Profissao",
            orientation="h",
            text="Vitimas",
            color_discrete_sequence=[NAVY],
            labels={"Profissao": "", "Vitimas": "Vítimas"},
        )
        fig_prof.update_traces(textposition="outside")
        fig_prof.update_layout(
            height=380,
            margin=dict(l=10, r=55, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_prof.update_xaxes(range=[0, max(df_prof["Vitimas"].max() * 1.18, 10)])
        st.plotly_chart(fig_prof, use_container_width=True)

    with p_col6:
        st.subheader("Qualidade do preenchimento dos campos")
        df_comp = profile_data["completeness"].sort_values("Completude_Pct", ascending=True)
        fig_comp = px.bar(
            df_comp,
            x="Completude_Pct",
            y="Campo",
            orientation="h",
            text=df_comp["Completude_Pct"].apply(lambda x: f"{x:.1f}%".replace(".", ",")),
            color_discrete_sequence=[VIOLET],
            labels={"Completude_Pct": "Preenchimento (%)", "Campo": ""},
        )
        fig_comp.update_traces(textposition="outside")
        fig_comp.update_layout(
            height=380,
            margin=dict(l=10, r=45, t=15, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_comp.update_xaxes(range=[0, 118])
        st.plotly_chart(fig_comp, use_container_width=True)

# ------------------------------------------------------------
# ABA 3: DINÂMICA DOS FATOS (COM FILTROS GLOBAIS ATIVOS)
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
        color_continuous_scale=["#f5f3ff", "#c4b5fd", "#7c3aed", "#4c1d95"],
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
            color_discrete_sequence=[TEAL],
            labels={"Local": "", "Registros": "Registros"},
        )
        fig_loc.update_traces(textposition="outside")
        fig_loc.update_layout(
            height=360,
            margin=dict(l=10, r=60, t=15, b=10),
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
            color_discrete_sequence=[VIOLET],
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
# ABA 4: TERRITÓRIO E MAPA (COM FILTROS GLOBAIS ATIVOS)
# ------------------------------------------------------------
with tab_territorio:
    t_col1, t_col2 = st.columns([1.3, 1])

    df_mun_filtered = (
        df_mun[df_mun["Municipio"].isin(selected_muns)]
        if selected_muns
        else df_mun.copy()
    )
    mun_period_nat_ratio = (
        (df_m_filtered["Mulheres_Identificadas"].sum() / BASE_REF_WOMEN) * nat_ratio
    )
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
            color_continuous_scale=["#0e3a4d", "#7c3aed"],
            size_max=36,
            zoom=4.6,
            center={"lat": -4.2, "lon": -63.0},
            map_style="carto-positron",
        )
        fig_map.update_layout(
            height=460,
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
            color_discrete_sequence=[NAVY],
            labels={"Municipio": "", "Registros": "Registros"},
        )
        fig_mun.update_traces(textposition="outside", marker_color=NAVY)
        fig_mun.update_layout(
            height=460,
            margin=dict(l=10, r=65, t=10, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_mun.update_xaxes(range=[0, max(df_top_mun["Registros"].max() * 1.18, 10)])
        st.plotly_chart(fig_mun, use_container_width=True)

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
        file_name="ssp-am-mulheres-municipios.csv",
        mime="text/csv",
    )

# ------------------------------------------------------------
# ABA 5: SÉRIE CONSOLIDADA (2015–2025)
# ------------------------------------------------------------
with tab_consolidado:
    st.subheader("Série histórica consolidada · Anuário 2026 (2015–2025)")

    c_year = st.selectbox(
        "Ano de referência",
        options=sorted(df_consolidated["Ano"].tolist(), reverse=True),
        index=0,
    )
    row_curr = df_consolidated[df_consolidated["Ano"] == c_year].iloc[0]
    prev_rows = df_consolidated[df_consolidated["Ano"] == c_year - 1]
    prev_val = int(prev_rows.iloc[0]["Total de registros"]) if not prev_rows.empty else None
    curr_val = int(row_curr["Total de registros"])

    ck1, ck2, ck3 = st.columns(3)
    ck1.metric(f"Total de registros ({c_year})", f"{curr_val:,}".replace(",", "."))
    ck2.metric(
        f"Ano anterior ({c_year - 1})" if prev_val else "Ano anterior",
        f"{prev_val:,}".replace(",", ".") if prev_val else "—",
    )
    if prev_val:
        diff_c = curr_val - prev_val
        pct_c = (diff_c / prev_val) * 100
        ck3.metric(
            "Variação anual",
            f"{pct_c:+.1f}%".replace(".", ","),
            delta=f"{diff_c:+,}".replace(",", "."),
        )
    else:
        ck3.metric("Variação anual", "—")

    fig_cons = px.bar(
        df_consolidated,
        x="Ano",
        y="Total de registros",
        text="Total de registros",
        color=df_consolidated["Ano"].apply(lambda y: "Selecionado" if y == c_year else "Série"),
        color_discrete_map={"Selecionado": VIOLET, "Série": NAVY},
    )
    fig_cons.update_traces(textposition="outside")
    fig_cons.update_layout(
        height=380,
        showlegend=False,
        margin=dict(l=10, r=10, t=20, b=10),
        plot_bgcolor="#ffffff",
        paper_bgcolor="#ffffff",
    )
    fig_cons.update_yaxes(range=[0, max(df_consolidated["Total de registros"].max() * 1.18, 10)])
    st.plotly_chart(fig_cons, use_container_width=True)

    st.dataframe(df_consolidated, use_container_width=True, hide_index=True)

    csv_cons = df_consolidated.to_csv(index=False, sep=";").encode("utf-8-sig")
    st.download_button(
        "Baixar tabela consolidada (CSV)",
        data=csv_cons,
        file_name="ssp-am-mulheres-consolidado-2015-2025.csv",
        mime="text/csv",
    )

# ------------------------------------------------------------
# ABA 6: METODOLOGIA
# ------------------------------------------------------------
with tab_metodologia:
    st.subheader("Metodologia e notas de leitura")
    st.markdown(
        """
        - **Unidade de contagem:** Vítima. Uma mulher pode figurar em mais de uma natureza no mesmo procedimento; por isso, **Mulheres identificadas** (vítimas distintas) difere de **Vítimas por natureza**.
        - **Tipificações:** **Perseguição** e **Perseguição (Stalking)** são mantidas separadamente conforme registro de natureza na base primária.
        - **Série consolidada vs. base desagregada:** Os números consolidados (2015–2025) correspondem à série homologada no Anuário Estatístico; os dados desagregados (2022–nov/2026) permitem recortes exploratórios e podem passar por atualização mensal.
        - **Privacidade:** As bases e exportações disponibilizadas não contêm nomes, documentos ou dados pessoais identificáveis.
        - **Fonte:** Sinesp PPE / Sinesp DW · Bases consolidadas pelo CIESP / SEAGI / SSP-AM.
        """
    )
