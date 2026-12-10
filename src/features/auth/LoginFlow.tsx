'use client';

import { ArrowLeft, CheckCircle2, Delete, KeyRound, Lock, Mail, ShieldAlert, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { ThemeToggle } from '@/components/ThemeToggle';

type Step = 'email' | 'pin' | 'onboarding';

const LAST_EMAIL_KEY = 'cc-ops-last-email';
const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'] as const;

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function subscribeStorage(cb: () => void) {
  window.addEventListener('storage', cb);
  return () => window.removeEventListener('storage', cb);
}

function getSavedEmail(): string {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function LoginFlow() {
  const router = useRouter();
  const savedEmail = useSyncExternalStore(subscribeStorage, getSavedEmail, () => '');
  const [step, setStep] = useState<Step>('email');
  const [emailInput, setEmailInput] = useState<string | null>(null);
  const email = emailInput ?? savedEmail;
  const setEmail = (val: string) => setEmailInput(val);
  const [fullName, setFullName] = useState('');
  const [existingNickname, setExistingNickname] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [onboardingPinPhase, setOnboardingPinPhase] = useState<'create' | 'confirm'>('create');
  const [nickname, setNickname] = useState('');
  const [dietNote, setDietNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState(0);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const id = setInterval(() => {
      setLockSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [lockSeconds]);

  async function handleCheckEmail(e: React.FormEvent) {
    e.preventDefault();
    if (lockSeconds > 0 || loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.blocked && data.retryAfterSeconds) {
          setLockSeconds(data.retryAfterSeconds);
        }
        setError(data.error || 'No se pudo validar tu correo.');
        return;
      }

      const normalized = email.trim().toLowerCase();
      setEmail(normalized);
      try {
        localStorage.setItem(LAST_EMAIL_KEY, normalized);
      } catch {
        // ignore
      }

      setFullName(data.fullName || '');
      setExistingNickname(data.nickname || null);
      setPin('');
      setConfirmPin('');
      setOnboardingPinPhase('create');
      setStep(data.status === 'ready_for_pin' ? 'pin' : 'onboarding');
    } catch {
      setError('Sin conexión con el servidor. Verifica tu internet e intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  async function submitPinLogin(pinValue: string) {
    if (lockSeconds > 0 || loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/pin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, pin: pinValue }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPin('');
        if (data.blocked && data.retryAfterSeconds) {
          setLockSeconds(data.retryAfterSeconds);
        }
        if (data.needsOnboarding) {
          setStep('onboarding');
        }
        setError(data.error || 'PIN incorrecto.');
        return;
      }
      router.replace('/');
      router.refresh();
    } catch {
      setPin('');
      setError('Error de red al iniciar sesión. Reintenta.');
    } finally {
      setLoading(false);
    }
  }

  async function submitOnboarding(finalConfirmPin: string) {
    if (lockSeconds > 0 || loading) return;
    if (pin !== finalConfirmPin) {
      setConfirmPin('');
      setOnboardingPinPhase('confirm');
      setError('Los 6 dígitos no coinciden. Vuelve a confirmar tu PIN.');
      return;
    }
    if (nickname.trim().replace(/^@+/, '').length < 3) {
      setError('Primero ingresa tu Nickname (mínimo 3 caracteres).');
      setConfirmPin('');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          nickname,
          pin,
          confirmPin: finalConfirmPin,
          dietNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.blocked && data.retryAfterSeconds) {
          setLockSeconds(data.retryAfterSeconds);
        }
        setConfirmPin('');
        setError(data.error || 'No se pudo completar el registro.');
        return;
      }
      router.replace('/');
      router.refresh();
    } catch {
      setConfirmPin('');
      setError('Error de conexión al guardar tu PIN.');
    } finally {
      setLoading(false);
    }
  }

  function handleKeypad(key: (typeof KEYPAD)[number]) {
    if (lockSeconds > 0 || loading) return;
    setError(null);

    if (step === 'pin') {
      if (key === 'clear') return setPin('');
      if (key === 'back') return setPin((p) => p.slice(0, -1));
      if (pin.length >= 6) return;
      const next = pin + key;
      setPin(next);
      if (next.length === 6) {
        void submitPinLogin(next);
      }
      return;
    }

    if (step === 'onboarding') {
      if (onboardingPinPhase === 'create') {
        if (key === 'clear') return setPin('');
        if (key === 'back') return setPin((p) => p.slice(0, -1));
        if (pin.length >= 6) return;
        const next = pin + key;
        setPin(next);
        if (next.length === 6) {
          setOnboardingPinPhase('confirm');
        }
      } else {
        if (key === 'clear') return setConfirmPin('');
        if (key === 'back') {
          if (confirmPin.length === 0) {
            setOnboardingPinPhase('create');
            setPin((p) => p.slice(0, -1));
          } else {
            setConfirmPin((p) => p.slice(0, -1));
          }
          return;
        }
        if (confirmPin.length >= 6) return;
        const next = confirmPin + key;
        setConfirmPin(next);
        if (next.length === 6) {
          void submitOnboarding(next);
        }
      }
    }
  }

  const activePinValue = step === 'pin' ? pin : onboardingPinPhase === 'create' ? pin : confirmPin;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)]">
      <div className="summit-bar" />

      <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-5">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logos/logo-dark.png" alt="Cripto Conferencia" className="logo-for-dark h-9 w-auto" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logos/logo-light.png" alt="Cripto Conferencia" className="logo-for-light h-9 w-auto" />
        </div>
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-6">
        <div className="surface-card overflow-hidden">
          <div className="summit-bar" />
          <div className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono-num inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-live)]">
                <span className="live-dot inline-block h-2 w-2 rounded-full bg-[var(--accent-live)]" />
                Ops Voluntarios · 12 DIC
              </span>
              {step !== 'email' && (
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setPin('');
                    setConfirmPin('');
                    setError(null);
                  }}
                  className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Cambiar correo
                </button>
              )}
            </div>

            {lockSeconds > 0 && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3.5 text-sm"
              >
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-danger)]" />
                <div>
                  <p className="font-display font-bold text-[var(--status-danger)]">
                    Acceso pausado por seguridad
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Alcanzaste 3 intentos fallidos. Podrás intentar nuevamente en{' '}
                    <strong className="font-mono-num text-[var(--text-primary)]">
                      {formatCountdown(lockSeconds)}
                    </strong>
                    .
                  </p>
                </div>
              </div>
            )}

            {error && lockSeconds === 0 && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-primary)]"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-danger)]" />
                <span>{error}</span>
              </div>
            )}

            {step === 'email' && (
              <form onSubmit={handleCheckEmail} className="space-y-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                    Ingreso del Equipo
                  </h1>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Ingresa tu correo autorizado por coordinación para acceder con tu PIN táctil de 6 dígitos.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    Correo autorizado
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu.correo@gmail.com"
                      disabled={lockSeconds > 0 || loading}
                      className="h-12 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-4 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-primary)] disabled:opacity-50"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={lockSeconds > 0 || loading || !email.trim()}
                  className="font-display flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-primary)] px-6 text-sm font-bold text-[var(--accent-primary-fg)] transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4" />
                  {loading ? 'Verificando...' : 'Continuar al PIN'}
                </button>

                <p className="text-center text-xs text-[var(--text-muted)]">
                  Solo correos en Lista Blanca · Pabellón Brasil, Fexpocruz
                </p>
              </form>
            )}

            {step === 'pin' && (
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    Hola{existingNickname ? `, @${existingNickname}` : fullName ? `, ${fullName}` : ''}
                  </h1>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Marca tu <strong className="text-[var(--text-primary)]">PIN de 6 dígitos</strong> para{' '}
                    <span className="font-mono-num">{email}</span>
                  </p>
                </div>

                <PinDots value={activePinValue} loading={loading} />
                <PinKeypad onKey={handleKeypad} disabled={lockSeconds > 0 || loading} />
              </div>
            )}

            {step === 'onboarding' && (
              <div className="space-y-4">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--status-ok)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Primer ingreso autorizado
                  </span>
                  <h1 className="font-display mt-2 text-xl font-bold text-[var(--text-primary)]">
                    Configura tu perfil rápido
                  </h1>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {email} · Elige tu alias operativo y un PIN de 6 dígitos para entrar rápido el sábado.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label
                      htmlFor="onb-nick"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Nickname operativo (ej. carla_z3)
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        id="onb-nick"
                        type="text"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder="tu_alias"
                        className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="onb-diet"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Restricción alimentaria (opcional)
                    </label>
                    <input
                      id="onb-diet"
                      type="text"
                      value={dietNote}
                      onChange={(e) => setDietNote(e.target.value)}
                      placeholder="Ej. Sin lácteos, vegetariano (o dejar vacío)"
                      className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>
                </div>

                <div className="pt-1">
                  <p className="mb-2 text-center text-xs font-semibold text-[var(--accent-warn)]">
                    {onboardingPinPhase === 'create'
                      ? 'Paso 1/2: Crea tu PIN de 6 dígitos'
                      : 'Paso 2/2: Confirma tu PIN de 6 dígitos'}
                  </p>
                  <PinDots value={activePinValue} loading={loading} />
                </div>

                <PinKeypad onKey={handleKeypad} disabled={lockSeconds > 0 || loading} />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function PinDots({ value, loading }: { value: string; loading: boolean }) {
  return (
    <div className="flex justify-center gap-2.5" aria-label={`PIN ingresado: ${value.length} de 6 dígitos`}>
      {Array.from({ length: 6 }).map((_, i) => {
        const filled = i < value.length;
        return (
          <div
            key={i}
            className={`flex h-12 w-10 items-center justify-center rounded-[var(--radius-sm)] border text-lg font-bold transition ${
              filled
                ? 'border-[var(--accent-live)] bg-[var(--bg-elevated)] text-[var(--accent-live)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
            } ${loading ? 'animate-pulse' : ''}`}
          >
            {filled ? '•' : ''}
          </div>
        );
      })}
    </div>
  );
}

function PinKeypad({
  onKey,
  disabled,
}: {
  onKey: (k: (typeof KEYPAD)[number]) => void;
  disabled: boolean;
}) {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {KEYPAD.map((k) => {
        const isAction = k === 'clear' || k === 'back';
        return (
          <button
            key={k}
            type="button"
            disabled={disabled}
            onClick={() => onKey(k)}
            aria-label={k === 'clear' ? 'Borrar todo' : k === 'back' ? 'Retroceder' : `Dígito ${k}`}
            className={`font-mono-num flex h-13 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] transition active:scale-95 disabled:opacity-40 cursor-pointer ${
              isAction
                ? 'bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                : 'bg-[var(--bg-elevated)] text-lg font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
            }`}
          >
            {k === 'clear' ? 'Limpiar' : k === 'back' ? <Delete className="h-5 w-5" /> : k}
          </button>
        );
      })}
    </div>
  );
}
