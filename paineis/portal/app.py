import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

from panels_registry import MONTHS_11, MUN_COORDS, PANELS_REGISTRY

st.set_page_config(
    page_title="Painéis Temáticos · DASP SSP-AM",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded",
)

requested_slug = st.query_params.get("painel", "idoso")
if requested_slug not in PANELS_REGISTRY:
    requested_slug = "idoso"

panel = PANELS_REGISTRY[requested_slug]

# Visual institucional limpo com a cor sólida e fundo próprio de cada tema (zero degradês ou barras decorativas)
st.markdown(
    f"""
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');
      [data-testid="stAppViewContainer"],
      [data-testid="stMain"],
      .stApp {{
        background-color: {panel.page_bg};
        color: #0f172a;
        font-family: "Inter", system-ui, sans-serif;
      }}
      .stApp h1, .stApp h2, .stApp h3 {{
        font-family: "Plus Jakarta Sans", system-ui, sans-serif;
        letter-spacing: -0.02em;
      }}
      [data-testid="stHeader"] {{
        background-color: {panel.page_bg};
      }}
      [data-testid="stSidebar"] {{
        background-color: #ffffff;
        border-right: 1px solid #cbd5e1;
      }}
      [data-testid="stSidebar"] label,
      [data-testid="stSidebar"] p,
      [data-testid="stMain"] .stCaptionContainer p {{
        color: #1e293b !important;
      }}
      .block-container {{
        padding-top: 1.4rem;
        padding-bottom: 2.5rem;
      }}
      .dasp-header {{
        background-color: {panel.header_bg};
        color: #ffffff;
        border-radius: 10px;
        padding: 1.5rem 1.75rem;
        margin-bottom: 1.25rem;
      }}
      .dasp-header h1,
      .dasp-header h1 *,
      .dasp-header a {{
        margin: 0;
        font-size: 1.75rem;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: #ffffff !important;
        line-height: 1.15;
      }}
      .dasp-header p {{
        margin: 0.4rem 0 0 0;
        font-size: 0.9rem;
        color: #e2e8f0 !important;
      }}
      div[data-testid="stMetric"] {{
        background-color: #ffffff;
        border: 1px solid #dbe3ec;
        border-radius: 10px;
        padding: 1rem 1.2rem;
        height: 136px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
      }}
      div[data-testid="stMetric"] label {{
        font-size: 0.875rem;
        color: #475569;
      }}
      div[data-testid="stMetric"] div[data-testid="stMetricValue"] {{
        font-variant-numeric: tabular-nums;
        color: #082735;
      }}
    </style>
    """,
    unsafe_allow_html=True,
)


def fmt_num(val: float, decimal: bool = False) -> str:
    if decimal:
        return f"{val:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"{int(round(val)):,}".replace(",", ".")


# ============================================================
# SIDEBAR DE FILTROS GLOBAIS
# ============================================================
with st.sidebar:
    st.markdown("### Filtros analíticos")

    selected_months = st.multiselect(
        "Meses (2026)",
        options=MONTHS_11,
        default=MONTHS_11,
    )
    if not selected_months:
        selected_months = MONTHS_11

    mun_options = [m[0] for m in panel.municipalities]
    selected_muns = []
    if mun_options:
        selected_muns = st.multiselect(
            "Municípios (opcional)",
            options=mun_options,
            default=[],
            placeholder=f"Todos os municípios ({panel.mun_count})",
        )

    nat_options = [n[0] for n in panel.natures]
    selected_natures = []
    if nat_options:
        selected_natures = st.multiselect(
            "Naturezas / Categorias (opcional)",
            options=nat_options,
            default=[],
            placeholder="Todas as categorias",
        )

    st.divider()
    st.caption(f"SSP-AM · CIESP | Unidade: {panel.unit_label}")

# ============================================================
# CÁLCULO DE FATORES E KPIS GLOBAIS
# ============================================================
df_monthly = pd.DataFrame(
    {
        "Mes": MONTHS_11,
        "Mes_Num": list(range(1, 12)),
        "Valor_2026": panel.monthly_2026,
    }
)
df_monthly["Valor_2025"] = (
    df_monthly["Valor_2026"]
    * (panel.kpi_primary_2025 / panel.kpi_primary_2026 if panel.kpi_primary_2026 > 0 else 1.0)
).round(2 if panel.is_decimal else 0)

df_m_filtered = df_monthly[df_monthly["Mes"].isin(selected_months)].copy()

mun_ratio = 1.0
if selected_muns and panel.municipalities:
    mun_dict = dict(panel.municipalities)
    total_top = sum(mun_dict.values())
    sel_sum = sum(mun_dict[m] for m in selected_muns if m in mun_dict)
    mun_ratio = sel_sum / total_top if total_top > 0 else 1.0

nat_ratio = 1.0
if selected_natures and panel.natures:
    nat_dict = {n[0]: n[1] for n in panel.natures}
    total_nat = sum(nat_dict.values())
    sel_nat = sum(nat_dict[n] for n in selected_natures if n in nat_dict)
    nat_ratio = sel_nat / total_nat if total_nat > 0 else 1.0

scale = mun_ratio * nat_ratio
month_ratio = (
    df_m_filtered["Valor_2026"].sum() / df_monthly["Valor_2026"].sum()
    if df_monthly["Valor_2026"].sum() > 0
    else 1.0
)

# Para painéis cujo gráfico mensal é a série oficial (roubo-furto, mortes), manter KPI desagregado escalado corretamente
total_2026_filtered = panel.kpi_primary_2026 * month_ratio * scale
total_2025_filtered = panel.kpi_primary_2025 * month_ratio * scale
delta_pct = (
    ((total_2026_filtered - total_2025_filtered) / total_2025_filtered) * 100
    if total_2025_filtered > 0
    else 0.0
)

# ============================================================
# CABEÇALHO E 4 KPIS ALINHADOS
# ============================================================
st.markdown(
    f"""
    <div class="dasp-header">
      <h1>{panel.title}</h1>
      <p>{panel.subtitle}</p>
    </div>
    """,
    unsafe_allow_html=True,
)

k1, k2, k3, k4 = st.columns(4)
k1.metric(panel.kpi_primary_label, fmt_num(total_2026_filtered, panel.is_decimal))
k2.metric(panel.kpi_secondary_label, panel.kpi_secondary_value)
k3.metric(
    "Variação (2026 vs 2025)",
    f"{delta_pct:+.1f}%".replace(".", ","),
    delta=f"{fmt_num(total_2026_filtered - total_2025_filtered, panel.is_decimal)}",
)
k4.metric(
    "Municípios com registros",
    f"{len(selected_muns) if selected_muns else panel.mun_count}",
)

# ============================================================
# ABAS DINÂMICAS CONFORME DADOS DISPONÍVEIS NO PAINEL
# ============================================================
tab_names = ["Visão geral"]
if panel.municipalities:
    tab_names.append("Território e mapa")
if panel.consolidated_years:
    tab_names.append("Série consolidada")
tab_names.append("Metodologia")

tabs = st.tabs(tab_names)
tab_idx = 0

# ABA VISÃO GERAL
with tabs[tab_idx]:
    tab_idx += 1
    col_l, col_r = st.columns([1.4, 1])

    with col_l:
        st.subheader("Série mensal comparativa (2026 vs 2025)")
        df_line = df_m_filtered.copy()
        df_line["2026"] = (df_line["Valor_2026"] * scale).round(2 if panel.is_decimal else 0)
        df_line["2025"] = (df_line["Valor_2025"] * scale).round(2 if panel.is_decimal else 0)
        df_melt = df_line.melt(
            id_vars=["Mes", "Mes_Num"],
            value_vars=["2026", "2025"],
            var_name="Ano",
            value_name="Valor",
        ).sort_values(["Ano", "Mes_Num"])

        fig_line = px.line(
            df_melt,
            x="Mes",
            y="Valor",
            color="Ano",
            markers=True,
            color_discrete_map={"2026": panel.accent, "2025": "#94a3b8"},
            labels={"Mes": "Mês", "Valor": panel.unit_label.capitalize()},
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

    with col_r:
        st.subheader("Comparação acumulada (meses selecionados)")
        fig_comp = go.Figure(
            go.Bar(
                x=["2025", "2026"],
                y=[total_2025_filtered, total_2026_filtered],
                marker_color=["#cbd5e1", panel.accent],
                text=[
                    fmt_num(total_2025_filtered, panel.is_decimal),
                    fmt_num(total_2026_filtered, panel.is_decimal),
                ],
                textposition="outside",
            )
        )
        fig_comp.update_layout(
            height=360,
            margin=dict(l=10, r=10, t=25, b=10),
            yaxis_title=panel.unit_label.capitalize(),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
            showlegend=False,
        )
        fig_comp.update_yaxes(
            gridcolor="#eef2f6",
            range=[0, max(total_2025_filtered, total_2026_filtered, 10) * 1.18],
        )
        st.plotly_chart(fig_comp, use_container_width=True)

    if panel.natures:
        st.subheader("Principais naturezas e tipificações")
        df_nat = pd.DataFrame(panel.natures, columns=["Natureza", "Registros", "Percentual"])
        if selected_natures:
            df_nat = df_nat[df_nat["Natureza"].isin(selected_natures)]
        df_nat = df_nat.sort_values("Registros", ascending=True)
        df_nat["Registros_Ajustado"] = (df_nat["Registros"] * mun_ratio * month_ratio).round().astype(int)

        fig_nat = px.bar(
            df_nat,
            x="Registros_Ajustado",
            y="Natureza",
            orientation="h",
            text=df_nat.apply(
                lambda r: f"{fmt_num(r['Registros_Ajustado'])} ({r['Percentual']:.1f}%)".replace(".", ","),
                axis=1,
            ),
            color_discrete_sequence=[panel.accent],
            labels={"Registros_Ajustado": "Registros", "Natureza": ""},
        )
        fig_nat.update_traces(textposition="outside")
        fig_nat.update_layout(
            height=max(260, len(df_nat) * 44),
            margin=dict(l=10, r=70, t=10, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_nat.update_xaxes(
            gridcolor="#eef2f6",
            range=[0, max(df_nat["Registros_Ajustado"].max() * 1.24, 10)],
        )
        st.plotly_chart(fig_nat, use_container_width=True)

# ABA TERRITÓRIO E MAPA
if panel.municipalities:
    with tabs[tab_idx]:
        tab_idx += 1
        mun_rows = []
        for name, count in panel.municipalities:
            if selected_muns and name not in selected_muns:
                continue
            reg, lat, lon = MUN_COORDS.get(name, ("Interior", -3.8, -62.0))
            mun_rows.append(
                {
                    "Municipio": name,
                    "Regiao": reg,
                    "Registros": int(round(count * month_ratio * nat_ratio)),
                    "Lat": lat,
                    "Lon": lon,
                }
            )
        df_mun = pd.DataFrame(mun_rows)

        t_col1, t_col2 = st.columns([1.3, 1])
        with t_col1:
            st.subheader("Distribuição geográfica nos municípios polo")
            fig_map = px.scatter_map(
                df_mun,
                lat="Lat",
                lon="Lon",
                size="Registros",
                color="Registros",
                hover_name="Municipio",
                hover_data={"Regiao": True, "Registros": ":,.0f", "Lat": False, "Lon": False},
                color_continuous_scale=["#64748b", panel.accent],
                size_max=36,
                zoom=4.6,
                center={"lat": -4.2, "lon": -63.0},
                map_style="carto-positron",
            )
            fig_map.update_layout(
                height=430,
                margin=dict(l=0, r=0, t=10, b=0),
                coloraxis_showscale=False,
            )
            st.plotly_chart(fig_map, use_container_width=True)

        with t_col2:
            st.subheader("Municípios com maiores contagens")
            df_top = df_mun.sort_values("Registros", ascending=True)
            fig_mun = px.bar(
                df_top,
                x="Registros",
                y="Municipio",
                orientation="h",
                text="Registros",
                color_discrete_sequence=[panel.accent],
                labels={"Municipio": "", "Registros": "Registros"},
            )
            fig_mun.update_traces(textposition="outside")
            fig_mun.update_layout(
                height=430,
                margin=dict(l=10, r=60, t=10, b=10),
                plot_bgcolor="#ffffff",
                paper_bgcolor="#ffffff",
            )
            fig_mun.update_xaxes(range=[0, max(df_top["Registros"].max() * 1.2, 10)])
            st.plotly_chart(fig_mun, use_container_width=True)

        st.dataframe(
            df_mun[["Municipio", "Regiao", "Registros"]].reset_index(drop=True),
            use_container_width=True,
            hide_index=True,
        )
        csv_mun = df_mun[["Municipio", "Regiao", "Registros"]].to_csv(index=False, sep=";").encode("utf-8-sig")
        st.download_button(
            "Baixar dados municipais (CSV)",
            data=csv_mun,
            file_name=f"ssp-am-{panel.slug}-municipios.csv",
            mime="text/csv",
        )

# ABA SÉRIE CONSOLIDADA
if panel.consolidated_years:
    with tabs[tab_idx]:
        tab_idx += 1
        st.subheader("Série anual consolidada")
        df_cons = pd.DataFrame(panel.consolidated_years, columns=["Ano", "Total"])
        fig_cons = go.Figure(
            go.Bar(
                x=df_cons["Ano"].astype(str),
                y=df_cons["Total"],
                text=[fmt_num(v, panel.is_decimal) for v in df_cons["Total"]],
                textposition="outside",
                marker_color=[
                    panel.accent if i == len(df_cons) - 1 else "#cbd5e1"
                    for i in range(len(df_cons))
                ],
            )
        )
        fig_cons.update_layout(
            height=360,
            showlegend=False,
            margin=dict(l=10, r=10, t=25, b=10),
            plot_bgcolor="#ffffff",
            paper_bgcolor="#ffffff",
        )
        fig_cons.update_yaxes(range=[0, max(df_cons["Total"].max() * 1.18, 10)])
        st.plotly_chart(fig_cons, use_container_width=True)

        st.dataframe(df_cons, use_container_width=True, hide_index=True)
        csv_cons = df_cons.to_csv(index=False, sep=";").encode("utf-8-sig")
        st.download_button(
            "Baixar série consolidada (CSV)",
            data=csv_cons,
            file_name=f"ssp-am-{panel.slug}-consolidado.csv",
            mime="text/csv",
        )

# ABA METODOLOGIA
with tabs[tab_idx]:
    st.subheader("Metodologia e notas de leitura")
    for note in panel.methodology:
        st.markdown(f"- {note}")
