import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConsolidatedView } from './components/ConsolidatedView';
import {
  DataAndYearbooksView,
  NormsView,
} from './components/DataAndNormsViews';
import { HubHome } from './components/HubHome';
import { InternalLoginModal } from './components/InternalAccess';
import { Navbar, type ActiveTab } from './components/Navbar';
import { StreamlitDirectoryView } from './components/StreamlitDirectoryView';
import { CONSOLIDATED_TABLES, type ConsolidatedTable } from './data/hubData';
import {
  clearStoredSession,
  getStoredSession,
  type InternalUser,
} from './services/authApi';
import { fetchConsolidatedFromDatabase } from './services/panelsApi';

interface EmbeddedPanel {
  title: string;
  url: string;
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('inicio');
  const [embeddedPanel, setEmbeddedPanel] = useState<EmbeddedPanel | null>(
    null
  );
  const [highContrast, setHighContrast] = useState(false);
  const [fontScale, setFontScale] = useState(0);
  const [loginOpen, setLoginOpen] = useState(false);
  const [internalUser, setInternalUser] = useState<InternalUser | null>(() =>
    getStoredSession()
  );

  const [consolidatedTables, setConsolidatedTables] =
    useState<ConsolidatedTable[]>(CONSOLIDATED_TABLES);

  useEffect(() => {
    let active = true;
    fetchConsolidatedFromDatabase().then((res) => {
      if (!active) return;
      setConsolidatedTables(res.tables);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
  }, [highContrast]);

  useEffect(() => {
    const basePx = 16 + fontScale * 1.5;
    document.documentElement.style.fontSize = `${basePx}px`;
  }, [fontScale]);

  const handleNavigate = (tab: ActiveTab) => {
    setEmbeddedPanel(null);
    setActiveTab(tab);
  };

  const handleOpenPanel = (title: string, url: string) => {
    // Links externos que bloqueiam iframe (Power BI / ArcGIS) abrem em nova aba
    if (url.includes('powerbi.com') || url.includes('arcgis.com')) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    setEmbeddedPanel({ title, url });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (user: InternalUser) => {
    setInternalUser(user);
    setLoginOpen(false);
  };

  const handleLogout = () => {
    clearStoredSession();
    setInternalUser(null);
  };

  const embedSrc = embeddedPanel
    ? embeddedPanel.url.includes('?')
      ? `${embeddedPanel.url}&embed=true`
      : `${embeddedPanel.url}?embed=true`
    : '';

  return (
    <div className={embeddedPanel ? 'flex h-screen flex-col overflow-hidden bg-[#0e2136]' : 'flex min-h-screen flex-col bg-[#0e2136]'}>
      <Navbar
        activeTab={activeTab}
        hasEmbeddedPanel={Boolean(embeddedPanel)}
        onNavigate={handleNavigate}
        highContrast={highContrast}
        onToggleContrast={() => setHighContrast((prev) => !prev)}
        fontScale={fontScale}
        onChangeFontScale={(delta) =>
          setFontScale((prev) => Math.max(-1, Math.min(2, prev + delta)))
        }
        internalUser={internalUser}
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={handleLogout}
      />

      <main className={embeddedPanel ? 'flex flex-1 min-h-0 flex-col' : 'flex-1'}>
        {embeddedPanel ? (
          <section className="flex flex-1 min-h-0 flex-col bg-[#f4f7fa]">
            <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEmbeddedPanel(null)}
                    className="interactive-btn inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Voltar
                  </button>
                  <h1 className="font-display text-lg font-bold text-[#051624]">
                    {embeddedPanel.title}
                  </h1>
                </div>
                <a
                  href={embeddedPanel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0f766e] hover:underline"
                >
                  Abrir em tela cheia
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
            <iframe
              title={embeddedPanel.title}
              src={embedSrc}
              className="flex-1 min-h-0 w-full border-0 bg-[#f4f7fa]"
            />
          </section>
        ) : (
          <>
            {activeTab === 'inicio' && (
              <HubHome
                onNavigate={handleNavigate}
                onOpenExternalPanel={handleOpenPanel}
              />
            )}
            {activeTab === 'paineis' && (
              <StreamlitDirectoryView onOpenPanel={handleOpenPanel} />
            )}
            {activeTab === 'consolidado' && (
              <ConsolidatedView tables={consolidatedTables} />
            )}
            {activeTab === 'dados' && <DataAndYearbooksView />}
            {activeTab === 'normas' && <NormsView />}
          </>
        )}
      </main>

      <InternalLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={handleLoginSuccess}
      />

      {/* Rodapé 3 colunas com Logo CIESP */}
      {!embeddedPanel && (
        <footer className="border-t border-white/10 bg-[#091625] text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="./logos/ciesp.jpg"
                alt="Logo CIESP"
                className="h-11 w-11 rounded-full bg-white p-0.5 object-contain"
              />
              <div className="font-display text-lg font-bold text-white">
                CIESP · SSP-AM
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Centro Integrado de Estatística de Segurança Pública · Secretaria
              de Estado de Segurança Pública do Amazonas.
            </p>
            <p className="mt-4 text-sm text-slate-400">
              &copy; 2026 SSP-AM · Governo do Estado do Amazonas
            </p>
          </div>

          <div>
            <div className="font-display text-sm font-bold text-white">
              Links úteis
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a
                  href="https://www.ssp.am.gov.br/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  Portal da SSP-AM
                </a>
              </li>
              <li>
                <a
                  href="https://www.ssp.am.gov.br/ssp-dados/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  Página SSP Dados
                </a>
              </li>
              <li>
                <a
                  href="https://anuarioamsegpub-geoseguranca.hub.arcgis.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  Anuário 2026
                </a>
              </li>
              <li>
                <a
                  href="https://geoseguranca.maps.arcgis.com/apps/instant/filtergallery/index.html?appid=059955b674924ce2b1a9366b5b5e54e1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  Galeria de Mapas Geosegurança
                </a>
              </li>
            </ul>
          </div>

          <div>
            <div className="font-display text-sm font-bold text-white">
              Institucional
            </div>
            <p className="mt-3 text-sm text-slate-400">
              Rua Olegário Mariano, nº 99 · Santo Agostinho, Manaus - AM
            </p>
            <p className="mt-1 text-sm text-slate-400">
              SEAGI · Gerência de Estatística · CIESP
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleNavigate('normas')}
                className="rounded-md border border-white/15 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-white/30 hover:text-white"
              >
                Notas Técnicas e Normas
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('dados')}
                className="rounded-md border border-white/15 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-white/30 hover:text-white"
              >
                Dados Abertos
              </button>
            </div>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}

export default App;
