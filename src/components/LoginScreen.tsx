import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  Sparkles,
  KeyRound,
  Lock,
  Globe,
  ArrowRight,
  Eye,
  EyeOff,
  WifiOff,
  ExternalLink,
  ChevronDown,
  Loader2,
  X,
} from 'lucide-react';

interface LoginScreenProps {
  onSuccess: () => Promise<void>;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess }) => {
  const [authMethod, setAuthMethod] = useState<'esia' | 'credentials'>('esia');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [token, setToken] = useState('');
  const [canBrowserLogin, setCanBrowserLogin] = useState(true);
  const [showManualToken, setShowManualToken] = useState(false);
  const [browserPending, setBrowserPending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((h) => {
        const isLocalDesktop =
          window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const available = Boolean(h.canBrowserLogin) && isLocalDesktop;
        setCanBrowserLogin(available);
        if (!available) setShowManualToken(true);
      })
      .catch(() => {});
    return () => stopPolling();
  }, []);

  const handleBrowserLogin = async () => {
    setError(null);
    setBrowserPending(true);
    stopPolling();
    try {
      const res = await fetch('/api/auth/browser-login', { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Не удалось открыть окно входа');
      }

      pollRef.current = window.setInterval(async () => {
        try {
          const stRes = await fetch('/api/auth/browser-status');
          const st = await stRes.json();
          if (st.status === 'success') {
            stopPolling();
            setBrowserPending(false);
            await onSuccess();
          } else if (st.status === 'error' || st.status === 'cancelled') {
            stopPolling();
            setBrowserPending(false);
            if (st.error) setError(st.error);
          }
        } catch {
          // ignore transient poll errors
        }
      }, 1000);
    } catch (e) {
      setBrowserPending(false);
      setError(e instanceof Error ? e.message : 'Ошибка запуска окна входа');
    }
  };

  const handleCancelBrowser = async () => {
    stopPolling();
    setBrowserPending(false);
    try {
      await fetch('/api/auth/browser-cancel', { method: 'POST' });
    } catch {}
  };

  const handleDemo = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      if (!res.ok) throw new Error('Ошибка запуска демо-режима');
      await onSuccess();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка подключения');
    } finally {
      setLoading(false);
    }
  };

  const handlePortalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const cleaned = token.trim();
      const payload =
        authMethod === 'credentials'
          ? { login, password }
          : {
              token: cleaned.includes('=') ? '' : cleaned,
              cookie: cleaned.includes('=') ? cleaned : '',
            };

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Не удалось войти на портал');
      }
      await onSuccess();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка авторизации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col justify-between px-4 py-8 max-w-md mx-auto animate-expressive">
      <div>
        {/* Emblem & Brand Header */}
        <div className="flex flex-col items-center text-center mt-2 mb-6">
          <div
            className="w-20 h-20 rounded-[28px] flex items-center justify-center shadow-lg mb-4 border border-white/15"
            style={{
              background: 'linear-gradient(135deg, var(--m3-accent-container), #1B1520)',
            }}
          >
            <img src="/icon.svg" alt="СПб Дневник" className="w-14 h-14" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium mb-2.5 m3-card">
            <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--m3-accent)' }} />
            <span>0 трекеров · Оффлайн-кэш · PWA</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">СПб Дневник Expressive</h1>
          <p className="text-sm mt-1.5 max-w-xs" style={{ color: 'var(--m3-muted)' }}>
            Обычный вход через Госуслуги или быстрый просмотр в демо-режиме
          </p>
        </div>

        {/* Portal Login Card */}
        <div className="m3-card rounded-[28px] p-5 shadow-xl mb-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4" style={{ color: 'var(--m3-accent)' }} />
              <span className="text-sm font-semibold">dnevnik2.petersburgedu.ru</span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5" style={{ color: 'var(--m3-muted)' }}>
              Напрямую
            </span>
          </div>

          {/* Auth method switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/25 mb-4">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('esia');
                setError(null);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-medium transition-all ${
                authMethod === 'esia' ? 'm3-pill-active shadow-sm' : 'opacity-70 hover:opacity-100'
              }`}
            >
              Через Госуслуги
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMethod('credentials');
                setError(null);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-medium transition-all ${
                authMethod === 'credentials' ? 'm3-pill-active shadow-sm' : 'opacity-70 hover:opacity-100'
              }`}
            >
              Email / Пароль
            </button>
          </div>

          {authMethod === 'esia' ? (
            <div className="space-y-3.5">
              {canBrowserLogin &&
                (!browserPending ? (
                  <button
                    type="button"
                    onClick={handleBrowserLogin}
                    disabled={loading}
                    className="w-full py-3.5 px-4 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98] m3-pill-active shadow-md"
                  >
                    <span>Войти через Госуслуги (как на сайте)</span>
                    <ExternalLink className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="rounded-2xl p-4 bg-sky-500/15 border border-sky-400/30 space-y-3">
                    <div className="flex items-center gap-2.5 text-sky-200">
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span className="text-xs font-semibold">
                        Открыто окно Госуслуг — войдите как обычно
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-sky-100/80">
                      После входа и перехода на страницу учеников окно закроется автоматически, и дневник сразу откроется здесь.
                    </p>
                    <button
                      type="button"
                      onClick={handleCancelBrowser}
                      className="w-full py-2 px-3 rounded-xl bg-black/30 text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-black/45"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Отмена</span>
                    </button>
                  </div>
                ))}

              {!canBrowserLogin && (
                <a
                  href="https://dnevnik2.petersburgedu.ru"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 px-4 rounded-2xl bg-sky-500/20 border border-sky-400/35 text-sky-200 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-sky-500/30"
                >
                  <span>1. Открыть вход Госуслуг (dnevnik2)</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}

              <p className="text-[11px] text-center leading-relaxed" style={{ color: 'var(--m3-muted)' }}>
                Откроется официальное окно Петербургского образования и Госуслуг. Если у родителя несколько детей — будут доступны все.
              </p>

              {error && (
                <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs leading-relaxed">
                  {error}
                </div>
              )}

              {/* Optional manual token fallback */}
              <div className="pt-1 border-t border-white/8">
                <button
                  type="button"
                  onClick={() => setShowManualToken((v) => !v)}
                  className="w-full flex items-center justify-between text-xs py-1.5 opacity-70 hover:opacity-100"
                >
                  <span>Ручной вход по Cookie / токену (для телефона)</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${showManualToken ? 'rotate-180' : ''}`}
                  />
                </button>

                {showManualToken && (
                  <form onSubmit={handlePortalSubmit} className="space-y-2.5 pt-2">
                    <textarea
                      rows={3}
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      placeholder="Вставьте Cookie или X-JWT-Token с dnevnik2.petersburgedu.ru..."
                      required
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-black/25 border border-white/10 text-xs font-mono outline-none focus:border-white/30 resize-none"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold"
                    >
                      {loading ? 'Подключаемся...' : 'Подключить по токену'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handlePortalSubmit} className="space-y-3.5">
              <div className="text-[11px] leading-relaxed" style={{ color: 'var(--m3-muted)' }}>
                Подходит только для учётных записей с прямым входом по почте. Для большинства школ СПб используется вкладка «Через Госуслуги».
              </div>
              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'var(--m3-muted)' }}>
                  Email / Логин Петербургского образования
                </label>
                <input
                  type="text"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="student@example.ru"
                  required
                  className="w-full px-4 py-3 rounded-2xl bg-black/25 border border-white/10 text-sm outline-none focus:border-white/30 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'var(--m3-muted)' }}>
                  Пароль
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full px-4 py-3 pr-11 rounded-2xl bg-black/25 border border-white/10 text-sm outline-none focus:border-white/30 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 p-1"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs leading-relaxed">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-60 m3-pill-active"
              >
                <Lock className="w-4 h-4" />
                <span>{loading ? 'Подключаемся...' : 'Подключить дневник'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Instant Demo Button */}
        <button
          type="button"
          onClick={handleDemo}
          disabled={loading}
          className="w-full m3-card-elevated rounded-[24px] p-4 flex items-center justify-between text-left transition-transform active:scale-[0.98] hover:border-white/20"
        >
          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--m3-accent-container)', color: 'var(--m3-accent)' }}
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold">Демо-дневник · Лицей № 239 (СПб)</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--m3-muted)' }}>
                Александр Соколов · 10 «А» · все модули сразу
              </div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 shrink-0 opacity-75" />
        </button>
      </div>

      {/* Feature highlights footer */}
      <div className="mt-6 grid grid-cols-3 gap-2 text-center">
        <div className="m3-card rounded-2xl p-2.5">
          <KeyRound className="w-4 h-4 mx-auto mb-1" style={{ color: 'var(--m3-accent)' }} />
          <div className="text-[11px] font-medium">Калькулятор</div>
          <div className="text-[10px]" style={{ color: 'var(--m3-muted)' }}>Матрица исходов</div>
        </div>
        <div className="m3-card rounded-2xl p-2.5">
          <WifiOff className="w-4 h-4 mx-auto mb-1" style={{ color: 'var(--m3-accent)' }} />
          <div className="text-[11px] font-medium">Оффлайн-кэш</div>
          <div className="text-[10px]" style={{ color: 'var(--m3-muted)' }}>Без интернета</div>
        </div>
        <div className="m3-card rounded-2xl p-2.5">
          <Sparkles className="w-4 h-4 mx-auto mb-1" style={{ color: 'var(--m3-accent)' }} />
          <div className="text-[11px] font-medium">Экспорт в ИИ</div>
          <div className="text-[10px]" style={{ color: 'var(--m3-muted)' }}>JSON + промпт</div>
        </div>
      </div>
    </div>
  );
};
