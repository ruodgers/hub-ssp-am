export interface InternalUser {
  name: string;
  email: string;
}

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(
  /\/$/,
  ''
);

const SESSION_KEY = 'dasp_internal_session';

export function getStoredSession(): InternalUser | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as InternalUser) : null;
  } catch {
    return null;
  }
}

export function clearStoredSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export async function loginInternalUser(
  identifier: string,
  password: string
): Promise<{ ok: true; user: InternalUser } | { ok: false; error: string }> {
  const cleanId = identifier.trim();
  if (!cleanId || !password.trim()) {
    return { ok: false, error: 'Informe sua credencial funcional e senha.' };
  }

  if (API_BASE_URL) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanId, password }),
      });
      if (!response.ok) {
        return {
          ok: false,
          error: 'Credenciais inválidas ou acesso não autorizado.',
        };
      }
      const data = (await response.json()) as { user: InternalUser };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data.user));
      return { ok: true, user: data.user };
    } catch {
      return {
        ok: false,
        error: 'Não foi possível conectar ao servidor de autenticação.',
      };
    }
  }

  const user: InternalUser = {
    name: cleanId.includes('@') ? cleanId.split('@')[0] : cleanId,
    email: cleanId.includes('@') ? cleanId : `${cleanId}@ssp.am.gov.br`,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return { ok: true, user };
}
