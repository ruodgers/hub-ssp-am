(() => {
  const PLUM = "#0d4a66";
  const ACCENT = "#0f766e";
  const SLATE = "#94a3b8";
  const INK = "#0f172a";
  const GRID_LINE = "#cbd5e1";
  const AXIS_LINE = "#64748b";

  const EXTRA_KEYS = ["age", "sex", "race", "education", "domestic", "location", "relationship", "shift", "weekday", "station", "delay"];
  const EXTRA_LABELS = {
    muns: "Município",
    natures: "Natureza",
    age: "Faixa etária",
    sex: "Sexo",
    race: "Raça/cor",
    education: "Escolaridade",
    domestic: "Violência doméstica",
    location: "Local",
    relationship: "Vínculo",
    shift: "Turno",
    weekday: "Dia",
    station: "Delegacia",
    delay: "Tempo de registro",
  };

  const state = {
    meta: null,
    projectedGeo: [],
    lastData: null,
    years: ["2026"],
    months: [],
    muns: [],
    natures: [],
    age: [],
    sex: [],
    race: [],
    education: [],
    domestic: [],
    location: [],
    relationship: [],
    shift: [],
    weekday: [],
    station: [],
    delay: [],
    manausView: "bairros",
    kernelRadius: 300,
    charts: {},
  };

  const fmtInt = (n) => Number(n || 0).toLocaleString("pt-BR");
  const fmtPct = (n) => `${Number(n || 0).toFixed(1).replace(".", ",")}%`;
  const fmtAxis = (v) => fmtInt(v);

  function buildQuery() {
    const p = new URLSearchParams();
    state.years.forEach((y) => p.append("years", y));
    state.months.forEach((m) => p.append("months", m));
    state.muns.forEach((m) => p.append("muns", m));
    state.natures.forEach((n) => p.append("natures", n));
    EXTRA_KEYS.forEach((k) => (state[k] || []).forEach((v) => p.append(k, v)));
    return p.toString();
  }

  function renderActiveFiltersBar() {
    const bar = document.getElementById("active-filters-bar");
    if (!bar) return;
    const keys = ["muns", "natures", ...EXTRA_KEYS];
    const chips = [];
    keys.forEach((k) => {
      (state[k] || []).forEach((val) => {
        chips.push(
          `<button type="button" class="af-chip" data-af-key="${k}" data-af-val="${esc(val)}">${EXTRA_LABELS[k]}: ${esc(val)} ×</button>`
        );
      });
    });
    bar.innerHTML = chips.join("");
    bar.querySelectorAll(".af-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleCrossFilter(btn.dataset.afKey, btn.dataset.afVal);
      });
    });
  }

  function renderOptions(containerId, items, key) {
    const box = document.getElementById(containerId);
    box.innerHTML = "";
    items.forEach((item) => {
      const label = document.createElement("label");
      label.className = "opt-row";
      label.dataset.label = item.toLowerCase();

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = state[key].includes(item);
      cb.addEventListener("change", () => {
        if (cb.checked) {
          if (!state[key].includes(item)) state[key].push(item);
        } else {
          state[key] = state[key].filter((v) => v !== item);
        }
        updateSummaries();
        loadSnapshot();
      });

      const span = document.createElement("span");
      span.textContent = item;
      label.append(cb, span);
      box.appendChild(label);
    });
  }

  function syncCheckboxes() {
    const map = [
      ["opts-years", "years"],
      ["opts-months", "months"],
      ["opts-muns", "muns"],
      ["opts-natures", "natures"],
    ];
    map.forEach(([id, key]) => {
      document.querySelectorAll(`#${id} input[type=checkbox]`).forEach((cb) => {
        const txt = cb.nextElementSibling.textContent;
        cb.checked = state[key].includes(txt);
      });
    });
  }

  function formatSummary(list, emptyText, allItems) {
    if (!list.length) return emptyText;
    if (allItems && list.length === allItems.length) return `Todos (${list.length})`;
    if (list.length <= 2) return list.join(", ");
    return `${list.length} selecionados (${list.slice(0, 2).join(", ")}…)`;
  }

  function updateSummaries() {
    document.querySelector("#filter-years .multi-text").textContent = formatSummary(
      state.years,
      "2026",
      state.meta.years
    );
    document.querySelector("#filter-months .multi-text").textContent = formatSummary(
      state.months,
      "JAN a NOV (padrão)",
      state.meta.months
    );
    document.querySelector("#filter-muns .multi-text").textContent = formatSummary(
      state.muns,
      "Todos os municípios",
      state.meta.municipalities
    );
    document.querySelector("#filter-natures .multi-text").textContent = formatSummary(
      state.natures,
      "Todas as naturezas",
      state.meta.natures
    );
  }

  function toggleCrossFilter(key, value) {
    const target = String(value || "").trim();
    if (!target) return;
    const match = (state.meta[key] || []).find((item) => normMun(item) === normMun(target)) || target;

    if (key === "years") {
      if (state.years.length === 1 && state.years[0] === match) {
        state.years = [...state.meta.default_years];
      } else {
        state.years = [match];
      }
    } else if (key === "months") {
      if (state.months.length === 1 && state.months[0] === match) {
        state.months = [...state.meta.default_months];
      } else {
        state.months = [match];
      }
    } else {
      if (state[key].includes(match)) {
        state[key] = state[key].filter((v) => v !== match);
      } else {
        state[key] = [...state[key], match];
      }
    }
    syncCheckboxes();
    updateSummaries();
    renderActiveFiltersBar();
    loadSnapshot();
  }

  function renderBars(containerId, rows, labelKey, valKey, pctBase = null, useAccent = false, isPctOnly = false, crossKey = null) {
    const el = document.getElementById(containerId);
    if (!rows || !rows.length) {
      el.innerHTML = '<p class="panel-footnote">Sem registros para o recorte selecionado.</p>';
      return;
    }
    const maxVal = Math.max(...rows.map((r) => Number(r[valKey] || 0)), 1);
    const activeSet = crossKey ? new Set(state[crossKey].map(normMun)) : null;

    el.innerHTML = rows
      .map((r) => {
        const val = Number(r[valKey] || 0);
        const width = Math.max((val / maxVal) * 100, 1.5).toFixed(1);
        const pctStr = isPctOnly
          ? ""
          : pctBase
          ? `<small>${fmtPct((val / Math.max(pctBase, 1)) * 100)}</small>`
          : r.Percentual_Vitimas !== undefined
          ? `<small>${fmtPct(r.Percentual_Vitimas)}</small>`
          : "";
        const valLabel = isPctOnly ? fmtPct(val) : fmtInt(val);
        const label = r[labelKey];
        const isSel = activeSet && activeSet.has(normMun(label));
        const cls = crossKey ? `barrow clickable${isSel ? " is-selected" : ""}` : "barrow";
        const dataAttr = crossKey ? `data-cross-key="${crossKey}" data-cross-val="${String(label).replace(/"/g, "&quot;")}"` : "";
        const warnCls = isPctOnly && val < 30 ? " warn" : "";
        const targetMark = isPctOnly ? '<span class="barrow-target" style="left:80%" title="Meta de completude: 80%"></span>' : "";
        const badgeHtml = isPctOnly && r.Nivel
          ? `<span class="comp-badge ${r.Nivel === "Elevado" ? "high" : r.Nivel === "Intermediário" ? "mid" : "low"}">${esc(r.Nivel)}</span>`
          : "";
        return `
          <div class="${cls}" ${dataAttr}>
            <span class="barrow-label">${esc(label)}${badgeHtml}</span>
            <div class="barrow-track">
              <div class="barrow-fill ${useAccent ? "accent" : ""}${warnCls}" style="width:${width}%"></div>
              ${targetMark}
            </div>
            <span class="barrow-val">${valLabel}${pctStr}</span>
          </div>
        `;
      })
      .join("");

    if (crossKey) {
      el.querySelectorAll(".barrow.clickable").forEach((row) => {
        row.addEventListener("click", () => {
          toggleCrossFilter(row.dataset.crossKey, row.dataset.crossVal);
        });
      });
    }
  }

  function getChart(id) {
    if (!state.charts[id]) {
      const c = echarts.init(document.getElementById(id));
      c.on("click", (params) => {
        if (id === "chart-years" && params.name) {
          toggleCrossFilter("years", params.name);
        } else if (id === "chart-monthly" && params.name) {
          const abbr = String(params.name).split("/")[0];
          toggleCrossFilter("months", abbr);
        } else if (id === "chart-shifts" && params.name) {
          toggleCrossFilter("shift", params.name);
        } else if (id === "chart-weekdays" && params.name) {
          toggleCrossFilter("weekday", params.name);
        } else if (id === "chart-map" && params.data?.municipio) {
          toggleCrossFilter("muns", params.data.municipio);
        } else if (id === "chart-heatmap" && Array.isArray(params.data?.value)) {
          const days = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
          const shifts = ["Madrugada", "Manhã", "Tarde", "Noite"];
          const d = days[params.data.value[0]];
          const s = shifts[params.data.value[1]];
          if (d && s) {
            state.weekday = state.weekday.includes(d) ? [] : [d];
            state.shift = state.shift.includes(s) ? [] : [s];
            renderActiveFiltersBar();
            loadSnapshot();
          }
        }
      });
      state.charts[id] = c;
    }
    return state.charts[id];
  }

  function renderMonthlyChart(rows) {
    const chart = getChart("chart-monthly");
    const labels = rows.map((r) => `${r.Mes}/${String(r.Ano).slice(-2)}`);
    const values = rows.map((r) => r.Mulheres_Identificadas);

    chart.setOption({
      animationDuration: 300,
      grid: { left: 48, right: 20, top: 24, bottom: 36, containLabel: true },
      tooltip: {
        trigger: "axis",
        backgroundColor: PLUM,
        borderColor: PLUM,
        textStyle: { color: "#fff", fontFamily: "Inter, sans-serif" },
        valueFormatter: (v) => fmtInt(v),
      },
      xAxis: {
        type: "category",
        data: labels,
        axisLine: { lineStyle: { color: AXIS_LINE } },
        axisLabel: { color: INK, fontSize: 12 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: GRID_LINE } },
        axisLabel: { color: INK, fontSize: 12, formatter: fmtAxis },
      },
      series: [
        {
          name: "Vítimas identificadas",
          type: "line",
          smooth: 0.2,
          symbolSize: 7,
          data: values,
          lineStyle: { color: ACCENT, width: 3 },
          itemStyle: { color: PLUM },
          areaStyle: { color: "rgba(91, 33, 182, 0.10)" },
        },
      ],
    });
  }

  function renderYearsChart(rows) {
    const chart = getChart("chart-years");
    const selSet = new Set(state.years.map(String));
    chart.setOption({
      animationDuration: 300,
      grid: { left: 48, right: 16, top: 34, bottom: 32, containLabel: true },
      tooltip: {
        trigger: "axis",
        backgroundColor: PLUM,
        textStyle: { color: "#fff" },
        valueFormatter: (v) => fmtInt(v),
      },
      xAxis: {
        type: "category",
        data: rows.map((r) => String(r.Ano)),
        axisLine: { lineStyle: { color: AXIS_LINE } },
        axisLabel: { color: INK, fontSize: 12, fontWeight: 600 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: GRID_LINE } },
        axisLabel: { color: INK, fontSize: 12, formatter: fmtAxis },
      },
      series: [
        {
          name: "Vítimas identificadas",
          type: "bar",
          barMaxWidth: 44,
          data: rows.map((r) => ({
            value: r.Mulheres_Identificadas,
            itemStyle: {
              color: selSet.has(String(r.Ano)) ? ACCENT : "#cbd5e1",
              borderRadius: [6, 6, 0, 0],
            },
          })),
          label: {
            show: true,
            position: "top",
            color: INK,
            fontWeight: 700,
            formatter: (p) => fmtInt(p.value),
          },
        },
      ],
    });
  }

  function renderHeatmapChart(rows) {
    const chart = getChart("chart-heatmap");
    const days = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
    const shifts = ["Madrugada", "Manhã", "Tarde", "Noite"];
    const data = [];
    let maxVal = 1;
    rows.forEach((r) => {
      const sIdx = shifts.indexOf(r.Turno);
      days.forEach((d, dIdx) => {
        const val = Number(r[d] || 0);
        if (val > maxVal) maxVal = val;
        data.push([dIdx, sIdx, val]);
      });
    });

    chart.setOption({
      tooltip: {
        position: "top",
        backgroundColor: PLUM,
        textStyle: { color: "#fff" },
        formatter: (p) => `${shifts[p.value[1]]} · ${days[p.value[0]]}: <b>${fmtInt(p.value[2])}</b>`,
      },
      grid: { top: 16, bottom: 48, left: 90, right: 24 },
      xAxis: {
        type: "category",
        data: days,
        axisLine: { lineStyle: { color: AXIS_LINE } },
        axisLabel: { color: INK, fontWeight: 600 },
      },
      yAxis: {
        type: "category",
        data: shifts,
        axisLine: { lineStyle: { color: AXIS_LINE } },
        axisLabel: { color: INK, fontWeight: 600 },
      },
      visualMap: {
        min: 0,
        max: maxVal,
        calculable: false,
        orient: "horizontal",
        left: "center",
        bottom: 0,
        inRange: { color: ["#fef3c7", "#f59e0b", "#991b1b"] },
        textStyle: { color: INK },
      },
      series: [
        {
          type: "heatmap",
          data: data.map((item) => ({
            value: item,
            label: {
              show: true,
              formatter: fmtInt(item[2]),
              color: item[2] >= maxVal * 0.78 ? "#ffffff" : INK,
              fontWeight: 700,
            },
          })),
        },
      ],
    });
  }

  function normMun(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .trim();
  }

  function prepareAmazonasSvg(geojson) {
    const features = geojson?.features || [];
    if (!features.length) return;

    let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
    const parsed = features.map((f) => {
      const geom = f.geometry || {};
      const rings =
        geom.type === "Polygon"
          ? geom.coordinates
          : geom.type === "MultiPolygon"
          ? geom.coordinates.flat()
          : [];
      let largest = rings[0] || [];
      rings.forEach((ring) => {
        if (ring.length > largest.length) largest = ring;
        ring.forEach(([lon, lat]) => {
          if (lon < minLon) minLon = lon;
          if (lon > maxLon) maxLon = lon;
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
        });
      });
      return {
        name: f.properties?.name || "",
        codarea: String(f.properties?.codarea || ""),
        rings,
        largest,
      };
    });

    const midLatCos = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
    const geoW = (maxLon - minLon) * midLatCos || 1;
    const geoH = maxLat - minLat || 1;
    const vbW = 800;
    const vbH = 520;
    const pad = 20;
    const scale = Math.min((vbW - pad * 2) / geoW, (vbH - pad * 2) / geoH);
    const offsetX = (vbW - geoW * scale) / 2;
    const offsetY = (vbH - geoH * scale) / 2;

    const project = (lon, lat) => [
      offsetX + (lon - minLon) * midLatCos * scale,
      offsetY + (maxLat - lat) * scale,
    ];

    state.projectedGeo = parsed.map((item) => {
      const d = item.rings
        .map((ring) =>
          ring
            .map(([lon, lat], i) => {
              const [x, y] = project(lon, lat);
              return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join("") + "Z"
        )
        .join(" ");

      const isManaus = item.codarea === "1302603" || normMun(item.name) === "MANAUS";
      let seatLon = -60.0217;
      let seatLat = -3.119;
      if (!isManaus && item.largest.length) {
        let sx = 0, sy = 0;
        item.largest.forEach(([lon, lat]) => {
          sx += lon;
          sy += lat;
        });
        seatLon = sx / item.largest.length;
        seatLat = sy / item.largest.length;
      }
      const [seatX, seatY] = project(seatLon, seatLat);
      return {
        name: item.name,
        key: normMun(item.name),
        path: d,
        seatX: Number(seatX.toFixed(1)),
        seatY: Number(seatY.toFixed(1)),
        isManaus,
      };
    });
  }

  function renderAmazonasSvgMap(rows) {
    const svg = document.getElementById("am-svg-map");
    const wrap = document.getElementById("am-svg-wrap");
    const tip = document.getElementById("am-svg-tooltip");
    if (!svg || !wrap || !state.projectedGeo.length) return;

    const byKey = new Map();
    let grandTotal = 0;
    let maxVal = 0;
    (rows || []).forEach((r) => {
      const k = normMun(r.Municipio);
      const val = Number(r.Registros || 0);
      grandTotal += val;
      if (val > maxVal) maxVal = val;
      byKey.set(k, r);
    });
    const maxLog = Math.max(Math.log1p(maxVal), 1);
    const activeMuns = new Set(state.muns.map(normMun));
    const munRegionMap = new Map();
    (rows || []).forEach((r) => munRegionMap.set(normMun(r.Municipio), r.Regiao || ""));
    const activeReg = igState.regionName;

    const fillFor = (val, isSel) => {
      if (isSel) return "#dc2626";
      if (!val || val <= 0) return "#f1f5f9";
      const ratio = Math.log1p(val) / maxLog;
      if (ratio >= 0.85) return "#0d4a66";
      if (ratio >= 0.65) return "#0f766e";
      if (ratio >= 0.45) return "#0d9488";
      if (ratio >= 0.25) return "#5eead4";
      return "#ccfbf1";
    };

    const polysHtml = state.projectedGeo
      .map((g) => {
        const rec = byKey.get(g.key);
        const val = rec ? Number(rec.Registros || 0) : 0;
        const isSel = activeMuns.size > 0 && activeMuns.has(g.key);
        const regMatch = !activeReg || munRegionMap.get(g.key) === activeReg;
        const fill = fillFor(val, isSel);
        const opacity = (activeMuns.size === 0 || isSel) && regMatch ? 1 : 0.28;
        return `<path class="am-mun-poly${isSel ? " is-selected" : ""}" data-key="${esc(g.key)}" data-mun="${esc(rec ? rec.Municipio : g.name)}" d="${g.path}" fill="${fill}" fill-opacity="${opacity}"></path>`;
      })
      .join("");

    const seatsHtml = state.projectedGeo
      .map((g) => {
        const rec = byKey.get(g.key);
        const val = rec ? Number(rec.Registros || 0) : 0;
        if (val <= 0 && !g.isManaus) return "";
        const isSel = activeMuns.size > 0 && activeMuns.has(g.key);
        const r = g.isManaus
          ? 5.5
          : Math.max(2.5, Math.min(5.5, 2.2 + (Math.log1p(val) / maxLog) * 3.2));
        const dotFill = isSel ? "#b91c1c" : g.isManaus ? "#f59e0b" : "#0f172a";
        return `<circle class="am-mun-seat" data-key="${esc(g.key)}" data-mun="${esc(rec ? rec.Municipio : g.name)}" cx="${g.seatX}" cy="${g.seatY}" r="${r.toFixed(1)}" fill="${dotFill}" stroke="#ffffff" stroke-width="1.2"></circle>`;
      })
      .join("");

    svg.innerHTML = `<g class="am-polys">${polysHtml}</g><g class="am-seats">${seatsHtml}</g>`;

    const showTip = (el, ev) => {
      const key = el.dataset.key;
      const rec = byKey.get(key);
      const munLabel = rec ? rec.Municipio : el.dataset.mun;
      const regLabel = rec?.Regiao ? ` (${rec.Regiao})` : "";
      const val = rec ? Number(rec.Registros || 0) : 0;
      const pct = grandTotal > 0 ? (val / grandTotal) * 100 : 0;
      tip.innerHTML = `<strong>${esc(munLabel)}</strong>${esc(regLabel)}<br/>Registros: <strong>${fmtInt(val)}</strong> (${fmtPct(pct)})`;
      tip.hidden = false;

      const rect = wrap.getBoundingClientRect();
      const x = Math.min(Math.max(ev.clientX - rect.left + 12, 8), rect.width - 190);
      const y = Math.min(Math.max(ev.clientY - rect.top - 42, 8), rect.height - 52);
      tip.style.left = `${x}px`;
      tip.style.top = `${y}px`;

      svg.querySelectorAll(".am-mun-poly.is-hovered").forEach((p) => p.classList.remove("is-hovered"));
      const poly = svg.querySelector(`.am-mun-poly[data-key="${CSS.escape(key)}"]`);
      if (poly) poly.classList.add("is-hovered");
    };

    const hideTip = () => {
      tip.hidden = true;
      svg.querySelectorAll(".am-mun-poly.is-hovered").forEach((p) => p.classList.remove("is-hovered"));
    };

    svg.querySelectorAll("[data-mun]").forEach((el) => {
      el.addEventListener("mousemove", (ev) => showTip(el, ev));
      el.addEventListener("mouseleave", hideTip);
      el.addEventListener("click", () => {
        const rec = byKey.get(el.dataset.key);
        toggleCrossFilter("muns", rec ? rec.Municipio : el.dataset.mun);
      });
    });
  }

  function renderCapitalInteriorBar(capInt) {
    const bar = document.getElementById("cap-int-bar");
    if (!bar || !capInt) return;
    const cap = capInt.Capital || {};
    const intr = capInt.Interior || {};
    const total = Math.max((cap.Registros || 0) + (intr.Registros || 0), 1);

    const fmtDelta = (obj) => {
      if (obj.Delta_Pct === null || obj.Delta_Pct === undefined) {
        return `<span class="ig-region-delta neutral">sem base anterior</span>`;
      }
      const d = Number(obj.Delta_Pct);
      const sign = d > 0 ? "+" : d < 0 ? "−" : "";
      const cls = d > 0 ? "bad" : d < 0 ? "good" : "neutral";
      return `<span class="ig-region-delta ${cls}">${sign}${Math.abs(d).toFixed(1).replace(".", ",")}% vs ${obj.Prev_Year}</span>`;
    };

    const capSel = igState.regionName === "Capital";
    bar.innerHTML = `
      <button type="button" class="cap-int-pill${capSel ? " is-active" : ""}" data-sphere="Capital">
        <div class="cap-int-head"><span>Capital (Manaus)</span><span>${fmtPct(((cap.Registros || 0) / total) * 100)}</span></div>
        <div class="cap-int-val"><span>${fmtInt(cap.Registros || 0)}</span>${fmtDelta(cap)}</div>
      </button>
      <button type="button" class="cap-int-pill${!capSel && igState.regionName ? " is-active" : ""}" data-sphere="Interior">
        <div class="cap-int-head"><span>Interior do estado</span><span>${fmtPct(((intr.Registros || 0) / total) * 100)}</span></div>
        <div class="cap-int-val"><span>${fmtInt(intr.Registros || 0)}</span>${fmtDelta(intr)}</div>
      </button>`;

    bar.querySelectorAll(".cap-int-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.sphere === "Capital") {
          igState.regionName = igState.regionName === "Capital" ? null : "Capital";
        } else {
          igState.regionName = null;
        }
        if (state.lastData) renderRegionInfographic(state.lastData);
      });
    });
  }

  function renderRegionInfographic(data) {
    const rows = data?.municipalities_map || data?.municipalities || [];
    renderAmazonasSvgMap(rows);
    renderCapitalInteriorBar(data?.capital_interior_yoy);

    const host = document.getElementById("ig-regions");
    if (!host) return;

    const regions = data?.regions_yoy || [];
    if (!regions.length) {
      host.innerHTML = `<p class="empty-msg">Sem registros territoriais no recorte atual.</p>`;
      return;
    }

    const grandTotal = regions.reduce((s, r) => s + Number(r.Registros || 0), 0) || 1;
    const maxTotal = Math.max(regions[0]?.Registros || 1, 1);

    host.innerHTML = regions
      .map((rg) => {
        const pct = (Number(rg.Registros || 0) / grandTotal) * 100;
        const barW = Math.max(4, Math.round((Number(rg.Registros || 0) / maxTotal) * 100));
        const isOn = rg.Regiao === igState.regionName;
        const munCount = Number(rg.Municipios_Ativos || 0);
        const munLabel = munCount === 1 ? "1 município" : `${munCount} municípios`;
        let deltaHtml = `<span class="ig-region-delta neutral">sem base anterior</span>`;
        if (rg.Delta_Pct !== null && rg.Delta_Pct !== undefined) {
          const d = Number(rg.Delta_Pct);
          const sign = d > 0 ? "+" : d < 0 ? "−" : "";
          const cls = d > 0 ? "bad" : d < 0 ? "good" : "neutral";
          deltaHtml = `<span class="ig-region-delta ${cls}">${sign}${Math.abs(d).toFixed(1).replace(".", ",")}% vs ${rg.Prev_Year}</span>`;
        }
        return `
          <button type="button" class="ig-region-card${isOn ? " is-active" : ""}" data-region="${esc(rg.Regiao)}">
            <div class="ig-region-top">
              <span class="ig-region-name">${esc(rg.Regiao)}</span>
              <span class="ig-region-pct">${fmtPct(pct)}</span>
            </div>
            <div class="ig-region-val">${fmtInt(rg.Registros)}</div>
            <div class="ig-region-sub">${munLabel} · ${deltaHtml}</div>
            <div class="ig-region-bar"><span class="ig-region-bar-fill" style="width:${barW}%"></span></div>
          </button>`;
      })
      .join("");

    host.querySelectorAll(".ig-region-card").forEach((card) => {
      card.addEventListener("click", () => {
        const clicked = card.dataset.region;
        igState.regionName = igState.regionName === clicked ? null : clicked;
        renderRegionInfographic(data);
      });
    });
  }

  function renderRegionYearsChart(regionYears) {
    const chart = getChart("chart-region-years");
    if (!chart) return;
    const years = regionYears?.years || [];
    const seriesList = regionYears?.series || [];
    const palette = ["#1d4ed8", "#0e2136", "#0f766e", "#b45309", "#7c3aed", "#be123c"];

    chart.setOption({
      tooltip: {
        trigger: "axis",
        backgroundColor: "#0e2136",
        borderColor: "#0e2136",
        textStyle: { color: "#ffffff", fontSize: 12 },
      },
      legend: {
        bottom: 0,
        type: "scroll",
        textStyle: { color: INK, fontSize: 11 },
      },
      grid: { left: 46, right: 16, top: 18, bottom: 44 },
      xAxis: {
        type: "category",
        data: years,
        axisLabel: { color: INK, fontSize: 11 },
        axisLine: { lineStyle: { color: AXIS_LINE } },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: INK, fontSize: 11, formatter: fmtAxis },
        splitLine: { lineStyle: { color: GRID_LINE, type: "dashed" } },
      },
      series: seriesList.map((s, idx) => ({
        name: s.name,
        type: "line",
        smooth: 0.2,
        symbolSize: 6,
        data: s.values,
        lineStyle: { width: 2.2, color: palette[idx % palette.length] },
        itemStyle: { color: palette[idx % palette.length] },
      })),
    }, true);
  }

  function renderTerritoryNaturesChart(rows) {
    const chart = getChart("chart-territory-natures");
    if (!chart) return;
    const items = [...(rows || [])].reverse();
    const labels = items.map((r) => titleCase(r.Natureza));

    chart.setOption({
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: "#0e2136",
        borderColor: "#0e2136",
        textStyle: { color: "#ffffff", fontSize: 12 },
        valueFormatter: (v) => `${Number(v || 0).toFixed(1).replace(".", ",")}%`,
      },
      legend: {
        bottom: 0,
        textStyle: { color: INK, fontSize: 11 },
      },
      grid: { left: 150, right: 20, top: 14, bottom: 40 },
      xAxis: {
        type: "value",
        axisLabel: { color: INK, fontSize: 11, formatter: (v) => `${v}%` },
        splitLine: { lineStyle: { color: GRID_LINE, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        data: labels,
        axisLabel: { color: INK, fontSize: 11, width: 140, overflow: "truncate" },
        axisLine: { lineStyle: { color: AXIS_LINE } },
      },
      series: [
        {
          name: "Capital (Manaus)",
          type: "bar",
          data: items.map((r) => r.Capital_Pct),
          itemStyle: { color: PLUM, borderRadius: [0, 3, 3, 0] },
          barMaxWidth: 12,
        },
        {
          name: "Interior",
          type: "bar",
          data: items.map((r) => r.Interior_Pct),
          itemStyle: { color: ACCENT, borderRadius: [0, 3, 3, 0] },
          barMaxWidth: 12,
        },
      ],
    }, true);

    chart.off("click");
    chart.on("click", (params) => {
      const item = items[params.dataIndex];
      if (item) toggleCrossFilter("natures", item.Natureza);
    });
  }

  const CONS_NATURES = [
    "Lesão corporal",
    "Estupro de vulnerável",
    "Maus-tratos",
    "Importunação sexual",
    "Estupro",
    "Corrupção de menores",
  ];

  function renderAgeChart(rows) {
    const dom = document.getElementById("chart-age");
    if (!dom || dom.offsetParent === null) return;
    const chart = getChart("chart-age");
    const list = rows || [];
    const labels = list.map((r) => r.Faixa);
    const active = new Set(state.age.map(normMun));

    chart.setOption({
      grid: { left: 48, right: 16, top: 20, bottom: 32, containLabel: true },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: "#0e2136",
        borderColor: "#0e2136",
        textStyle: { color: "#ffffff", fontSize: 12 },
      },
      xAxis: {
        type: "category",
        data: labels,
        axisLabel: { color: INK, fontSize: 11 },
        axisLine: { lineStyle: { color: AXIS_LINE } },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: INK, fontSize: 11, formatter: fmtAxis },
        splitLine: { lineStyle: { color: GRID_LINE, type: "dashed" } },
      },
      series: [{
        type: "bar",
        barMaxWidth: 42,
        data: list.map((r) => ({
          value: Number(r.Registros || 0),
          itemStyle: {
            color: active.size === 0 || active.has(normMun(r.Faixa)) ? ACCENT : "#cbd5e1",
            borderRadius: [4, 4, 0, 0],
          },
        })),
      }],
    }, true);

    chart.off("click");
    chart.on("click", (params) => {
      const item = list[params.dataIndex];
      if (item) toggleCrossFilter("age", item.Faixa);
    });
  }

  function renderConsolidatedChart(rows, selectedYear = "2025", natKey = "Total de registros") {
    const dom = document.getElementById("chart-consolidated");
    if (!dom || dom.offsetParent === null) return;
    const chart = getChart("chart-consolidated");
    const sorted = [...rows].sort((a, b) => Number(a.Ano) - Number(b.Ano));
    const years = sorted.map((r) => String(r.Ano));
    const totals = sorted.map((r) => Number(r[natKey] || 0));

    chart.setOption({
      grid: { left: 52, right: 20, top: 34, bottom: 36, containLabel: true },
      tooltip: {
        trigger: "axis",
        backgroundColor: PLUM,
        textStyle: { color: "#fff" },
        valueFormatter: (v) => fmtInt(v),
      },
      xAxis: {
        type: "category",
        data: years,
        axisLine: { lineStyle: { color: AXIS_LINE } },
        axisLabel: { color: INK, fontWeight: 600 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: GRID_LINE } },
        axisLabel: { color: INK, formatter: fmtAxis },
      },
      series: [
        {
          name: natKey,
          type: "bar",
          barMaxWidth: 56,
          data: totals.map((v, i) => ({
            value: v,
            itemStyle: { color: years[i] === String(selectedYear) ? ACCENT : PLUM, borderRadius: [6, 6, 0, 0] },
          })),
          label: {
            show: true,
            position: "top",
            color: INK,
            fontWeight: 700,
            formatter: (p) => fmtInt(p.value),
          },
        },
      ],
    }, true);
    chart.resize();
  }

  function renderTables(muns, consolidated) {
    const tbMuni = document.querySelector("#table-muni tbody");
    tbMuni.innerHTML = muns
      .map(
        (r) =>
          `<tr><td>${r.Municipio}</td><td>${r.Regiao}</td><td class="num">${fmtInt(r.Registros)}</td></tr>`
      )
      .join("");

    const sortedCons = [...consolidated].sort((a, b) => Number(b.Ano) - Number(a.Ano));
    const tbCons = document.querySelector("#table-consolidated tbody");
    tbCons.innerHTML = sortedCons
      .map(
        (r) =>
          `<tr data-year="${r.Ano}"><td>${r.Ano}</td>${CONS_NATURES.map(
            (n) => `<td class="num">${fmtInt(r[n])}</td>`
          ).join("")}<td class="num"><strong>${fmtInt(r["Total de registros"])}</strong></td></tr>`
      )
      .join("");
  }

  function renderConsolidatedSummary(rows) {
    state.consolidatedRows = rows;
    const natSel = document.getElementById("cons-nature");
    if (natSel && natSel.options.length <= 1) {
      CONS_NATURES.forEach((n) => {
        const opt = document.createElement("option");
        opt.value = n;
        opt.textContent = n;
        natSel.appendChild(opt);
      });
    }
    updateConsolidatedView();
  }

  function updateConsolidatedView() {
    const rows = state.consolidatedRows || [];
    if (!rows.length) return;
    const year = document.getElementById("cons-year").value || "2025";
    const nat = document.getElementById("cons-nature").value || "__ALL__";
    const natKey = nat === "__ALL__" ? "Total de registros" : nat;
    const prevYear = String(Number(year) - 1);

    const curRow = rows.find((r) => String(r.Ano) === String(year));
    const prevRow = rows.find((r) => String(r.Ano) === prevYear);
    const totalCur = curRow ? Number(curRow[natKey] || 0) : 0;
    const totalPrev = prevRow ? Number(prevRow[natKey] || 0) : 0;

    document.getElementById("cons-label-year").textContent =
      nat === "__ALL__" ? `Total em ${year}` : `${nat} em ${year}`;
    document.getElementById("cons-2025").textContent = fmtInt(totalCur);

    if (prevRow && totalPrev > 0) {
      const diff = totalCur - totalPrev;
      const pct = (diff / totalPrev) * 100;
      const sign = diff >= 0 ? "+" : "";
      document.getElementById("cons-label-delta").textContent = `Variação ${year} vs ${prevYear}`;
      document.getElementById("cons-delta").textContent = `${sign}${pct.toFixed(1).replace(".", ",")}%`;
      document.getElementById("cons-delta-note").textContent = `De ${fmtInt(totalPrev)} para ${fmtInt(totalCur)}`;
    } else {
      document.getElementById("cons-label-delta").textContent = "Variação anual";
      document.getElementById("cons-delta").textContent = "—";
      document.getElementById("cons-delta-note").textContent = "Primeiro ano completo da base (2022).";
    }

    renderConsolidatedChart(rows, year, natKey);
    renderTimeline(rows, year);
    document.getElementById("cons-bars-title").textContent = `Composição por natureza em ${year}`;
    const consBarRows = CONS_NATURES.map((n) => ({
      Natureza: n,
      Registros: curRow ? Number(curRow[n] || 0) : 0,
    })).sort((a, b) => b.Registros - a.Registros);
    const totalYearAll = curRow ? Number(curRow["Total de registros"] || 1) : 1;
    renderBars("bars-consolidated", consBarRows, "Natureza", "Registros", totalYearAll, false);

    document.querySelectorAll("#table-consolidated tbody tr").forEach((tr) => {
      tr.classList.toggle("row-selected", tr.dataset.year === String(year));
    });
  }

  function renderColumnAreaChart(id, labels, values, activeList) {
    const dom = document.getElementById(id);
    if (!dom || dom.offsetParent === null) return;
    const chart = getChart(id);
    const activeSet = new Set((activeList || []).map(normMun));

    chart.setOption({
      animationDuration: 300,
      grid: { left: 60, right: 20, top: 34, bottom: 36, containLabel: true },
      tooltip: {
        trigger: "axis",
        backgroundColor: PLUM,
        textStyle: { color: "#fff" },
        valueFormatter: (v) => fmtInt(v),
      },
      xAxis: {
        type: "category",
        boundaryGap: true,
        data: labels,
        axisLine: { lineStyle: { color: AXIS_LINE } },
        axisLabel: { color: INK, fontSize: 12, fontWeight: 600, interval: 0 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: GRID_LINE } },
        axisLabel: { color: INK, fontSize: 12, formatter: fmtAxis },
      },
      series: [
        {
          name: "Vítimas por natureza",
          type: "line",
          smooth: 0.25,
          symbolSize: 9,
          data: values.map((v, i) => ({
            value: v,
            itemStyle: {
              color: activeSet.size === 0 || activeSet.has(normMun(labels[i])) ? ACCENT : "#64748b",
            },
          })),
          lineStyle: { color: PLUM, width: 3 },
          areaStyle: { color: "rgba(14, 33, 54, 0.14)" },
          label: {
            show: true,
            position: "top",
            color: INK,
            fontWeight: 700,
            formatter: (p) => fmtInt(p.value),
          },
        },
      ],
    }, true);
    chart.resize();
  }

  function renderShiftsChart(rows) {
    const order = ["Madrugada", "Manhã", "Tarde", "Noite"];
    const map = new Map((rows || []).map((r) => [r.Turno, Number(r.Registros || 0)]));
    renderColumnAreaChart(
      "chart-shifts",
      order,
      order.map((k) => map.get(k) || 0),
      state.shift
    );
  }

  function renderWeekdaysChart(rows) {
    const order = [
      { raw: "Domingo", label: "Domingo" },
      { raw: "Segunda-feira", label: "Segunda" },
      { raw: "Terça-feira", label: "Terça" },
      { raw: "Quarta-feira", label: "Quarta" },
      { raw: "Quinta-feira", label: "Quinta" },
      { raw: "Sexta-feira", label: "Sexta" },
      { raw: "Sábado", label: "Sábado" },
    ];
    const map = new Map((rows || []).map((r) => [r.Dia, Number(r.Registros || 0)]));
    renderColumnAreaChart(
      "chart-weekdays",
      order.map((o) => o.label),
      order.map((o) => map.get(o.raw) || 0),
      state.weekday
    );
  }

  function renderVisibleCharts() {
    const data = state.lastData;
    if (!data) return;
    requestAnimationFrame(() => {
      if (document.getElementById("mode-consolidated").classList.contains("active")) {
        updateConsolidatedView();
      } else {
        if (document.getElementById("tab-overview").classList.contains("active")) {
          renderMonthlyChart(data.monthly);
          renderYearsChart(data.years);
          state.charts["chart-monthly"]?.resize();
          state.charts["chart-years"]?.resize();
        }
        if (document.getElementById("tab-profile").classList.contains("active")) {
          renderAgeChart(data.age);
          state.charts["chart-age"]?.resize();
        }
        if (document.getElementById("tab-dynamics").classList.contains("active")) {
          renderHeatmapChart(data.heatmap);
          renderShiftsChart(data.shifts);
          renderWeekdaysChart(data.weekdays);
          state.charts["chart-heatmap"]?.resize();
          state.charts["chart-shifts"]?.resize();
          state.charts["chart-weekdays"]?.resize();
        }
        if (document.getElementById("tab-territory").classList.contains("active")) {
          renderRegionInfographic(data);
          renderRegionYearsChart(data.region_years);
          renderTerritoryNaturesChart(data.territory_natures);
          state.charts["chart-region-years"]?.resize();
          state.charts["chart-territory-natures"]?.resize();
        }
      }
    });
  }

  /* ---------- Infográficos (ponte narrativa) ---------- */
  const igState = {
    flowStep: 0,
    anatomyStep: 0,
    timelineYear: null,
    profileStep: 0,
    dynamicsStep: 0,
    territoryStep: 0,
    methodStep: 0,
    regionName: null,
  };
  const IG_MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const titleCase = (s) => {
    const t = String(s || "").trim();
    if (!t) return "—";
    return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  };

  // cls: "bad" (aumento de vítimas), "good" (redução) ou "neutral"
  function deltaInfo(cur, prev, worseIfUp = true) {
    if (!prev) return { txt: "—", abs: "—", cls: "neutral", diff: 0 };
    const diff = cur - prev;
    const pct = (diff / prev) * 100;
    const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
    let cls = "neutral";
    if (diff !== 0 && worseIfUp !== null) cls = (diff > 0) === worseIfUp ? "bad" : "good";
    return {
      txt: `${sign}${Math.abs(pct).toFixed(1).replace(".", ",")}%`,
      abs: `${sign}${fmtInt(Math.abs(diff))}`,
      cls,
      diff,
    };
  }

  function monthsLabel(list) {
    const idx = (list || []).map((m) => IG_MONTHS.indexOf(m)).filter((i) => i >= 0).sort((a, b) => a - b);
    if (!idx.length) return "Sem meses";
    const consecutive = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
    if (consecutive && idx.length > 1) {
      return `${IG_MONTHS[idx[0]].toLowerCase()} a ${IG_MONTHS[idx[idx.length - 1]].toLowerCase()}`;
    }
    return idx.map((i) => IG_MONTHS[i].toLowerCase()).join(", ");
  }

  function renderInfographics(data) {
    renderFlow(data.kpis);
    renderAnatomy(data);
    renderProfileInfographic(data);
    renderDynamicsInfographic(data);
    renderMethodInfographic();
  }

  function renderProfileInfographic(data) {
    const box = document.getElementById("ig-profile-cards");
    const detail = document.getElementById("ig-profile-detail");
    if (!box) return;
    const k = data.kpis;
    const informed = (arr, key) => (arr || []).filter((r) => !/n[aã]o informado/i.test(String(r[key] || "")));
    const pctOf = (n, base) => fmtPct(base ? (n / base) * 100 : 0);

    const children = (data.age || [])
      .filter((r) => r.Faixa === "0 a 5 anos" || r.Faixa === "6 a 11 anos")
      .reduce((s, r) => s + Number(r.Registros || 0), 0);
    const adolescents = (data.age || [])
      .filter((r) => r.Faixa === "12 a 14 anos" || r.Faixa === "15 a 17 anos")
      .reduce((s, r) => s + Number(r.Registros || 0), 0);
    const fem = (data.sex || []).find((r) => /fem/i.test(String(r.Sexo || "")));
    const femN = fem ? Number(fem.Registros || 0) : 0;
    const raceTop = informed(data.race, "Raca")[0];
    const compList = (data.completeness || []).filter((r) => !/vínculo/i.test(r.Campo));
    const avgComp = compList.length
      ? compList.reduce((s, r) => s + Number(r.Preenchimento || 0), 0) / compList.length
      : 0;

    const cards = [
      {
        kicker: "Adolescentes (12–17 anos)",
        value: fmtInt(adolescents),
        sub: `${pctOf(adolescents, k.total_women)} das vítimas`,
        detail: `<strong>Faixa predominante.</strong> Adolescentes de 12 a 17 anos somam ${fmtInt(adolescents)} vítimas únicas (${pctOf(adolescents, k.total_women)} do recorte).`,
      },
      {
        kicker: "Crianças (0–11 anos)",
        value: fmtInt(children),
        sub: `${pctOf(children, k.total_women)} das vítimas`,
        detail: `<strong>Primeira infância e infância.</strong> ${fmtInt(children)} vítimas têm entre 0 e 11 anos (${pctOf(children, k.total_women)} do recorte).`,
      },
      {
        kicker: "Sexo feminino",
        value: fmtInt(femN),
        sub: `${pctOf(femN, k.total_women)} do total`,
        detail: `<strong>Distribuição por sexo.</strong> Meninas e adolescentes do sexo feminino somam ${fmtInt(femN)} vítimas (${pctOf(femN, k.total_women)}).`,
      },
      {
        kicker: "Completude média",
        value: fmtPct(avgComp),
        sub: raceTop ? `Raça predominante: ${titleCase(raceTop.Raca)}` : "nos campos demográficos",
        detail: `<strong>Qualidade do preenchimento.</strong> Média de ${fmtPct(avgComp)} de preenchimento válido nos campos sociodemográficos e operacionais (excluindo vínculo).`,
      },
    ];

    box.innerHTML = cards
      .map((c, i) => {
        const on = i === igState.profileStep;
        return `
          <button type="button" class="ig-marker${on ? " is-active" : ""}" data-step="${i}" aria-pressed="${on}">
            <span class="ig-marker-num">${i + 1}</span>
            <span class="ig-marker-body">
              <span class="ig-marker-kicker">${c.kicker}</span>
              <span class="ig-marker-value">${esc(c.value)}</span>
              <span class="ig-marker-sub">${c.sub}</span>
            </span>
          </button>`;
      })
      .join("");
    detail.innerHTML = cards[igState.profileStep].detail;
    box.querySelectorAll(".ig-marker").forEach((b) =>
      b.addEventListener("click", () => {
        igState.profileStep = Number(b.dataset.step);
        renderProfileInfographic(data);
      })
    );
  }

  function renderDynamicsInfographic(data) {
    const box = document.getElementById("ig-dynamics-cards");
    const detail = document.getElementById("ig-dynamics-detail");
    if (!box) return;
    const base = data.kpis.total_by_nature || 1;
    const shiftsOrder = [
      { key: "Madrugada", hours: "00h00 a 05h59" },
      { key: "Manhã", hours: "06h00 a 11h59" },
      { key: "Tarde", hours: "12h00 a 17h59" },
      { key: "Noite", hours: "18h00 a 23h59" },
    ];
    const lookup = new Map((data.shifts || []).map((s) => [s.Turno, Number(s.Registros || 0)]));
    const cards = shiftsOrder.map((s) => {
      const val = lookup.get(s.key) || 0;
      const pctNum = (val / base) * 100;
      return {
        kicker: s.hours,
        value: s.key,
        pctNum,
        sub: `${fmtInt(val)} · ${fmtPct(pctNum)}`,
        detail: `<strong>Turno ${s.key.toLowerCase()} (${s.hours}).</strong> Concentra ${fmtInt(val)} vítimas por natureza (${fmtPct(pctNum)} do total no recorte).`,
      };
    });

    box.innerHTML = cards
      .map((c, i) => {
        const on = i === igState.dynamicsStep;
        return `
          <button type="button" class="ig-marker${on ? " is-active" : ""}" data-step="${i}" aria-pressed="${on}">
            <span class="ig-marker-num">${i + 1}</span>
            <span class="ig-marker-body">
              <span class="ig-marker-kicker">${c.kicker}</span>
              <span class="ig-marker-value">${c.value}</span>
              <span class="ig-marker-sub">${c.sub}</span>
              <span class="ig-meter-track"><span class="ig-meter-fill" style="width:${c.pctNum.toFixed(1)}%"></span></span>
            </span>
          </button>`;
      })
      .join("");
    detail.innerHTML = cards[igState.dynamicsStep].detail;
    box.querySelectorAll(".ig-marker").forEach((b) =>
      b.addEventListener("click", () => {
        igState.dynamicsStep = Number(b.dataset.step);
        renderDynamicsInfographic(data);
      })
    );
  }

  function renderMethodInfographic() {
    const box = document.getElementById("ig-method-cards");
    const detail = document.getElementById("ig-method-detail");
    if (!box) return;
    const steps = [
      {
        kicker: "Etapa 1",
        value: "Registro PPE",
        sub: "Boletim de ocorrência",
        detail: "<strong>Origem dos registros.</strong> Os dados partem dos boletins de ocorrência registrados nas delegacias do Amazonas via Sinesp PPE.",
      },
      {
        kicker: "Etapa 2",
        value: "Filtros legais",
        sub: "0–17 anos · Consumados",
        detail: "<strong>Seleção rigorosa.</strong> Considera apenas vítimas humanas com menos de 18 anos na data do registro e fatos consumados (excluindo mortes violentas criminosas).",
      },
      {
        kicker: "Etapa 3",
        value: "Deduplicação",
        sub: "Vítima vs Natureza",
        detail: "<strong>Duas unidades de contagem.</strong> Separa o identificador único da vítima (ID da vítima, data mais recente no perfil) do vínculo vítima-natureza.",
      },
      {
        kicker: "Etapa 4",
        value: "LGPD",
        sub: "Base anonimizada",
        detail: "<strong>Proteção de dados pessoais.</strong> Códigos anonimizados sem nomes, documentos, relatos, endereços exatos ou números de boletim.",
      },
    ];

    box.innerHTML = steps
      .map((s, i) => {
        const on = i === igState.methodStep;
        return `
          <button type="button" class="ig-marker${on ? " is-active" : ""}" data-step="${i}" aria-pressed="${on}">
            <span class="ig-marker-num">${i + 1}</span>
            <span class="ig-marker-body">
              <span class="ig-marker-kicker">${s.kicker}</span>
              <span class="ig-marker-value">${s.value}</span>
              <span class="ig-marker-sub">${s.sub}</span>
            </span>
          </button>`;
      })
      .join("");
    detail.innerHTML = steps[igState.methodStep].detail;
    box.querySelectorAll(".ig-marker").forEach((b) =>
      b.addEventListener("click", () => {
        igState.methodStep = Number(b.dataset.step);
        renderMethodInfographic();
      })
    );
  }

  function renderFlow(k) {
    const box = document.getElementById("ig-flow");
    const detail = document.getElementById("ig-flow-detail");
    if (!box) return;
    const ratio = String(Number(k.ratio_per_woman || 0).toFixed(2)).replace(".", ",");
    const steps = [
      {
        value: fmtInt(k.total_women),
        label: "vítimas únicas (0–17 anos)",
        title: "Vítimas identificadas",
        detail:
          "Cada criança ou adolescente conta uma única vez no recorte, mesmo que tenha sido vítima de mais de uma natureza, em meses diferentes ou em mais de um município. É o número principal do painel.",
      },
      {
        value: ratio,
        label: "naturezas por vítima, em média",
        title: "Acúmulo de naturezas",
        detail:
          "Uma mesma vítima pode ter registros de ameaça, lesão corporal ou outros crimes no mesmo período. Esta média mostra quantas naturezas diferentes cada vítima acumulou no recorte.",
      },
      {
        value: fmtInt(k.total_by_nature),
        label: "vínculos vítima-natureza",
        title: "Vítimas por natureza",
        detail:
          "É a base dos gráficos por natureza, local, delegacia, dia e turno: a vítima conta uma vez em cada natureza registrada. Por isso, somar naturezas, meses ou municípios dá mais que o total de vítimas.",
      },
    ];
    box.innerHTML = steps
      .map((s, i) => {
        const on = i === igState.flowStep;
        return `
          <button type="button" class="ig-step${on ? " is-active" : ""}" data-step="${i}" aria-pressed="${on}">
            <span class="ig-step-num">Etapa ${i + 1}</span>
            <span class="ig-step-value">${s.value}</span>
            <span class="ig-step-label">${s.label}</span>
          </button>`;
      })
      .join("");
    const cur = steps[igState.flowStep];
    detail.innerHTML = `<strong>${cur.title}.</strong> ${cur.detail}`;
    box.querySelectorAll(".ig-step").forEach((b) =>
      b.addEventListener("click", () => {
        igState.flowStep = Number(b.dataset.step);
        renderFlow(k);
      })
    );
  }

  function renderComparison(c) {
    const box = document.getElementById("ig-compare");
    const title = document.getElementById("ig-compare-title");
    const note = document.getElementById("ig-compare-note");
    if (!box) return;
    if (!c || !c.current || !c.previous) {
      title.textContent = "Comparação com o ano anterior";
      box.innerHTML = '<p class="ig-empty">Sem ano anterior comparável no recorte. Selecione 2023 ou um ano posterior.</p>';
      note.textContent = "A comparação usa sempre os mesmos meses nos dois anos.";
      return;
    }
    const cur = c.current;
    const prev = c.previous;
    title.textContent = `${cur.year} vs ${prev.year}`;
    const rows = [
      ["Vítimas identificadas", prev.women, cur.women, true],
      ["Vítimas por natureza", prev.by_nature, cur.by_nature, true],
      ["Municípios com registros", prev.muns, cur.muns, null],
    ];
    const head = `<div class="ig-ch">Indicador</div><div class="ig-ch num">${prev.year}</div><div class="ig-ch num">${cur.year}</div><div class="ig-ch num">Variação</div>`;
    const body = rows
      .map(([label, p, cu, worse]) => {
        const d = deltaInfo(cu, p, worse);
        return `<div>${label}</div><div class="num">${fmtInt(p)}</div><div class="num ig-cur">${fmtInt(cu)}</div><div class="num ig-delta ${d.cls}">${d.txt}</div>`;
      })
      .join("");
    const topList = (arr) =>
      arr && arr.length
        ? `<ol>${arr.map((t) => `<li><span>${esc(titleCase(t.Natureza))}</span><span class="ig-muted">${fmtInt(t.n)}</span></li>`).join("")}</ol>`
        : '<p class="ig-empty">Sem registros.</p>';
    box.innerHTML = `
      <div class="ig-compare-table">${head}${body}</div>
      <div class="ig-top">
        <div><h3>Principais naturezas · ${prev.year}</h3>${topList(prev.top_natures)}</div>
        <div><h3>Principais naturezas · ${cur.year}</h3>${topList(cur.top_natures)}</div>
      </div>`;
    note.textContent = `Mesmos meses nos dois anos: ${monthsLabel(c.months)}. Vermelho indica aumento de vítimas.`;
  }

  function renderAnatomy(data) {
    const box = document.getElementById("ig-anatomy");
    const detail = document.getElementById("ig-anatomy-detail");
    if (!box) return;
    const k = data.kpis;
    const informed = (arr, key) => (arr || []).filter((r) => !/n[aã]o informado/i.test(String(r[key] || "")));
    const pctOf = (n, base) => fmtPct(base ? (n / base) * 100 : 0);

    const loc = informed(data.locations, "Local")[0];
    let peak = null;
    (data.heatmap || []).forEach((r) => {
      Object.keys(r).forEach((d) => {
        if (d === "Turno") return;
        const v = Number(r[d] || 0);
        if (!peak || v > peak.v) peak = { turno: r.Turno, dia: d, v };
      });
    });
    const day = (data.weekdays || [])[0];
    const ageTop = [...informed(data.age, "Faixa")].sort((a, b) => b.Registros - a.Registros)[0];
    const childrenN = (data.age || [])
      .filter((r) => r.Faixa === "0 a 5 anos" || r.Faixa === "6 a 11 anos")
      .reduce((s, r) => s + Number(r.Registros || 0), 0);
    const rel = informed(data.relationships, "Vinculo")[0];
    const relTotal = Number(k.relationship_filled_n || 0);
    const empty = "Sem registros para os filtros selecionados.";

    const markers = [
      {
        kicker: "Onde",
        value: loc ? titleCase(loc.Local) : "—",
        sub: loc ? `${fmtInt(loc.Registros)} · ${pctOf(loc.Registros, k.total_by_nature)}` : "—",
        detail: loc
          ? `<strong>Local predominante.</strong> ${esc(titleCase(loc.Local))} concentra ${fmtInt(loc.Registros)} registros, ${pctOf(loc.Registros, k.total_by_nature)} das vítimas por natureza do recorte. O local é o informado no boletim, não o endereço da vítima.`
          : empty,
      },
      {
        kicker: "Quando",
        value: peak ? `${peak.dia} · ${peak.turno}` : "—",
        sub: peak ? `${fmtInt(peak.v)} registros no pico` : "—",
        detail: peak
          ? `<strong>Dia e turno de pico.</strong> A combinação com mais registros é ${esc(peak.dia).toLowerCase()} no turno da ${esc(peak.turno).toLowerCase()}, com ${fmtInt(peak.v)} registros.${day ? ` Considerando o dia inteiro, ${esc(day.Dia).toLowerCase()} lidera com ${fmtInt(day.Registros)}.` : ""}`
          : empty,
      },
      {
        kicker: "Quem",
        value: ageTop ? ageTop.Faixa : "—",
        sub: ageTop ? `${fmtInt(ageTop.Registros)} · ${pctOf(ageTop.Registros, k.total_women)}` : "—",
        detail: ageTop
          ? `<strong>Faixa etária mais frequente.</strong> ${esc(ageTop.Faixa)} reúne ${fmtInt(ageTop.Registros)} vítimas, ${pctOf(ageTop.Registros, k.total_women)} do total. Crianças de 0 a 11 anos somam ${fmtInt(childrenN)} casos (${pctOf(childrenN, k.total_women)}).`
          : empty,
      },
      {
        kicker: "Entre quem",
        value: rel ? titleCase(rel.Vinculo) : "—",
        sub: rel ? `${fmtInt(rel.Registros)} · ${pctOf(rel.Registros, relTotal)} dos informados` : "—",
        detail: rel
          ? `<strong>Vínculo mais informado.</strong> ${esc(titleCase(rel.Vinculo))} aparece em ${fmtInt(rel.Registros)} registros, ${pctOf(rel.Registros, relTotal)} dos vínculos preenchidos. Atenção: o campo só está preenchido em ${fmtPct(k.relationship_fill_pct)} dos registros, então esta leitura vale apenas para a parte informada.`
          : empty,
      },
    ];

    box.innerHTML = markers
      .map((m, i) => {
        const on = i === igState.anatomyStep;
        return `
          <button type="button" class="ig-marker${on ? " is-active" : ""}" data-step="${i}" aria-pressed="${on}">
            <span class="ig-marker-num">${i + 1}</span>
            <span class="ig-marker-body">
              <span class="ig-marker-kicker">${m.kicker}</span>
              <span class="ig-marker-value">${esc(m.value)}</span>
              <span class="ig-marker-sub">${m.sub}</span>
            </span>
          </button>`;
      })
      .join("");
    detail.innerHTML = markers[igState.anatomyStep].detail;
    box.querySelectorAll(".ig-marker").forEach((b) =>
      b.addEventListener("click", () => {
        igState.anatomyStep = Number(b.dataset.step);
        renderAnatomy(data);
      })
    );
  }

  function renderTimeline(rows, selectedYear) {
    const box = document.getElementById("ig-timeline");
    const detail = document.getElementById("ig-timeline-detail");
    if (!box) return;
    const sorted = [...rows].sort((a, b) => Number(a.Ano) - Number(b.Ano));
    const nodes = sorted.map((r, i) => ({
      year: String(r.Ano),
      total: Number(r["Total de registros"] || 0),
      prev: i > 0 ? Number(sorted[i - 1]["Total de registros"] || 0) : null,
      partial: false,
    }));
    const p = state.partialYear;
    if (p && p.total) {
      nodes.push({ year: String(p.year), total: p.total, prev: p.prev_same_months, partial: true, months: p.months_label });
    }
    const activeYear = String(igState.timelineYear || selectedYear);

    box.innerHTML = nodes
      .map((n) => {
        const d = n.prev ? deltaInfo(n.total, n.prev, true) : null;
        const on = n.year === activeYear;
        const deltaTxt = d ? `${d.txt} vs ${Number(n.year) - 1}` : "início da série";
        return `
          <li>
            <button type="button" class="ig-tl-node${on ? " is-active" : ""}${n.partial ? " is-partial" : ""}" data-year="${n.year}" data-partial="${n.partial}" aria-pressed="${on}">
              <span class="ig-tl-dot" aria-hidden="true"></span>
              <span class="ig-tl-year">${n.year}</span>
              <span class="ig-tl-value">${fmtInt(n.total)}</span>
              <span class="ig-tl-delta ${d ? d.cls : "neutral"}">${deltaTxt}</span>
              ${n.partial ? `<span class="ig-tl-tag">parcial · ${n.months}</span>` : ""}
            </button>
          </li>`;
      })
      .join("");

    const sel = nodes.find((n) => n.year === activeYear) || nodes[nodes.length - 1];
    if (sel) {
      const d = sel.prev ? deltaInfo(sel.total, sel.prev, true) : null;
      const prevYear = Number(sel.year) - 1;
      if (sel.partial) {
        detail.innerHTML = `<strong>${sel.year} (parcial, ${sel.months}).</strong> ${fmtInt(sel.total)} vítimas por natureza. Nos mesmos meses de ${prevYear} foram ${fmtInt(sel.prev)}, variação de ${d.txt} (${d.abs}). Não compare este valor com o total anual de ${prevYear}.`;
      } else if (d) {
        detail.innerHTML = `<strong>${sel.year}.</strong> ${fmtInt(sel.total)} vítimas por natureza no ano completo, ${d.txt} em relação a ${prevYear} (${d.abs}).`;
      } else {
        detail.innerHTML = `<strong>${sel.year}.</strong> ${fmtInt(sel.total)} vítimas por natureza. Primeiro ano completo da base, sem ano anterior para comparar.`;
      }
    }

    box.querySelectorAll(".ig-tl-node").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.dataset.partial === "true") {
          igState.timelineYear = b.dataset.year;
          renderTimeline(rows, selectedYear);
        } else {
          igState.timelineYear = null;
          document.getElementById("cons-year").value = b.dataset.year;
          updateConsolidatedView();
        }
      })
    );
  }

  async function loadSnapshot() {
    const shell = document.getElementById("page-shell");
    shell.classList.add("is-loading");
    try {
      const res = await fetch(`/api/snapshot?${buildQuery()}`);
      const data = await res.json();
      state.lastData = data;
      state.partialYear = data.partial_year;
      const k = data.kpis;

      document.getElementById("kpi-women").textContent = fmtInt(k.total_women);
      document.getElementById("kpi-nature").textContent = fmtInt(k.total_by_nature);
      document.getElementById("kpi-ratio-note").textContent =
        `Indicador complementar (média de ${String(k.ratio_per_woman.toFixed(2)).replace(".", ",")} naturezas por vítima).`;

      const deltaEl = document.getElementById("kpi-delta");
      const deltaShort = String(k.delta_pct_str || "—").replace(/\s*vs\s*\d{4}/i, "").trim();
      deltaEl.textContent = deltaShort || "—";
      deltaEl.classList.remove("stat-alert", "stat-ok");
      if (deltaShort.startsWith("+")) deltaEl.classList.add("stat-alert");
      else if (deltaShort.startsWith("-")) deltaEl.classList.add("stat-ok");

      document.getElementById("kpi-delta-note").textContent = k.delta_abs_str;
      document.getElementById("kpi-mun").textContent = fmtInt(k.mun_count);

      renderInfographics(data);
      document.getElementById("rel-footnote").textContent =
        `O campo de vínculo possui preenchimento em ${fmtPct(k.relationship_fill_pct)} dos registros (${fmtInt(k.relationship_filled_n)} vínculos informados). O gráfico exibe apenas os vínculos preenchidos.`;

      renderMonthlyChart(data.monthly);
      renderYearsChart(data.years);
      renderBars("bars-natures", data.natures, "Natureza", "Registros", k.total_women, false, false, "natures");

      renderAgeChart(data.age);
      renderBars("bars-sex", data.sex, "Sexo", "Registros", k.total_women, false, false, "sex");
      renderBars("bars-race", data.race, "Raca", "Registros", k.total_women, true, false, "race");
      renderBars("bars-education", data.education, "Escolaridade", "Registros", k.total_women, true, false, "education");
      renderBars("bars-domestic", data.domestic, "Marcacao", "Registros", k.total_by_nature, false, false, "domestic");
      renderBars("bars-completeness", data.completeness, "Campo", "Preenchimento", null, true, true);

      renderHeatmapChart(data.heatmap);
      renderBars("bars-locations", data.locations, "Local", "Registros", k.total_by_nature, false, false, "location");
      renderBars("bars-relationships", data.relationships, "Vinculo", "Registros", k.relationship_filled_n || 1, true, false, "relationship");
      renderShiftsChart(data.shifts);
      renderWeekdaysChart(data.weekdays);
      renderBars("bars-stations", data.stations, "Delegacia", "Registros", k.total_by_nature, false, false, "station");
      renderBars("bars-delay", data.delay, "Tempo_Registro", "Registros", k.total_by_nature, true, false, "delay");

      renderRegionInfographic(data);
      renderRegionYearsChart(data.region_years);
      renderTerritoryNaturesChart(data.territory_natures);
      renderManausDetail(data);
      renderKernelManaus(data);

      renderTables(data.municipalities, data.consolidated);
      renderConsolidatedSummary(data.consolidated);
      renderVisibleCharts();
    } finally {
      shell.classList.remove("is-loading");
    }
  }

  function setupInteractions() {
    // Fechar outros dropdowns ao abrir um ou clicar fora
    document.addEventListener("click", (e) => {
      document.querySelectorAll("details.multi[open]").forEach((det) => {
        if (!det.contains(e.target)) det.open = false;
      });
    });

    document.querySelectorAll("[data-search]").forEach((input) => {
      input.addEventListener("input", () => {
        const q = input.value.trim().toLowerCase();
        const targetId = input.dataset.search === "muns" ? "opts-muns" : "opts-natures";
        document.querySelectorAll(`#${targetId} .opt-row`).forEach((row) => {
          row.style.display = row.dataset.label.includes(q) ? "flex" : "none";
        });
      });
    });

    document.querySelectorAll("[data-clear]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.clear;
        state[key] = key === "years" ? ["2026"] : [];
        syncCheckboxes();
        updateSummaries();
        loadSnapshot();
      });
    });

    document.querySelectorAll("[data-all]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.all;
        state[key] = [...state.meta[key]];
        syncCheckboxes();
        updateSummaries();
        loadSnapshot();
      });
    });

    document.getElementById("btn-reset").addEventListener("click", () => {
      state.years = [...state.meta.default_years];
      state.months = [...state.meta.default_months];
      state.muns = [];
      state.natures = [];
      EXTRA_KEYS.forEach((k) => { state[k] = []; });
      syncCheckboxes();
      updateSummaries();
      renderActiveFiltersBar();
      loadSnapshot();
    });

    document.querySelectorAll("[data-manaus-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.manausView = btn.dataset.manausView;
        document.querySelectorAll("[data-manaus-view]").forEach((b) => b.classList.toggle("is-active", b === btn));
        if (state.lastData) renderManausDetail(state.lastData);
      });
    });

    document.querySelectorAll("[data-kernel-radius]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.kernelRadius = Number(btn.dataset.kernelRadius || 300);
        document.querySelectorAll("[data-kernel-radius]").forEach((b) => b.classList.toggle("is-active", b === btn));
        if (state.lastData) renderKernelManaus(state.lastData);
      });
    });

    const expFilteredBtn = document.getElementById("btn-export-filtered");
    if (expFilteredBtn) {
      expFilteredBtn.addEventListener("click", () => {
        window.location.href = `/api/export/filtered.csv?${buildQuery()}`;
      });
    }

    const expMethBtn = document.getElementById("btn-export-methodology");
    if (expMethBtn) {
      expMethBtn.addEventListener("click", () => {
        window.location.href = "/api/export/methodology.txt";
      });
    }

    document.getElementById("cons-year").addEventListener("change", () => {
      igState.timelineYear = null;
      updateConsolidatedView();
    });
    document.getElementById("cons-nature").addEventListener("change", updateConsolidatedView);

    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".mode-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`mode-${btn.dataset.mode}`).classList.add("active");
        renderVisibleCharts();
      });
    });

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
        renderVisibleCharts();
        if (btn.dataset.tab === "territory" && state.lastData) {
          setTimeout(() => renderKernelManaus(state.lastData), 40);
        } else if (state.kernelMap) {
          setTimeout(() => state.kernelMap.invalidateSize(), 60);
        }
      });
    });

    document.getElementById("btn-export-muni").addEventListener("click", () => {
      window.location.href = `/api/export/municipalities.csv?${buildQuery()}`;
    });

    document.getElementById("btn-export-consolidated").addEventListener("click", () => {
      window.location.href = "/api/export/consolidated.csv";
    });

    window.addEventListener("resize", () => {
      Object.values(state.charts).forEach((c) => c.resize());
    });
  }

  function renderManausDetail(data) {
    const md = data?.manaus_detail;
    const kpisEl = document.getElementById("manaus-kpis");
    const covEl = document.getElementById("manaus-coverage-detail");
    if (!md || !kpisEl) return;

    const isDips = state.manausView === "dips";
    const list = isDips ? md.dips : md.bairros;
    kpisEl.innerHTML = `
      <span>Total em Manaus: <strong>${fmtInt(md.total)}</strong></span>
      <span>Cobertura de bairros: <strong>${fmtPct(md.bairros_cov)}</strong> (${fmtInt(md.bairros_ok)})</span>
      <span>Cobertura de DIPs: <strong>${fmtPct(md.dips_cov)}</strong> (${fmtInt(md.dips_ok)})</span>
    `;
    renderBars("bars-manaus-detail", list, "Nome", "Registros", md.total || 1, isDips, false);
    if (covEl) {
      covEl.textContent = `No recorte selecionado, Manaus soma ${fmtInt(md.total)} registros por natureza. O campo de bairro possui preenchimento válido em ${fmtPct(md.bairros_cov)} dos casos (${fmtInt(md.bairros_ok)} registros) e a identificação da unidade policial (DIP/delegacia) alcança ${fmtPct(md.dips_cov)} (${fmtInt(md.dips_ok)} registros).`;
    }
  }

  function renderKernelManaus(data) {
    const md = data?.manaus_detail;
    const badgeEl = document.getElementById("kernel-coverage-badge");
    const canvasWrap = document.getElementById("kernel-canvas-wrap");
    if (!md || !canvasWrap) return;

    if (badgeEl) {
      const modeLabel = md.coord_mode === "gps" ? "coordenadas GPS" : "centroides de bairro";
      badgeEl.textContent = `Cobertura espacial (${modeLabel}): ${fmtPct(md.coord_cov)} (${fmtInt(md.coord_ok)} registros)`;
    }

    const pts = md.kernel_points || [];
    if (!pts.length || typeof L === "undefined") {
      if (state.kernelMap) {
        state.kernelMap.remove();
        state.kernelMap = null;
        state.kernelHeat = null;
        state.kernelMarkers = null;
      }
      canvasWrap.innerHTML = `<div class="kernel-fallback-note">Sem registros georreferenciados em Manaus para o recorte atual.</div>`;
      return;
    }

    if (canvasWrap.offsetParent === null || canvasWrap.clientWidth === 0) {
      return;
    }

    if (!state.kernelMap) {
      canvasWrap.innerHTML = "";
      state.kernelMap = L.map(canvasWrap, { zoomControl: true, scrollWheelZoom: false }).setView([-3.065, -59.988], 12);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 18,
      }).addTo(state.kernelMap);
      state.kernelMarkers = L.layerGroup().addTo(state.kernelMap);
    }

    requestAnimationFrame(() => {
      if (!state.kernelMap) return;
      state.kernelMap.invalidateSize(true);

      if (state.kernelHeat) {
        state.kernelMap.removeLayer(state.kernelHeat);
        state.kernelHeat = null;
      }
      state.kernelMarkers.clearLayers();

      const maxW = Math.max(...pts.map((p) => Number(p.w || 1)), 1);
      const heatPts = pts.map((p) => [p.lat, p.lon, Math.max(0.28, Math.pow(Number(p.w || 1) / maxW, 0.7))]);
      const rad = state.kernelRadius <= 150 ? 26 : state.kernelRadius <= 300 ? 38 : 54;
      const blur = state.kernelRadius <= 150 ? 18 : state.kernelRadius <= 300 ? 26 : 36;

      if (typeof L.heatLayer === "function") {
        state.kernelHeat = L.heatLayer(heatPts, {
          radius: rad,
          blur,
          max: 1.0,
          maxZoom: 12,
          minOpacity: 0.55,
          gradient: { 0.15: "#5eead4", 0.4: "#0f766e", 0.7: "#f97316", 1.0: "#dc2626" },
        }).addTo(state.kernelMap);
      }

      pts.slice(0, 40).forEach((p) => {
        if (!p.nome || p.nome === "Ponto GPS") return;
        L.circleMarker([p.lat, p.lon], {
          radius: 5,
          color: "#0f172a",
          weight: 1.5,
          fillColor: "#ffffff",
          fillOpacity: 0.9,
        })
          .bindTooltip(`<strong>${esc(p.nome)}</strong>${p.zona ? ` (${esc(p.zona)})` : ""}<br/>Registros: <strong>${fmtInt(p.w)}</strong> (${fmtPct(p.pct)})`)
          .addTo(state.kernelMarkers);
      });
    });
  }

  async function init() {
    const backBtn = document.getElementById("btn-back-hub");
    if (backBtn) backBtn.href = `${window.location.protocol}//${window.location.hostname}:5173/`;
    const [metaRes, geoRes] = await Promise.all([fetch("/api/meta"), fetch("/api/geojson")]);
    state.meta = await metaRes.json();
    if (geoRes.ok) {
      const geojson = await geoRes.json();
      prepareAmazonasSvg(geojson);
    }
    state.years = [...state.meta.default_years];
    state.months = [...state.meta.default_months];

    renderOptions("opts-years", state.meta.years, "years");
    renderOptions("opts-months", state.meta.months, "months");
    renderOptions("opts-muns", state.meta.municipalities, "muns");
    renderOptions("opts-natures", state.meta.natures, "natures");

    updateSummaries();
    setupInteractions();
    await loadSnapshot();
  }

  init();
})();
