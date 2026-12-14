import { Contrast, ExternalLink, Lock, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { InternalUser } from '../services/authApi';

export const ARCGIS_GEOPORTAL_URL =
  'https://geoseguranca.maps.arcgis.com/apps/instant/filtergallery/index.html?appid=059955b674924ce2b1a9366b5b5e54e1';

export type ActiveTab =
  | 'inicio'
  | 'paineis'
  | 'consolidado'
  | 'dados'
  | 'normas';

interface NavbarProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  highContrast: boolean;
  onToggleContrast: () => void;
  fontScale: number;
  onChangeFontScale: (delta: number) => void;
  internalUser: InternalUser | null;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'inicio', label: 'Início' },
  { id: 'paineis', label: 'Painéis' },
  { id: 'consolidado', label: 'Consolidado' },
  { id: 'dados', label: 'Dados e Anuários' },
  { id: 'normas', label: 'Normas' },
];

export function Navbar({
  activeTab,
  onNavigate,
  highContrast,
  onToggleContrast,
  fontScale,
  onChangeFontScale,
  internalUser,
  onOpenLogin,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (tab: ActiveTab) => {
    onNavigate(tab);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0e2136]/95 backdrop-blur-md text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Marca com Brasão oficial da SSP-AM (sem dois logos lado a lado) */}
        <button
          type="button"
          onClick={() => handleSelect('inicio')}
          className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] rounded-md"
        >
          <img
            src="./logos/ssp-am.png"
            alt="Brasão SSP-AM"
            className="h-11 w-auto shrink-0 object-contain"
          />
          <span className="flex flex-col leading-tight">
            <span className="font-display text-lg font-bold tracking-tight text-white">
              DASP · SSP-AM
            </span>
            <span className="text-[13px] text-slate-300">
              Segurança Pública em Dados
            </span>
          </span>
        </button>

        {/* Navegação Desktop em linha única */}
        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`interactive-btn rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <a
            href={ARCGIS_GEOPORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="interactive-btn inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white whitespace-nowrap"
          >
            Geoportal
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </nav>

        {/* Ações e Acessibilidade */}
        <div className="hidden items-center gap-2 lg:flex">
          <div
            className="flex items-center rounded-full border border-white/15 bg-white/5 px-1.5 py-1 text-xs"
            role="group"
            aria-label="Controles de acessibilidade"
          >
            <button
              type="button"
              onClick={() => onChangeFontScale(-1)}
              disabled={fontScale <= -1}
              title="Diminuir fonte"
              className="px-2 py-0.5 text-slate-200 hover:text-white disabled:opacity-40"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onChangeFontScale(1)}
              disabled={fontScale >= 2}
              title="Aumentar fonte"
              className="px-2 py-0.5 text-slate-200 hover:text-white disabled:opacity-40"
            >
              A+
            </button>
            <button
              type="button"
              onClick={onToggleContrast}
              aria-pressed={highContrast}
              title="Alternar alto contraste"
              className={`ml-1 flex items-center gap-1 rounded-full px-2 py-0.5 ${
                  highContrast
                    ? 'bg-white text-[#0e2136] font-semibold'
                    : 'text-slate-200 hover:text-white'
              }`}
            >
              <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Contraste</span>
            </button>
          </div>

          {internalUser ? (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-200">
                {internalUser.name}
              </span>
              <button
                type="button"
                onClick={onLogout}
                title="Sair"
                className="interactive-btn inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/10 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sair
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="interactive-btn inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0e2136] hover:bg-slate-200 whitespace-nowrap"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              Acesso Interno
            </button>
          )}
        </div>

        {/* Botão Menu Mobile */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
          className="inline-flex items-center justify-center rounded-md p-2 text-slate-200 hover:bg-white/10 hover:text-white lg:hidden"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Menu Mobile */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#16304b] px-4 py-4 lg:hidden">
          <nav aria-label="Navegação mobile" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <a
              href={ARCGIS_GEOPORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              <span>Geoportal</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => onChangeFontScale(-1)}
                className="rounded border border-white/20 px-2.5 py-1 text-slate-200"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => onChangeFontScale(1)}
                className="rounded border border-white/20 px-2.5 py-1 text-slate-200"
              >
                A+
              </button>
              <button
                type="button"
                onClick={onToggleContrast}
                className={`rounded border px-2.5 py-1 ${
                  highContrast
                    ? 'border-[#38bdf8] bg-white text-[#072314] font-semibold'
                    : 'border-white/20 text-slate-200'
                }`}
              >
                Contraste
              </button>
            </div>
            {internalUser ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-1.5 text-sm font-semibold text-white"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sair ({internalUser.name})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenLogin();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-[#072314]"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                Acesso Interno
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
