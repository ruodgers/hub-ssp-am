(() => {
  const EMERALD = "#0b4f3f";
  const TERRACOTTA = "#c85a32";
  const COCAINE_TEAL = "#0f4c5c";
  const INK = "#0f172a";
  const GRID_LINE = "#cbd5e1";
  const AXIS_LINE = "#64748b";

  const EXTRA_KEYS = ["force", "modal", "shift", "weekday"];
  const EXTRA_LABELS = {
    muns: "Município",
    substances: "Substância",
    force: "Unidade",
    modal: "Modal",
    shift: "Turno",
    weekday: "Dia",
  };

  const state = {
    meta: null,
    projectedGeo: [],
    lastData: null,
    years: ["2026"],
    months: [],
    muns: [],
    substances: [],
    force: [],
    modal: [],
    shift: [],
    weekday: [],
    charts: {},
  };

  const igState = {
    timelineYear: null,
    presIdx: 0,
    logIdx: 0,
    regionName: null,
  };

  const fmtKg = (n) => `${Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg`;
  const fmtInt = (n) => Number(n || 0).toLocaleString("pt-BR");
  const fmtPct = (n) => `${Number(n || 0).toFixed(1).replace(".", ",")}%`;
  const fmtAxisKg = (v) => `${Number(v || 0).toLocaleString("pt-BR")} kg`;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const normKey = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toUpperCase();

  function getChart(id) {
    const dom = document.getElementById(id);
    if (!dom) return null;
    if (!state.charts[id]) state.charts[id] = echarts.init(dom);
    return state.charts[id];
  }

  function buildQuery() {
    const p = new URLSearchParams();
    state.years.forEach((y) => p.append("years", y));
    state.months.forEach((m) => p.append("months", m));
    state.muns.forEach((m) => p.append("muns", m));
    state.substances.forEach((s) => p.append("substances", s));
    EXTRA_KEYS.forEach((k) => (state[k] || []).forEach((v) => p.append(k, v)));
    return p.toString();
  }

  function toggleCrossFilter(key, value) {
    const arr = state[key] || [];
    const target = normKey(value);
    const idx = arr.findIndex((v) => normKey(v) === target);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(value);
    state[key] = arr;
    syncCheckboxes();
    updateSummaries();
    renderActiveFiltersBar();
    loadSnapshot();
  }

  function renderActiveFiltersBar() {
    const bar = document.getElementById("active-filters-bar");
    if (!bar) return;
    const keys = ["muns", "substances", ...EXTRA_KEYS];
    const chips = [];
    keys.forEach((k) => {
      (state[k] || []).forEach((val) => {
        chips.push(`<button type="button" class="af-chip" data-af-key="${k}" data-af-val="${esc(val)}">${EXTRA_LABELS[k]}: ${esc(val)} ×</button>`);
      });
    });
    bar.innerHTML = chips.join("");
    bar.querySelectorAll(".af-chip").forEach((b) =>
      b.addEventListener("click", () => toggleCrossFilter(b.dataset.afKey, b.dataset.afVal))
    );
  }

  function renderOptions(containerId, items, key) {
    const box = document.getElementById(containerId);
    if (!box) return;
    box.innerHTML = (items || [])
      .map((item) => {
        const checked = state[key].some((v) => normKey(v) === normKey(item)) ? "checked" : "";
        return `<label class="opt-item"><input type="checkbox" data-key="${key}" value="${esc(item)}" ${checked} /><span>${esc(item)}</span></label>`;
      })
      .join("");
    box.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener("change", () => {
        const val = cb.value;
        if (cb.checked) {
          if (!state[key].includes(val)) state[key].push(val);
        } else {
          state[key] = state[key].filter((v) => normKey(v) !== normKey(val));
        }
        updateSummaries();
        renderActiveFiltersBar();
        loadSnapshot();
      });
    });
  }

  function syncCheckboxes() {
    document.querySelectorAll('#mode-disaggregated input[type="checkbox"]').forEach((cb) => {
      const key = cb.dataset.key;
      cb.checked = (state[key] || []).some((v) => normKey(v) === normKey(cb.value));
    });
  }

  function updateSummaries() {
    const setTxt = (id, txt) => {
      const el = document.querySelector(`#${id} .multi-text`);
      if (el) el.textContent = txt;
    };
    setTxt("filter-years", state.years.length ? state.years.join(", ") : "Todos os anos");
    setTxt("filter-months", state.months.length === 12 ? "Todos (JAN–DEZ)" : `${state.months.length} selecionados`);
    setTxt("filter-muns", state.muns.length ? `${state.muns.length} selecionado(s)` : "Todos os municípios");
    setTxt("filter-substances", state.substances.length ? state.substances.join(", ") : "Maconha e cocaína");
  }

  function renderBars(containerId, rows, labelKey, valKey, pctBase = null, isTerracotta = false, isPctOnly = false, crossKey = null) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!rows || !rows.length) {
      el.innerHTML = '<p class="panel-footnote">Sem registros para o recorte selecionado.</p>';
      return;
    }
    const maxVal = Math.max(...rows.map((r) => Number(r[valKey] || 0)), 1);
    const activeSet = crossKey ? new Set(state[crossKey].map(normKey)) : null;

    el.innerHTML = rows
      .map((r) => {
        const val = Number(r[valKey] || 0);
        const width = Math.max((val / maxVal) * 100, 1.5).toFixed(1);
        const pctStr = isPctOnly ? "" : pctBase ? `<small>${fmtPct((val / Math.max(pctBase, 1)) * 100)}</small>` : "";
        const valLabel = isPctOnly ? fmtPct(val) : fmtKg(val);
        const label = r[labelKey];
        const isSel = activeSet && activeSet.has(normKey(label));
        const cls = crossKey ? `barrow clickable${isSel ? " is-selected" : ""}` : "barrow";
        const dataAttr = crossKey ? `data-cross-key="${crossKey}" data-cross-val="${esc(label)}"` : "";
        return `
          <div class="${cls}" ${dataAttr}>
            <span class="barrow-label">${esc(label)}</span>
            <div class="barrow-track">
              <div class="barrow-fill" style="width:${width}%;background:${isTerracotta ? TERRACOTTA : EMERALD};"></div>
            </div>
            <span class="barrow-val">${valLabel}${pctStr}</span>
          </div>`;
      })
      .join("");

    if (crossKey) {
      el.querySelectorAll(".barrow.clickable").forEach((row) =>
        row.addEventListener("click", () => toggleCrossFilter(row.dataset.crossKey, row.dataset.crossVal))
      );
    }
  }

  function renderConsolidatedView() {
    const allRows = state.lastData?.consolidated_all || [];
    if (!allRows.length) return;
    const scope = document.getElementById("cons-scope").value;
    const rows = scope === "recent" ? allRows.filter((r) => r.Ano >= 2022) : allRows;

    const yearSel = document.getElementById("cons-year");
    if (!yearSel.options.length) {
      [...allRows].sort((a, b) => b.Ano - a.Ano).forEach((r) => {
        const opt = document.createElement("option");
        opt.value = String(r.Ano);
        opt.textContent = String(r.Ano);
        if (r.Ano === 2025) opt.selected = true;
        yearSel.appendChild(opt);
      });
    }

    const selYear = Number(igState.timelineYear || yearSel.value || 2025);
    const cur = allRows.find((r) => r.Ano === selYear) || allRows[allRows.length - 1];
    const prev = allRows.find((r) => r.Ano === cur.Ano - 1);

    document.getElementById("cons-label-year").textContent = `Total oficial em ${cur.Ano}`;
    document.getElementById("cons-total-kg").textContent = fmtKg(cur.Total_Kg);
    document.getElementById("cons-source-note").textContent = `${cur.Publicacao} · ${cur.Indicador}`;

    if (prev && prev.Total_Kg > 0) {
      const diff = cur.Total_Kg - prev.Total_Kg;
      const pct = (diff / prev.Total_Kg) * 100;
      const sign = diff >= 0 ? "+" : "−";
      document.getElementById("cons-delta").textContent = `${sign}${Math.abs(pct).toFixed(1).replace(".", ",")}%`;
      document.getElementById("cons-delta-note").textContent = `${sign}${fmtKg(Math.abs(diff))} vs ${prev.Ano}`;
    } else {
      document.getElementById("cons-delta").textContent = "Início da série";
      document.getElementById("cons-delta-note").textContent = "Primeiro ano disponível.";
    }

    const tl = document.getElementById("ig-timeline");
    const tlDet = document.getElementById("ig-timeline-detail");
    tl.innerHTML = rows
      .map((r) => {
        const p = allRows.find((x) => x.Ano === r.Ano - 1);
        let dTxt = "série base";
        let dCls = "neutral";
        if (p && p.Total_Kg > 0) {
          const pct = ((r.Total_Kg - p.Total_Kg) / p.Total_Kg) * 100;
          dTxt = `${pct >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(1).replace(".", ",")}% vs ${p.Ano}`;
          dCls = pct >= 0 ? "good" : "bad";
        }
        const on = r.Ano === cur.Ano;
        return `
          <li class="ig-tl-item">
            <button type="button" class="ig-tl-node${on ? " is-active" : ""}" data-year="${r.Ano}">
              <span class="ig-tl-dot"></span>
              <span class="ig-tl-year">${r.Ano}</span>
              <span class="ig-tl-value">${fmtKg(r.Total_Kg)}</span>
              <span class="ig-tl-delta ${dCls}">${dTxt}</span>
            </button>
          </li>`;
      })
      .join("");
    tlDet.innerHTML = `<strong>${cur.Ano} (${esc(cur.Publicacao)}).</strong> Total homologado de <strong>${fmtKg(cur.Total_Kg)}</strong> em apreensões de cocaína e maconha no Amazonas.`;
    tl.querySelectorAll(".ig-tl-node").forEach((b) =>
      b.addEventListener("click", () => {
        igState.timelineYear = Number(b.dataset.year);
        yearSel.value = String(igState.timelineYear);
        renderConsolidatedView();
      })
    );

    const chart = getChart("chart-consolidated");
    if (chart && document.getElementById("mode-consolidated").classList.contains("active")) {
      chart.setOption({
        grid: { left: 72, right: 20, top: 24, bottom: 32 },
        tooltip: {
          trigger: "axis",
          backgroundColor: EMERALD,
          textStyle: { color: "#ffffff", fontSize: 12 },
          valueFormatter: (v) => fmtKg(v),
        },
        xAxis: { type: "category", data: rows.map((r) => String(r.Ano)), axisLabel: { color: INK }, axisLine: { lineStyle: { color: AXIS_LINE } } },
        yAxis: { type: "value", axisLabel: { color: INK, formatter: fmtAxisKg }, splitLine: { lineStyle: { color: GRID_LINE, type: "dashed" } } },
        series: [{
          type: "bar",
          barMaxWidth: 44,
          data: rows.map((r) => ({
            value: r.Total_Kg,
            itemStyle: { color: r.Ano === cur.Ano ? TERRACOTTA : EMERALD, borderRadius: [4, 4, 0, 0] },
          })),
        }],
      }, true);
    }

    const tbody = document.querySelector("#table-consolidated tbody");
    tbody.innerHTML = [...rows]
      .sort((a, b) => b.Ano - a.Ano)
      .map((r) => `<tr class="${r.Ano === cur.Ano ? "is-highlight" : ""}"><td>${r.Ano}</td><td>${esc(r.Publicacao)}</td><td>${esc(r.Indicador)}</td><td class="num">${fmtKg(r.Total_Kg)}</td></tr>`)
      .join("");
  }

  function renderDrugInfographics(data) {
    const k = data.kpis;
    const splitEl = document.getElementById("ig-drug-split");
    const presEl = document.getElementById("ig-presentations");
    const detEl = document.getElementById("ig-drug-detail");

    splitEl.innerHTML = `
      <div class="drug-split-track">
        <div class="drug-split-seg" style="width:${k.maconha_pct}%;background:${TERRACOTTA};" title="Maconha e derivados: ${fmtPct(k.maconha_pct)}"></div>
        <div class="drug-split-seg" style="width:${k.cocaina_pct}%;background:${COCAINE_TEAL};" title="Cocaína e derivados: ${fmtPct(k.cocaina_pct)}"></div>
      </div>
      <div class="drug-split-legend">
        <span style="color:${TERRACOTTA};">● Maconha e derivados: ${fmtKg(k.maconha_kg)} (${fmtPct(k.maconha_pct)})</span>
        <span style="color:${COCAINE_TEAL};">● Cocaína e derivados: ${fmtKg(k.cocaina_kg)} (${fmtPct(k.cocaina_pct)})</span>
      </div>`;

    const topPres = (data.presentations || []).slice(0, 4);
    if (igState.presIdx >= topPres.length) igState.presIdx = 0;
    presEl.innerHTML = topPres
      .map((p, i) => `
        <button type="button" class="ig-marker${i === igState.presIdx ? " is-active" : ""}" data-idx="${i}">
          <span class="ig-marker-num">${i + 1}</span>
          <span class="ig-marker-body">
            <span class="ig-marker-kicker">${esc(p.Grupo)}</span>
            <span class="ig-marker-value">${esc(p.Apresentacao)}</span>
            <span class="ig-marker-sub">${fmtKg(p.Registros)}</span>
          </span>
        </button>`)
      .join("");
    const selP = topPres[igState.presIdx];
    detEl.innerHTML = selP
      ? `<strong>${esc(selP.Apresentacao)} (${esc(selP.Grupo)}).</strong> Soma <strong>${fmtKg(selP.Registros)}</strong> com peso direto classificado no recorte.`
      : "Sem registros de apresentação no recorte.";
    presEl.querySelectorAll(".ig-marker").forEach((b) =>
      b.addEventListener("click", () => {
        igState.presIdx = Number(b.dataset.idx);
        renderDrugInfographics(data);
      })
    );

    // Logística e rotas
    const logEl = document.getElementById("ig-logistics");
    const logDet = document.getElementById("ig-logistics-detail");
    const topModal = (data.modals || [])[0] || { Modal: "Embarcação", Registros: 0 };
    const topForce = (data.forces || [])[0] || { Unidade: "DRCO", Registros: 0 };
    const capKg = data.capital_interior_yoy?.Capital?.Registros || 0;
    const intKg = data.capital_interior_yoy?.Interior?.Registros || 0;
    const intPct = (intKg / Math.max(capKg + intKg, 1)) * 100;
    const topShift = (data.shifts || [])[0] || { Turno: "Noite", Registros: 0 };

    const logCards = [
      { kicker: "Modal líder", val: topModal.Modal, sub: fmtKg(topModal.Registros), det: `<strong>Eixo fluvial predominante.</strong> ${esc(topModal.Modal)} lidera as apreensões com ${fmtKg(topModal.Registros)} (${fmtPct((topModal.Registros / Math.max(k.total_kg, 1)) * 100)} do peso).` },
      { kicker: "Interior vs Capital", val: `${fmtPct(intPct)} Interior`, sub: fmtKg(intKg), det: `<strong>Interior acima da Capital.</strong> Diferente dos crimes contra vítimas, o interior concentra ${fmtKg(intKg)} (${fmtPct(intPct)}) contra ${fmtKg(capKg)} em Manaus.` },
      { kicker: "Força / unidade líder", val: topForce.Unidade, sub: fmtKg(topForce.Registros), det: `<strong>Atuação especializada.</strong> ${esc(topForce.Unidade)} concentra ${fmtKg(topForce.Registros)} apreendidos no recorte.` },
      { kicker: "Turno de pico", val: topShift.Turno, sub: fmtKg(topShift.Registros), det: `<strong>Horário crítico.</strong> O turno da ${esc(topShift.Turno).toLowerCase()} soma ${fmtKg(topShift.Registros)} (${fmtPct((topShift.Registros / Math.max(k.total_kg, 1)) * 100)}).` },
    ];
    logEl.innerHTML = logCards
      .map((c, i) => `
        <button type="button" class="ig-marker${i === igState.logIdx ? " is-active" : ""}" data-idx="${i}">
          <span class="ig-marker-num">${i + 1}</span>
          <span class="ig-marker-body">
            <span class="ig-marker-kicker">${c.kicker}</span>
            <span class="ig-marker-value">${esc(c.val)}</span>
            <span class="ig-marker-sub">${c.sub}</span>
          </span>
        </button>`)
      .join("");
    logDet.innerHTML = logCards[igState.logIdx].det;
    logEl.querySelectorAll(".ig-marker").forEach((b) =>
      b.addEventListener("click", () => {
        igState.logIdx = Number(b.dataset.idx);
        renderDrugInfographics(data);
      })
    );
    document.getElementById("narrative-summary").textContent = k.narrative_summary;
  }

  function renderMonthlyDualChart(rows) {
    const chart = getChart("chart-monthly");
    if (!chart) return;
    const labels = (rows || []).map((r) => `${r.Mes}/${String(r.Ano).slice(2)}`);
    chart.setOption({
      grid: { left: 68, right: 16, top: 24, bottom: 42 },
      tooltip: { trigger: "axis", backgroundColor: EMERALD, textStyle: { color: "#fff", fontSize: 12 }, valueFormatter: (v) => fmtKg(v) },
      legend: { bottom: 0, textStyle: { color: INK, fontSize: 11 } },
      xAxis: { type: "category", data: labels, axisLabel: { color: INK, fontSize: 11 }, axisLine: { lineStyle: { color: AXIS_LINE } } },
      yAxis: { type: "value", axisLabel: { color: INK, fontSize: 11, formatter: fmtAxisKg }, splitLine: { lineStyle: { color: GRID_LINE, type: "dashed" } } },
      series: [
        { name: "Maconha e derivados", type: "line", smooth: 0.25, data: (rows || []).map((r) => r.Maconha_Kg), lineStyle: { width: 2.5, color: TERRACOTTA }, itemStyle: { color: TERRACOTTA } },
        { name: "Cocaína e derivados", type: "line", smooth: 0.25, data: (rows || []).map((r) => r.Cocaina_Kg), lineStyle: { width: 2.5, color: COCAINE_TEAL }, itemStyle: { color: COCAINE_TEAL } },
      ],
    }, true);
    chart.off("click");
    chart.on("click", (params) => {
      const item = (rows || [])[params.dataIndex];
      if (item) toggleCrossFilter("months", item.Mes);
    });
  }

  function renderYearsChart(rows) {
    const chart = getChart("chart-years");
    if (!chart) return;
    const list = rows || [];
    chart.setOption({
      grid: { left: 68, right: 16, top: 20, bottom: 30 },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, backgroundColor: EMERALD, textStyle: { color: "#fff", fontSize: 12 }, valueFormatter: (v) => fmtKg(v) },
      xAxis: { type: "category", data: list.map((r) => String(r.Ano)), axisLabel: { color: INK }, axisLine: { lineStyle: { color: AXIS_LINE } } },
      yAxis: { type: "value", axisLabel: { color: INK, formatter: fmtAxisKg }, splitLine: { lineStyle: { color: GRID_LINE, type: "dashed" } } },
      series: [{
        type: "bar",
        barMaxWidth: 42,
        data: list.map((r) => ({
          value: r.Total_Kg,
          itemStyle: { color: state.years.includes(String(r.Ano)) ? EMERALD : "#cbd5e1", borderRadius: [4, 4, 0, 0] },
        })),
      }],
    }, true);
    chart.off("click");
    chart.on("click", (params) => {
      const item = list[params.dataIndex];
      if (item) toggleCrossFilter("years", String(item.Ano));
    });
  }

  function renderHeatmap(rows) {
    const chart = getChart("chart-heatmap");
    if (!chart || !rows?.length) return;
    const days = ["Sábado", "Terça", "Quinta", "Segunda", "Quarta", "Sexta", "Domingo"];
    const shifts = rows.map((r) => r.Turno);
    const pts = [];
    let maxV = 1;
    rows.forEach((r, yi) => {
      days.forEach((d, xi) => {
        const v = Number(r[d] || 0);
        if (v > maxV) maxV = v;
        pts.push([xi, yi, v]);
      });
    });
    chart.setOption({
      grid: { left: 86, right: 20, top: 16, bottom: 38 },
      tooltip: { position: "top", backgroundColor: EMERALD, textStyle: { color: "#fff", fontSize: 12 }, formatter: (p) => `${shifts[p.value[1]]} · ${days[p.value[0]]}: <strong>${fmtKg(p.value[2])}</strong>` },
      xAxis: { type: "category", data: days, axisLabel: { color: INK } },
      yAxis: { type: "category", data: shifts, axisLabel: { color: INK } },
      visualMap: { min: 0, max: maxV, show: false, inRange: { color: ["#ecfdf5", "#6ee7b7", "#059669", "#0b4f3f"] } },
      series: [{ type: "heatmap", data: pts, label: { show: true, formatter: (p) => `${Math.round(p.value[2])} kg`, fontSize: 10, color: INK } }],
    }, true);
  }

  function renderSimpleColChart(id, rows, labelKey, crossKey, color) {
    const chart = getChart(id);
    if (!chart) return;
    const list = rows || [];
    chart.setOption({
      grid: { left: 68, right: 16, top: 16, bottom: 32 },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, backgroundColor: EMERALD, textStyle: { color: "#fff", fontSize: 12 }, valueFormatter: (v) => fmtKg(v) },
      xAxis: { type: "category", data: list.map((r) => r[labelKey]), axisLabel: { color: INK, fontSize: 11 }, axisLine: { lineStyle: { color: AXIS_LINE } } },
      yAxis: { type: "value", axisLabel: { color: INK, fontSize: 11, formatter: fmtAxisKg }, splitLine: { lineStyle: { color: GRID_LINE, type: "dashed" } } },
      series: [{ type: "bar", barMaxWidth: 38, data: list.map((r) => r.Registros), itemStyle: { color, borderRadius: [4, 4, 0, 0] } }],
    }, true);
    if (crossKey) {
      chart.off("click");
      chart.on("click", (params) => {
        const item = list[params.dataIndex];
        if (item) toggleCrossFilter(crossKey, item[labelKey]);
      });
    }
  }

  function prepareAmazonasSvg(geojson) {
    const features = geojson?.features || [];
    if (!features.length) return;
    let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
    const parsed = features.map((f) => {
      const geom = f.geometry || {};
      const rings = geom.type === "Polygon" ? geom.coordinates : geom.type === "MultiPolygon" ? geom.coordinates.flat() : [];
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
      return { name: f.properties?.name || "", codarea: String(f.properties?.codarea || ""), rings, largest };
    });
    const midLatCos = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
    const geoW = (maxLon - minLon) * midLatCos || 1;
    const geoH = maxLat - minLat || 1;
    const vbW = 800, vbH = 520, pad = 20;
    const scale = Math.min((vbW - pad * 2) / geoW, (vbH - pad * 2) / geoH);
    const offsetX = (vbW - geoW * scale) / 2;
    const offsetY = (vbH - geoH * scale) / 2;
    const project = (lon, lat) => [offsetX + (lon - minLon) * midLatCos * scale, offsetY + (maxLat - lat) * scale];

    state.projectedGeo = parsed.map((item) => {
      const d = item.rings.map((ring) => ring.map(([lon, lat], i) => {
        const [x, y] = project(lon, lat);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      }).join("") + "Z").join(" ");
      const isManaus = item.codarea === "1302603" || normKey(item.name) === "MANAUS";
      let seatLon = -60.0217, seatLat = -3.119;
      if (!isManaus && item.largest.length) {
        let sx = 0, sy = 0;
        item.largest.forEach(([lon, lat]) => { sx += lon; sy += lat; });
        seatLon = sx / item.largest.length;
        seatLat = sy / item.largest.length;
      }
      const [seatX, seatY] = project(seatLon, seatLat);
      return { name: item.name, key: normKey(item.name), path: d, seatX: Number(seatX.toFixed(1)), seatY: Number(seatY.toFixed(1)), isManaus };
    });
  }

  function renderAmazonasSvgMap(rows) {
    const svg = document.getElementById("am-svg-map");
    const wrap = document.getElementById("am-svg-wrap");
    const tip = document.getElementById("am-svg-tooltip");
    if (!svg || !wrap || !state.projectedGeo.length) return;

    const byKey = new Map();
    let grandTotal = 0, maxVal = 0;
    (rows || []).forEach((r) => {
      const k = normKey(r.Municipio);
      const val = Number(r.Registros || 0);
      grandTotal += val;
      if (val > maxVal) maxVal = val;
      byKey.set(k, r);
    });
    const maxLog = Math.max(Math.log1p(maxVal), 1);
    const activeMuns = new Set(state.muns.map(normKey));
    const munRegionMap = new Map();
    (rows || []).forEach((r) => munRegionMap.set(normKey(r.Municipio), r.Regiao || ""));
    const activeReg = igState.regionName;

    const fillFor = (val, isSel) => {
      if (isSel) return "#c85a32";
      if (!val || val <= 0) return "#f1f5f9";
      const ratio = Math.log1p(val) / maxLog;
      if (ratio >= 0.85) return "#0b4f3f";
      if (ratio >= 0.65) return "#047857";
      if (ratio >= 0.45) return "#10b981";
      if (ratio >= 0.25) return "#6ee7b7";
      return "#d1fae5";
    };

    const polysHtml = state.projectedGeo
      .map((g) => {
        const rec = byKey.get(g.key);
        const val = rec ? Number(rec.Registros || 0) : 0;
        const isSel = activeMuns.size > 0 && activeMuns.has(g.key);
        const regMatch = !activeReg || munRegionMap.get(g.key) === activeReg;
        return `<path class="am-mun-poly${isSel ? " is-selected" : ""}" data-key="${esc(g.key)}" data-mun="${esc(rec ? rec.Municipio : g.name)}" d="${g.path}" fill="${fillFor(val, isSel)}" fill-opacity="${(activeMuns.size === 0 || isSel) && regMatch ? 1 : 0.28}"></path>`;
      })
      .join("");

    const seatsHtml = state.projectedGeo
      .map((g) => {
        const rec = byKey.get(g.key);
        const val = rec ? Number(rec.Registros || 0) : 0;
        if (val <= 0 && !g.isManaus) return "";
        const isSel = activeMuns.size > 0 && activeMuns.has(g.key);
        const r = g.isManaus ? 5.2 : Math.max(2.5, Math.min(5.2, 2.2 + (Math.log1p(val) / maxLog) * 3));
        return `<circle class="am-mun-seat" data-key="${esc(g.key)}" data-mun="${esc(rec ? rec.Municipio : g.name)}" cx="${g.seatX}" cy="${g.seatY}" r="${r.toFixed(1)}" fill="${isSel ? TERRACOTTA : g.isManaus ? "#f59e0b" : "#0f172a"}" stroke="#ffffff" stroke-width="1.2"></circle>`;
      })
      .join("");

    svg.innerHTML = `<g>${polysHtml}</g><g>${seatsHtml}</g>`;
    svg.querySelectorAll("[data-mun]").forEach((el) => {
      el.addEventListener("mousemove", (ev) => {
        const rec = byKey.get(el.dataset.key);
        const val = rec ? Number(rec.Registros || 0) : 0;
        const pct = grandTotal > 0 ? (val / grandTotal) * 100 : 0;
        tip.innerHTML = `<strong>${esc(rec ? rec.Municipio : el.dataset.mun)}</strong>${rec?.Regiao ? ` (${esc(rec.Regiao)})` : ""}<br/>Peso: <strong>${fmtKg(val)}</strong> (${fmtPct(pct)})`;
        tip.hidden = false;
        const rect = wrap.getBoundingClientRect();
        tip.style.left = `${Math.min(Math.max(ev.clientX - rect.left + 12, 8), rect.width - 200)}px`;
        tip.style.top = `${Math.min(Math.max(ev.clientY - rect.top - 42, 8), rect.height - 52)}px`;
      });
      el.addEventListener("mouseleave", () => { tip.hidden = true; });
      el.addEventListener("click", () => toggleCrossFilter("muns", byKey.get(el.dataset.key)?.Municipio || el.dataset.mun));
    });
  }

  function renderTerritorySection(data) {
    renderAmazonasSvgMap(data.municipalities_map || data.municipalities);
    const bar = document.getElementById("cap-int-bar");
    const cap = data.capital_interior_yoy?.Capital || {};
    const intr = data.capital_interior_yoy?.Interior || {};
    const tot = Math.max((cap.Registros || 0) + (intr.Registros || 0), 1);
    const fmtD = (o) => o.Delta_Pct == null ? `<span class="ig-region-delta neutral">sem base</span>` : `<span class="ig-region-delta ${o.Delta_Pct >= 0 ? "good" : "bad"}">${o.Delta_Pct >= 0 ? "+" : "−"}${Math.abs(o.Delta_Pct).toFixed(1).replace(".", ",")}% vs ${o.Prev_Year}</span>`;

    bar.innerHTML = `
      <button type="button" class="cap-int-pill${igState.regionName === "Capital" ? " is-active" : ""}" data-sp="Capital">
        <div class="cap-int-head"><span>Capital (Manaus)</span><span>${fmtPct(((cap.Registros || 0) / tot) * 100)}</span></div>
        <div class="cap-int-val"><span>${fmtKg(cap.Registros || 0)}</span>${fmtD(cap)}</div>
      </button>
      <button type="button" class="cap-int-pill${igState.regionName && igState.regionName !== "Capital" ? " is-active" : ""}" data-sp="Interior">
        <div class="cap-int-head"><span>Interior do estado</span><span>${fmtPct(((intr.Registros || 0) / tot) * 100)}</span></div>
        <div class="cap-int-val"><span>${fmtKg(intr.Registros || 0)}</span>${fmtD(intr)}</div>
      </button>`;
    bar.querySelectorAll(".cap-int-pill").forEach((b) =>
      b.addEventListener("click", () => {
        igState.regionName = b.dataset.sp === "Capital" ? (igState.regionName === "Capital" ? null : "Capital") : null;
        renderTerritorySection(data);
      })
    );

    const host = document.getElementById("ig-regions");
    const regions = data.regions_yoy || [];
    const maxR = Math.max(regions[0]?.Registros || 1, 1);
    host.innerHTML = regions
      .map((rg) => {
        const pct = (rg.Registros / tot) * 100;
        const barW = Math.max(4, Math.round((rg.Registros / maxR) * 100));
        const dHtml = rg.Delta_Pct == null ? "sem base" : `<span class="ig-region-delta ${rg.Delta_Pct >= 0 ? "good" : "bad"}">${rg.Delta_Pct >= 0 ? "+" : "−"}${Math.abs(rg.Delta_Pct).toFixed(1).replace(".", ",")}% vs ${rg.Prev_Year}</span>`;
        return `
          <button type="button" class="ig-region-card${rg.Regiao === igState.regionName ? " is-active" : ""}" data-reg="${esc(rg.Regiao)}">
            <div class="ig-region-top"><span class="ig-region-name">${esc(rg.Regiao)}</span><span class="ig-region-pct">${fmtPct(pct)}</span></div>
            <div class="ig-region-val">${fmtKg(rg.Registros)}</div>
            <div class="ig-region-sub">${rg.Municipios_Ativos} municípios · ${dHtml}</div>
            <div class="ig-region-bar"><span class="ig-region-bar-fill" style="width:${barW}%"></span></div>
          </button>`;
      })
      .join("");
    host.querySelectorAll(".ig-region-card").forEach((c) =>
      c.addEventListener("click", () => {
        igState.regionName = igState.regionName === c.dataset.reg ? null : c.dataset.reg;
        renderTerritorySection(data);
      })
    );

    const ryChart = getChart("chart-region-years");
    if (ryChart && data.region_years) {
      const pal = [TERRACOTTA, EMERALD, COCAINE_TEAL, "#b45309", "#059669", "#7c3aed"];
      ryChart.setOption({
        tooltip: { trigger: "axis", backgroundColor: EMERALD, textStyle: { color: "#fff", fontSize: 12 }, valueFormatter: (v) => fmtKg(v) },
        legend: { bottom: 0, type: "scroll", textStyle: { color: INK, fontSize: 11 } },
        grid: { left: 68, right: 16, top: 18, bottom: 44 },
        xAxis: { type: "category", data: data.region_years.years, axisLabel: { color: INK } },
        yAxis: { type: "value", axisLabel: { color: INK, formatter: fmtAxisKg }, splitLine: { lineStyle: { color: GRID_LINE, type: "dashed" } } },
        series: data.region_years.series.map((s, i) => ({ name: s.name, type: "line", smooth: 0.2, data: s.values, lineStyle: { width: 2.2, color: pal[i % pal.length] }, itemStyle: { color: pal[i % pal.length] } })),
      }, true);
    }

    renderBars("bars-neighborhoods", data.neighborhoods, "Bairro", "Registros", data.kpis.total_kg, true);
    const tb = document.querySelector("#table-muni tbody");
    tb.innerHTML = (data.municipalities || []).map((m) => `<tr><td>${esc(m.Municipio)}</td><td>${esc(m.Regiao)}</td><td class="num">${fmtKg(m.Registros)}</td></tr>`).join("");
  }

  function renderVisibleCharts() {
    const data = state.lastData;
    if (!data) return;
    requestAnimationFrame(() => {
      if (document.getElementById("mode-consolidated").classList.contains("active")) {
        renderConsolidatedView();
        state.charts["chart-consolidated"]?.resize();
      } else {
        if (document.getElementById("tab-substances").classList.contains("active")) {
          renderMonthlyDualChart(data.monthly);
          renderYearsChart(data.years);
          state.charts["chart-monthly"]?.resize();
          state.charts["chart-years"]?.resize();
        }
        if (document.getElementById("tab-routes").classList.contains("active")) {
          renderHeatmap(data.heatmap);
          renderSimpleColChart("chart-shifts", data.shifts, "Turno", "shift", EMERALD);
          renderSimpleColChart("chart-weekdays", data.weekdays, "Dia", "weekday", TERRACOTTA);
          state.charts["chart-heatmap"]?.resize();
          state.charts["chart-shifts"]?.resize();
          state.charts["chart-weekdays"]?.resize();
        }
        if (document.getElementById("tab-territory").classList.contains("active")) {
          renderTerritorySection(data);
          state.charts["chart-region-years"]?.resize();
        }
      }
    });
  }

  async function loadSnapshot() {
    const shell = document.getElementById("page-shell");
    shell.classList.add("is-loading");
    try {
      const res = await fetch(`/api/snapshot?${buildQuery()}`);
      const data = await res.json();
      state.lastData = data;
      const k = data.kpis;

      document.getElementById("kpi-total-kg").textContent = fmtKg(k.total_kg);
      document.getElementById("kpi-seizures-note").textContent = `${fmtInt(k.seizures)} registros de apreensão · ${fmtInt(k.bos)} BOs identificados.`;
      document.getElementById("kpi-maconha-kg").textContent = fmtKg(k.maconha_kg);
      document.getElementById("kpi-maconha-pct").textContent = `${fmtPct(k.maconha_pct)} do peso classificado (inclui skunk e maconha).`;
      document.getElementById("kpi-cocaina-kg").textContent = fmtKg(k.cocaina_kg);
      document.getElementById("kpi-cocaina-pct").textContent = `${fmtPct(k.cocaina_pct)} do peso classificado (inclui pasta base e oxi).`;
      document.getElementById("kpi-delta").textContent = k.delta_pct_str;
      document.getElementById("kpi-delta-note").textContent = k.delta_abs_str;

      renderDrugInfographics(data);
      renderBars("bars-presentations", data.presentations, "Apresentacao", "Registros", k.total_kg, true);
      renderBars("bars-natures", data.natures, "Natureza", "Registros", k.total_kg, false);
      renderBars("bars-forces", data.forces, "Unidade", "Registros", k.total_kg, false, false, "force");
      renderBars("bars-modals", data.modals, "Modal", "Registros", k.total_kg, true, false, "modal");
      renderBars("bars-specific", data.specific_places, "Local_Especifico", "Registros", k.total_kg, false);
      renderBars("bars-completeness", data.completeness, "Campo", "Preenchimento", null, false, true);

      const auditTb = document.querySelector("#table-prep-audit tbody");
      auditTb.innerHTML = (data.prep_audit || [])
        .map((r) => `<tr><td>${r.Ano}</td><td class="num">${fmtInt(r.Lidos)}</td><td class="num">${fmtInt(r.Incluidos)}</td><td class="num">${fmtInt(r.Duplicados)}</td><td class="num">${fmtInt(r.Fora_Periodo)}</td><td>${esc(r.Obs)}</td></tr>`)
        .join("");

      renderVisibleCharts();
    } finally {
      shell.classList.remove("is-loading");
    }
  }

  function setupInteractions() {
    document.addEventListener("click", (e) => {
      document.querySelectorAll("details.multi[open]").forEach((det) => {
        if (!det.contains(e.target)) det.open = false;
      });
    });
    document.querySelectorAll(".multi-search").forEach((inp) => {
      inp.addEventListener("input", () => {
        const q = normKey(inp.value);
        inp.closest(".multi-body").querySelectorAll(".opt-item").forEach((lbl) => {
          lbl.style.display = normKey(lbl.textContent).includes(q) ? "" : "none";
        });
      });
    });
    document.querySelectorAll("[data-clear]").forEach((b) =>
      b.addEventListener("click", () => {
        state[b.dataset.clear] = [];
        syncCheckboxes();
        updateSummaries();
        renderActiveFiltersBar();
        loadSnapshot();
      })
    );
    document.querySelectorAll("[data-all]").forEach((b) =>
      b.addEventListener("click", () => {
        state[b.dataset.all] = [...state.meta[b.dataset.all]];
        syncCheckboxes();
        updateSummaries();
        renderActiveFiltersBar();
        loadSnapshot();
      })
    );
    document.getElementById("btn-reset").addEventListener("click", () => {
      state.years = [...state.meta.default_years];
      state.months = [...state.meta.default_months];
      state.muns = [];
      state.substances = [];
      EXTRA_KEYS.forEach((k) => { state[k] = []; });
      syncCheckboxes();
      updateSummaries();
      renderActiveFiltersBar();
      loadSnapshot();
    });
    document.getElementById("cons-year").addEventListener("change", () => {
      igState.timelineYear = null;
      renderConsolidatedView();
    });
    document.getElementById("cons-scope").addEventListener("change", renderConsolidatedView);

    document.querySelectorAll(".mode-btn").forEach((btn) =>
      btn.addEventListener("click", () => {
        document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".mode-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`mode-${btn.dataset.mode}`).classList.add("active");
        renderVisibleCharts();
      })
    );
    document.querySelectorAll(".tab-btn").forEach((btn) =>
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
        renderVisibleCharts();
      })
    );
    document.getElementById("btn-export-muni").addEventListener("click", () => {
      window.location.href = `/api/export/municipalities.csv?${buildQuery()}`;
    });
    document.getElementById("btn-export-consolidated").addEventListener("click", () => {
      window.location.href = "/api/export/consolidated.csv";
    });
    window.addEventListener("resize", () => Object.values(state.charts).forEach((c) => c.resize()));
  }

  async function init() {
    const backBtn = document.getElementById("btn-back-hub");
    if (backBtn) backBtn.href = `${window.location.protocol}//${window.location.hostname}:5173/`;

    const [metaRes, geoRes] = await Promise.all([fetch("/api/meta"), fetch("/api/geojson")]);
    state.meta = await metaRes.json();
    if (geoRes.ok) prepareAmazonasSvg(await geoRes.json());
    state.years = [...state.meta.default_years];
    state.months = [...state.meta.default_months];

    renderOptions("opts-years", state.meta.years, "years");
    renderOptions("opts-months", state.meta.months, "months");
    renderOptions("opts-muns", state.meta.municipalities, "muns");
    renderOptions("opts-substances", state.meta.substances, "substances");
    updateSummaries();
    setupInteractions();
    await loadSnapshot();
  }

  init();
})();
