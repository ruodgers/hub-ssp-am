import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Compass,
  Database,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Map as MapIcon,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { STREAMLIT_PANELS } from '../data/streamlitPanels';
import { HeroMotionCanvas } from './HeroMotionCanvas';
import { ARCGIS_GEOPORTAL_URL, type ActiveTab } from './Navbar';

interface HubHomeProps {
  onNavigate: (tab: ActiveTab) => void;
  onOpenExternalPanel: (title: string, url: string) => void;
}

interface HubCategoryCard {
  id: string;
  title: string;
  description: string;
  icon: typeof BarChart3;
  href?: string;
  action?: () => void;
}

export function HubHome({ onNavigate, onOpenExternalPanel }: HubHomeProps) {
  const [query, setQuery] = useState('');
  const [faqOpen, setFaqOpen] = useState(false);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return STREAMLIT_PANELS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [query]);

  const categories: HubCategoryCard[] = [
    {
      id: 'paineis',
      title: 'Painéis Temáticos',
      description: 'Indicadores criminais, produtividade e consultas.',
      icon: BarChart3,
      action: () => onNavigate('paineis'),
    },
    {
      id: 'geoportal',
      title: 'Geoportal e Mapas',
      description: 'Mapas interativos e camadas territoriais do estado.',
      icon: MapIcon,
      href: ARCGIS_GEOPORTAL_URL,
    },
    {
      id: 'consolidado',
      title: 'Números Consolidados',
      description: 'Série estadual 2015–2025 para consulta e download.',
      icon: Database,
      action: () => onNavigate('consolidado'),
    },
    {
      id: 'dados-abertos',
      title: 'Dados Abertos',
      description: 'Bases estatísticas disponíveis para download.',
      icon: FileSpreadsheet,
      action: () => onNavigate('dados'),
    },
    {
      id: 'cgd',
      title: 'Ciclo de Gestão (CGD)',
      description: 'Acompanhamento de metas por AISP.',
      icon: Compass,
      action: () => onNavigate('paineis'),
    },
    {
      id: 'anuarios',
      title: 'Anuários Estatísticos',
      description: 'Edições oficiais de 2025 e 2026.',
      icon: BookOpen,
      action: () => onNavigate('dados'),
    },
    {
      id: 'notas',
      title: 'Notas Técnicas',
      description: 'Critérios e metodologia da SSP-AM.',
      icon: FileText,
      action: () => onNavigate('normas'),
    },
    {
      id: 'normas',
      title: 'Normas e Catálogo',
      description: 'Portarias MJSP e padrões ConSinesp.',
      icon: ShieldCheck,
      action: () => onNavigate('normas'),
    },
  ];

  return (
    <div className="bg-[#0e2136] text-white">
      {/* HERO ARQUITETÔNICO COM MOTION DE SEGURANÇA E ESTATÍSTICA */}
      <section className="relative overflow-hidden border-b border-white/10 pb-20 pt-16 sm:pb-24 sm:pt-24">
        <HeroMotionCanvas />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="mx-auto max-w-4xl font-display text-[clamp(2.4rem,5.4vw,4.4rem)] font-bold leading-[0.98] text-white">
            Segurança Pública em Dados
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-200">
            Painéis temáticos, mapas no ArcGIS, séries históricas e normas da
            SSP-AM.
          </p>

          {/* Busca global */}
          <div className="relative mx-auto mt-8 max-w-2xl">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-4 h-5 w-5 text-slate-300"
                aria-hidden="true"
              />
              <input
                id="hub-global-search"
                name="hub-global-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar painéis, mapas, anuários ou normas..."
                aria-label="Buscar no hub de dados"
                className="w-full rounded-xl border border-white/20 bg-[#16304b]/90 py-3.5 pl-12 pr-4 text-base text-white placeholder:text-slate-300 shadow-lg focus:border-[#38bdf8] focus:outline-none"
              />
            </div>

            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-white/15 bg-[#16304b] text-left shadow-2xl">
                {searchResults.map((item) =>
                  item.streamlitUrl ? (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setQuery('');
                        onOpenExternalPanel(item.title, item.streamlitUrl!);
                      }}
                      className="flex w-full items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-left text-sm text-white last:border-b-0 hover:bg-white/10"
                    >
                      <span>
                        <strong className="block font-semibold">
                          {item.title}
                        </strong>
                        <span className="text-xs text-slate-300">
                          {item.group}
                        </span>
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#38bdf8]"
                        aria-hidden="true"
                      />
                    </button>
                  ) : (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setQuery('');
                        onNavigate('paineis');
                      }}
                      className="flex w-full items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-sm text-white last:border-b-0 hover:bg-white/10"
                    >
                      <span>
                        <strong className="block font-semibold">
                          {item.title}
                        </strong>
                        <span className="text-xs text-slate-300">
                          {item.group}
                        </span>
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#38bdf8]"
                        aria-hidden="true"
                      />
                    </button>
                  )
                )}
              </div>
            )}
          </div>

          <div className="mt-7">
            <button
              type="button"
              onClick={() => onNavigate('paineis')}
              className="interactive-btn inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0e2136] hover:bg-slate-200"
            >
              Explorar painéis
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* APLICAÇÕES E MATERIAIS (GRID 4x2) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center font-display text-3xl font-bold text-white">
          Aplicações e Materiais
        </h2>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const cardClasses =
              'interactive-card flex h-full min-h-[172px] flex-col items-start rounded-2xl bg-[#e8edf2] p-6 text-left text-[#0e2136] hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]';

            if (cat.href) {
              return (
                <a
                  key={cat.id}
                  href={cat.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cardClasses}
                >
                  <div className="flex w-full items-center justify-between">
                    <Icon
                      className="h-7 w-7 stroke-[1.75] text-[#16304b]"
                      aria-hidden="true"
                    />
                    <ExternalLink
                      className="h-4 w-4 text-slate-600"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[#0e2136]">
                    {cat.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-snug text-slate-700">
                    {cat.description}
                  </p>
                </a>
              );
            }

            return (
              <button
                key={cat.id}
                type="button"
                onClick={cat.action}
                className={cardClasses}
              >
                <Icon
                  className="h-7 w-7 stroke-[1.75] text-[#16304b]"
                  aria-hidden="true"
                />
                <h3 className="mt-4 font-display text-lg font-bold text-[#0e2136]">
                  {cat.title}
                </h3>
                <p className="mt-1.5 text-sm leading-snug text-slate-700">
                  {cat.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* DESTAQUES */}
      <section className="border-t border-white/10 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center font-display text-3xl font-bold text-white">
            Destaques
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <a
              href={ARCGIS_GEOPORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="interactive-card flex h-full min-h-[192px] flex-col justify-between rounded-2xl border border-white/15 bg-[#16304b] p-6 text-left hover:border-[#38bdf8]"
            >
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  Galeria de Mapas
                </h3>
                <p className="mt-2 text-sm text-slate-200">
                  Camadas territoriais, delegacias e AISPs do Amazonas.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#38bdf8]">
                Abrir galeria
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </span>
            </a>

            <button
              type="button"
              onClick={() => onNavigate('consolidado')}
              className="interactive-card flex h-full min-h-[192px] flex-col justify-between rounded-2xl border border-white/15 bg-[#16304b] p-6 text-left hover:border-[#38bdf8]"
            >
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  Números Consolidados 2015–2025
                </h3>
                <p className="mt-2 text-sm text-slate-200">
                  Séries históricas homologadas para consulta e download.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#38bdf8]">
                Consultar série
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            <a
              href="https://anuarioamsegpub-geoseguranca.hub.arcgis.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="interactive-card flex h-full min-h-[192px] flex-col justify-between rounded-2xl border border-white/15 bg-[#16304b] p-6 text-left hover:border-[#38bdf8]"
            >
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  Anuário SSP-AM 2026
                </h3>
                <p className="mt-2 text-sm text-slate-200">
                  Publicação oficial com análises, mapas e tabelas estaduais.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#38bdf8]">
                Acessar anuário
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </span>
            </a>
          </div>

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => setFaqOpen(true)}
              className="interactive-btn inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0e2136] hover:bg-slate-200"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              Perguntas Frequentes
            </button>
          </div>
        </div>
      </section>

      {/* Modal FAQ */}
      {faqOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="faq-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#16304b] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 id="faq-title" className="font-display text-xl font-bold">
                Perguntas Frequentes · DASP / CIESP
              </h2>
              <button
                type="button"
                onClick={() => setFaqOpen(false)}
                aria-label="Fechar perguntas frequentes"
                className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 space-y-5 text-sm leading-relaxed text-slate-300">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Qual a origem dos dados exibidos?
                </h3>
                <p className="mt-1">
                  Registros oficiais de procedimentos policiais da Polícia Civil
                  e produtividade das forças vinculadas à SSP-AM, consolidados
                  pelo CIESP.
                </p>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Por que números recentes podem ser atualizados?
                </h3>
                <p className="mt-1">
                  Conforme a Nota Técnica nº 004/2022, os dados passam por
                  validação mensal e homologação anual no Anuário Estatístico.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
