import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  FileSpreadsheet,
  FileText,
  Gauge,
  Globe,
  Laptop,
  Map as MapIcon,
  PackageCheck,
  Scale,
  Search,
  Shield,
  ShieldAlert,
  Trees,
  UserCheck,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  STREAMLIT_PANELS,
  type PanelIconKey,
  type StreamlitPanelLink,
} from '../data/streamlitPanels';
import { PageHeroBanner } from './PageHeroBanner';

interface StreamlitDirectoryViewProps {
  onOpenPanel: (title: string, url: string) => void;
}

const GROUPS: Array<'Todos' | StreamlitPanelLink['group']> = [
  'Todos',
  'Indicadores criminais',
  'Consultas e gestão',
  'Mapas e referências',
];

const ICON_MAP: Record<PanelIconKey, typeof Shield> = {
  mulheres: ShieldAlert,
  criancas: Users,
  idoso: UserCheck,
  roubo: BarChart3,
  ambientais: Trees,
  informaticos: Laptop,
  mortes: AlertTriangle,
  drogas: PackageCheck,
  armas: Shield,
  prisoes: Scale,
  boletins: FileText,
  cgd: Gauge,
  relatorio: FileSpreadsheet,
  brasil: Globe,
  mapas: MapIcon,
};

export function StreamlitDirectoryView({
  onOpenPanel,
}: StreamlitDirectoryViewProps) {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<
    'Todos' | StreamlitPanelLink['group']
  >('Todos');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STREAMLIT_PANELS.filter((item) => {
      const matchesGroup =
        groupFilter === 'Todos' || item.group === groupFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesGroup && matchesQuery;
    });
  }, [search, groupFilter]);

  return (
    <div className="bg-[#0e2136] text-white">
      <PageHeroBanner
        title="Painéis de Segurança Pública"
        subtitle="Acesse os painéis temáticos, consultas e mapas da SSP-AM."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Busca e filtro segmentado */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div
            role="tablist"
            aria-label="Filtrar painéis por grupo"
            className="inline-flex flex-wrap rounded-lg border border-white/15 bg-[#16304b] p-1"
          >
            {GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={groupFilter === g}
                onClick={() => setGroupFilter(g)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                  groupFilter === g
                    ? 'bg-white font-bold text-[#0e2136]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-slate-200 tabular-nums whitespace-nowrap">
              {filtered.length} painéis
            </span>
            <div className="relative w-full md:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300"
                aria-hidden="true"
              />
              <input
                id="panel-gallery-search"
                name="panel-gallery-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar painel..."
                className="w-full rounded-lg border border-white/20 bg-[#16304b] py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-300 focus:border-[#38bdf8] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Galeria em cards uniformes sobre fundo institucional SSP-AM */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const Icon = ICON_MAP[item.iconKey];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenPanel(item.title, item.streamlitUrl)}
                className="interactive-card flex h-full min-h-[184px] flex-col justify-between rounded-2xl border border-white/15 bg-[#16304b] p-6 text-left hover:border-[#38bdf8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-[#38bdf8]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-medium text-slate-200">
                      {item.group}
                    </span>
                  </div>
                  <h2 className="mt-4 font-display text-lg font-bold text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-snug text-slate-200">
                    {item.description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#38bdf8]">
                  Acessar
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
