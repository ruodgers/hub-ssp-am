import { Download, ExternalLink, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CONSOLIDATED_YEARS,
  type ConsolidatedTable,
} from '../data/hubData';
import { downloadCsv } from '../utils/csvExport';
import { PageHeroBanner } from './PageHeroBanner';

interface ConsolidatedViewProps {
  tables: ConsolidatedTable[];
}

export function ConsolidatedView({ tables }: ConsolidatedViewProps) {
  const [tableId, setTableId] = useState(tables[0]?.id ?? '');
  const selectedTable = useMemo(
    () => tables.find((t) => t.id === tableId) ?? tables[0],
    [tables, tableId]
  );

  const [indicatorIndex, setIndicatorIndex] = useState(0);
  const safeIndicatorIndex =
    indicatorIndex < selectedTable.indicators.length ? indicatorIndex : 0;
  const selectedIndicator = selectedTable.indicators[safeIndicatorIndex];

  const [selectedYear, setSelectedYear] = useState<number>(2025);

  const currentValue = selectedIndicator.values[selectedYear] ?? 0;
  const prevYear = selectedYear > 2015 ? selectedYear - 1 : null;
  const prevValue = prevYear ? selectedIndicator.values[prevYear] ?? 0 : null;
  const diff = prevValue !== null ? currentValue - prevValue : null;
  const pct =
    prevValue && prevValue > 0 && diff !== null
      ? (diff / prevValue) * 100
      : null;

  const maxBarValue = useMemo(() => {
    return Math.max(
      ...CONSOLIDATED_YEARS.map((y) => selectedIndicator.values[y] ?? 0),
      1
    );
  }, [selectedIndicator]);

  const handleExportCsv = () => {
    const headers = ['Indicador', ...CONSOLIDATED_YEARS.map(String)];
    const rows = selectedTable.indicators.map((ind) => [
      ind.name,
      ...CONSOLIDATED_YEARS.map((y) => ind.values[y] ?? 0),
    ]);
    downloadCsv(
      `ssp-am-consolidado-${selectedTable.id}-2015-2025.csv`,
      headers,
      rows
    );
  };

  return (
    <div className="bg-[#0e2136] text-white">
      <PageHeroBanner
        title="Números consolidados do anuário (2015–2025)"
        subtitle="Série histórica estadual homologada para consulta e download."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="interactive-btn inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-[#0e2136] hover:bg-slate-200"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Baixar tabela consolidada
          </button>
          <a
            href="https://anuarioamsegpub-geoseguranca.hub.arcgis.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="interactive-btn inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#16304b] px-4 py-2.5 text-sm font-medium text-white hover:border-white/40"
          >
            Portal do Anuário 2026
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {/* Seletores */}
        <div className="mt-6 grid gap-4 rounded-xl border border-white/15 bg-[#16304b] p-5 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-200">
            Tabela publicada
            <select
              value={tableId}
              onChange={(e) => {
                setTableId(e.target.value);
                setIndicatorIndex(0);
              }}
              className="rounded-lg border border-white/20 bg-[#0e2136] px-3 py-2 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
            >
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-200">
            Indicador
            <select
              value={safeIndicatorIndex}
              onChange={(e) => setIndicatorIndex(Number(e.target.value))}
              className="rounded-lg border border-white/20 bg-[#0e2136] px-3 py-2 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
            >
              {selectedTable.indicators.map((ind, idx) => (
                <option key={ind.name} value={idx}>
                  {ind.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-200">
            Ano de referência
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="rounded-lg border border-white/20 bg-[#0e2136] px-3 py-2 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
            >
              {CONSOLIDATED_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* 3 KPIs */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/15 bg-[#16304b] p-5">
            <div className="text-sm font-medium text-slate-200">
              Total em {selectedYear}
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
              {currentValue.toLocaleString('pt-BR')}
            </div>
            <div className="mt-1 text-sm text-slate-300">
              {selectedTable.unit}
            </div>
          </div>

          <div className="rounded-xl border border-white/15 bg-[#16304b] p-5">
            <div className="text-sm font-medium text-slate-200">
              {prevYear ? `Ano anterior (${prevYear})` : 'Primeiro ano da série'}
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-slate-100 tabular-nums">
              {prevValue !== null ? prevValue.toLocaleString('pt-BR') : '—'}
            </div>
            <div className="mt-1 text-sm text-slate-300">
              Base comparativa estadual
            </div>
          </div>

          <div className="rounded-xl border border-white/15 bg-[#16304b] p-5">
            <div className="text-sm font-medium text-slate-200">
              Variação anual
            </div>
            <div className="mt-2 flex items-center gap-2 font-display text-3xl font-bold tabular-nums">
              {pct !== null && diff !== null ? (
                <>
                  {pct >= 0 ? (
                    <TrendingUp
                      className="h-6 w-6 text-[#38bdf8]"
                      aria-hidden="true"
                    />
                  ) : (
                    <TrendingDown
                      className="h-6 w-6 text-[#93c5fd]"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={
                      pct >= 0 ? 'text-[#38bdf8]' : 'text-[#93c5fd]'
                    }
                  >
                    {pct >= 0 ? '+' : ''}
                    {pct.toFixed(1).replace('.', ',')}%
                  </span>
                </>
              ) : (
                <span className="text-slate-300">—</span>
              )}
            </div>
            <div className="mt-1 text-sm text-slate-300 tabular-nums">
              {diff !== null
                ? `Diferença absoluta: ${diff >= 0 ? '+' : ''}${diff.toLocaleString('pt-BR')}`
                : 'Sem comparação anterior'}
            </div>
          </div>
        </div>

        {/* Gráfico de barras horizontais */}
        <div className="mt-6 rounded-xl border border-white/15 bg-[#16304b] p-6">
          <h2 className="font-display text-lg font-bold text-white">
            Evolução anual · {selectedIndicator.name}
          </h2>
          <div className="mt-5 space-y-2.5">
            {CONSOLIDATED_YEARS.map((year) => {
              const val = selectedIndicator.values[year] ?? 0;
              const widthPct = Math.max((val / maxBarValue) * 100, 2);
              const isSelected = year === selectedYear;
              return (
                <div
                  key={year}
                  className="grid grid-cols-[52px_1fr_92px] items-center gap-3 text-sm"
                >
                  <span
                    className={`font-medium tabular-nums ${
                      isSelected ? 'font-bold text-[#38bdf8]' : 'text-slate-200'
                    }`}
                  >
                    {year}
                  </span>
                  <div className="h-6 w-full overflow-hidden rounded bg-[#0e2136]">
                    <div
                      className={`h-full rounded ${
                        isSelected ? 'bg-white' : 'bg-[#38bdf8]/65'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-right tabular-nums ${
                      isSelected
                        ? 'font-bold text-white'
                        : 'font-medium text-slate-200'
                    }`}
                  >
                    {val.toLocaleString('pt-BR')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tabela Completa */}
        <div className="mt-6 overflow-hidden rounded-xl border border-white/15 bg-[#16304b]">
          <div className="border-b border-white/10 px-6 py-4">
            <h2 className="font-display text-lg font-bold text-white">
              Tabela completa · {selectedTable.title}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#0e2136] text-slate-200">
                <tr>
                  <th className="border-b border-white/10 px-4 py-3 font-semibold">
                    Indicador
                  </th>
                  {CONSOLIDATED_YEARS.map((y) => (
                    <th
                      key={y}
                      className={`border-b border-white/10 px-3 py-3 text-right font-semibold tabular-nums ${
                        y === selectedYear ? 'text-[#38bdf8]' : ''
                      }`}
                    >
                      {y}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {selectedTable.indicators.map((ind) => (
                  <tr key={ind.name} className="hover:bg-white/5">
                    <td className="px-4 py-3 font-medium text-white">
                      {ind.name}
                    </td>
                    {CONSOLIDATED_YEARS.map((y) => (
                      <td
                        key={y}
                        className={`px-3 py-3 text-right tabular-nums ${
                          y === selectedYear
                            ? 'font-bold text-white'
                            : 'text-slate-300'
                        }`}
                      >
                        {(ind.values[y] ?? 0).toLocaleString('pt-BR')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
