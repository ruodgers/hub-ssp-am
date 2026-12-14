import {
  CONSOLIDATED_TABLES,
  PANELS,
  type ConsolidatedTable,
  type PanelRecord,
} from '../data/hubData';

export interface PanelsFetchResult {
  panels: PanelRecord[];
  source: 'api' | 'fallback';
}

export interface ConsolidatedFetchResult {
  tables: ConsolidatedTable[];
  source: 'api' | 'fallback';
}

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(
  /\/$/,
  ''
);

/**
 * Busca a lista de painéis do backend conectado ao banco de dados (VITE_API_URL).
 * Caso VITE_API_URL não esteja configurada ou falhe, utiliza os dados locais de fallback.
 */
export async function fetchPanelsFromDatabase(): Promise<PanelsFetchResult> {
  if (!API_BASE_URL) {
    return { panels: PANELS, source: 'fallback' };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/panels`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = (await response.json()) as PanelRecord[];
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Resposta vazia da API');
    }
    return { panels: data, source: 'api' };
  } catch {
    return { panels: PANELS, source: 'fallback' };
  }
}

/**
 * Busca as séries consolidadas do banco de dados via API.
 */
export async function fetchConsolidatedFromDatabase(): Promise<ConsolidatedFetchResult> {
  if (!API_BASE_URL) {
    return { tables: CONSOLIDATED_TABLES, source: 'fallback' };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/consolidated`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = (await response.json()) as ConsolidatedTable[];
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Resposta vazia da API');
    }
    return { tables: data, source: 'api' };
  } catch {
    return { tables: CONSOLIDATED_TABLES, source: 'fallback' };
  }
}
