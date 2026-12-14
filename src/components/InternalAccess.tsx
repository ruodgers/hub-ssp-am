import { Lock, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { loginInternalUser, type InternalUser } from '../services/authApi';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: InternalUser) => void;
}

export function InternalLoginModal({
  open,
  onClose,
  onSuccess,
}: LoginModalProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await loginInternalUser(identifier, password);
    setLoading(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setIdentifier('');
    setPassword('');
    onSuccess(result.user);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="internal-login-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#16304b] p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-[#38bdf8]" aria-hidden="true" />
            <h2
              id="internal-login-title"
              className="font-display text-xl font-bold"
            >
              Acesso Interno
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar login"
            className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block text-sm font-medium text-slate-200">
            E-mail funcional ou matrícula
            <input
              id="login-identifier"
              name="identifier"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="nome.sobrenome@ssp.am.gov.br"
              className="mt-1.5 w-full rounded-lg border border-white/20 bg-[#0e2136] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#38bdf8] focus:outline-none"
            />
          </label>

          <label className="block text-sm font-medium text-slate-200">
            Senha
            <input
              id="login-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-lg border border-white/20 bg-[#0e2136] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#38bdf8] focus:outline-none"
            />
          </label>

          {error && (
            <p role="alert" className="text-sm font-medium text-[#fde047]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="interactive-btn w-full rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-[#0e2136] hover:bg-slate-200 disabled:opacity-60"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
