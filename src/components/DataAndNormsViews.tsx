import {
  BookOpen,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { NORMS_DOCS, PANELS, TECHNICAL_NOTES } from '../data/hubData';
import { downloadCsv } from '../utils/csvExport';
import { PageHeroBanner } from './PageHeroBanner';

export function DataAndYearbooksView() {
  const handleDownloadPanelCsv = (panelId: string) => {
    const panel = PANELS.find((p) => p.id === panelId);
    if (!panel) return;
    const headers = ['Município', 'Região', '2025', '2026'];
    const rows = panel.byMunicipality.map((m) => [
      m.name,
      m.region,
      m.count2025,
      m.count2026,
    ]);
    downloadCsv(`ssp-am-${panel.id}.csv`, headers, rows);
  };

  return (
    <div className="bg-[#0e2136] text-white">
      <PageHeroBanner
        title="Dados abertos e Anuário"
        subtitle="Bases estatísticas para download e edições oficiais do Anuário do Amazonas."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Anuário do Amazonas de Segurança Pública
          </h2>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-[#16304b] p-6">
              <div>
                <div className="flex items-center gap-3 text-[#38bdf8]">
                  <BookOpen className="h-6 w-6" aria-hidden="true" />
                  <span className="text-sm font-semibold">Edição 2026</span>
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-white">
                  Anuário Estatístico 2026
                </h3>
                <p className="mt-2 text-base leading-relaxed text-slate-200">
                  Publicação oficial com análises estaduais, recortes por AISP,
                  tabelas complementares e mapas temáticos.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href="https://anuarioamsegpub-geoseguranca.hub.arcgis.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="interactive-btn inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#0e2136] hover:bg-slate-200"
                >
                  Ler anuário 2026
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://office365prodam-my.sharepoint.com/:x:/g/personal/gerencia_estatistica_ssp_am_gov_br/IQBuVNcRpsAOQYVGA2xjlGs5AdRZIPtrZCgt-qk9T_FF56s?e=XAeNsV"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="interactive-btn inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#0e2136] px-4 py-2 text-sm font-medium text-slate-100 hover:border-white/40"
                >
                  Tabelas
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://office365prodam-my.sharepoint.com/:b:/g/personal/gerencia_estatistica_ssp_am_gov_br/IQDR7mVwk6m5Q5Y1t1kNRhTyAYqX_cTQl89JP3WSi8sh-g0?e=tq6vgN"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="interactive-btn inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#0e2136] px-4 py-2 text-sm font-medium text-slate-100 hover:border-white/40"
                >
                  Mapas
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-[#16304b] p-6">
              <div>
                <div className="flex items-center gap-3 text-[#93c5fd]">
                  <BookOpen className="h-6 w-6" aria-hidden="true" />
                  <span className="text-sm font-semibold">Edição 2025</span>
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-white">
                  Anuário Estatístico 2025
                </h3>
                <p className="mt-2 text-base leading-relaxed text-slate-200">
                  Edição completa de 2025 com séries históricas consolidadas e
                  metodologia aplicada.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href="https://office365prodam-my.sharepoint.com/:b:/g/personal/gerencia_estatistica_ssp_am_gov_br/IQDILIimPQe5RZwKLnnt_6cwAY2W8Wjd9U7ZBOxGFS32QUA?e=aG2hFc"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="interactive-btn inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#0e2136] px-4 py-2 text-sm font-semibold text-white hover:border-white/40"
                >
                  Ler anuário 2025
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://drive.google.com/drive/folders/1aXYdpDBVmW3Z5gn8f-yXVRXFR_lPwqWa?usp=share_link"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="interactive-btn inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#0e2136] px-4 py-2 text-sm font-medium text-slate-100 hover:border-white/40"
                >
                  Repositório estatístico
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bases para download */}
        <div className="mt-12">
          <h2 className="font-display text-2xl font-bold text-white">
            Bases para download
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PANELS.map((panel) => (
              <div
                key={panel.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-white/15 bg-[#16304b] p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <FileSpreadsheet
                    className="h-5 w-5 shrink-0 text-[#38bdf8]"
                    aria-hidden="true"
                  />
                  <h3 className="truncate font-display text-base font-bold text-white">
                    {panel.shortTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadPanelCsv(panel.id)}
                  className="interactive-btn inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/20 bg-[#0e2136] px-3.5 py-2 text-sm font-semibold text-white hover:border-[#38bdf8]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Baixar
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function NormsView() {
  return (
    <div className="bg-[#0e2136] text-white">
      <PageHeroBanner
        title="Notas técnicas e normas metodológicas"
        subtitle="Documentação oficial de padronização estatística da SSP-AM e diretrizes do MJSP / Sinesp."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex justify-end">
          <a
            href="https://www.ssp.am.gov.br/ssp-dados/"
            target="_blank"
            rel="noopener noreferrer"
            className="interactive-btn inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#16304b] px-4 py-2.5 text-sm font-medium text-white hover:border-white/40"
          >
            Consultar acervo na SSP-AM
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Notas técnicas da SSP-AM
            </h2>
            <div className="mt-4 space-y-3">
              {TECHNICAL_NOTES.map((doc) => (
                <a
                  key={doc.id}
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="interactive-card flex items-start justify-between gap-4 rounded-xl border border-white/15 bg-[#16304b] p-5 hover:border-[#38bdf8]"
                >
                  <div className="flex items-start gap-3.5">
                    <FileText
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#38bdf8]"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        {doc.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-200">
                        {doc.subtitle}
                      </p>
                    </div>
                  </div>
                  <ExternalLink
                    className="mt-1 h-4 w-4 shrink-0 text-slate-300"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Documentos normativos e catálogo
            </h2>
            <div className="mt-4 space-y-3">
              {NORMS_DOCS.map((doc) => (
                <a
                  key={doc.id}
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="interactive-card flex items-start justify-between gap-4 rounded-xl border border-white/15 bg-[#16304b] p-5 hover:border-[#38bdf8]"
                >
                  <div className="flex items-start gap-3.5">
                    <FileText
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#93c5fd]"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        {doc.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-200">
                        {doc.subtitle}
                      </p>
                    </div>
                  </div>
                  <ExternalLink
                    className="mt-1 h-4 w-4 shrink-0 text-slate-300"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
