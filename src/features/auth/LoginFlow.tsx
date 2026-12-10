'use client';

import {
  ArrowLeft,
  CheckCircle2,
  Delete,
  KeyRound,
  Lock,
  Mail,
  ShieldAlert,
  User,
  UserPlus,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ThemeToggle } from '@/components/ThemeToggle';

type Step = 'pin' | 'onboarding';

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'] as const;

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function LoginFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('pin');

  // PIN directo (pantalla inicial en cualquier dispositivo)
  const [identifier, setIdentifier] = useState('');
  const [showIdentifierHint, setShowIdentifierHint] = useState(false);
  const [pin, setPin] = useState('');

  // Primer ingreso (correo autorizado -> onboarding)
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [dietNote, setDietNote] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [onboardingPinPhase, setOnboardingPinPhase] = useState<'create' | 'confirm'>('create');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState(0);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockSeconds]);

  async function submitDirectPinLogin(candidatePin: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/pin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim() || undefined,
          pin: candidatePin,
        }),
      });
      const data = await res.json();

      if (res.status === 429 && data.retryAfterSeconds) {
        setLockSeconds(Number(data.retryAfterSeconds));
        setError(data.error || 'Demasiados intentos fallidos.');
        setPin('');
        return;
      }

      if (data.needsIdentifier) {
        setShowIdentifierHint(true);
        setError(data.error);
        setPin('');
        return;
      }

      if (!res.ok) {
        setError(data.error || 'PIN incorrecto.');
        setPin('');
        return;
      }

      try {
        if (data.nickname) localStorage.setItem('cc-ops-last-id', `@${data.nickname}`);
      } catch {
        // ignore
      }

      router.replace('/');
      router.refresh();
    } catch {
      setError('Error de conexión. Revisa tu señal e intenta de nuevo.');
      setPin('');
    } finally {
      setLoading(false);
    }
  }

  async function handleCheckFirstTimeEmail(e: React.FormEvent) {
    e.preventDefault();
    if (lockSeconds > 0 || loading) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Escribe tu correo autorizado antes de continuar.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();

      if (res.status === 429 && data.retryAfterSeconds) {
        setLockSeconds(Number(data.retryAfterSeconds));
        setError(data.error || 'Acceso bloqueado temporalmente.');
        return;
      }

      if (!res.ok) {
        setError(data.error || 'No se pudo verificar el correo.');
        return;
      }

      setEmail(cleanEmail);
      setFullName(data.fullName || '');

      if (data.status === 'needs_onboarding') {
        const suggested = (data.fullName || cleanEmail.split('@')[0] || 'staff')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9_]/g, '_')
          .slice(0, 18);
        setNickname(suggested);
        setPin('');
        setConfirmPin('');
        setOnboardingPinPhase('create');
        setStep('onboarding');
      } else {
        // Ya tiene PIN configurado: fijar su correo/alias y dejarle marcar su PIN directo arriba
        setIdentifier(data.nickname ? `@${data.nickname}` : cleanEmail);
        setPin('');
        setError(
          `Tu cuenta (${data.nickname ? `@${data.nickname}` : cleanEmail}) ya tiene PIN activo. Márcalo directamente en el teclado de arriba.`
        );
      }
    } catch {
      setError('Error de conexión. Verifica tu señal e intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  async function submitOnboarding(finalConfirmPin: string) {
    if (pin !== finalConfirmPin) {
      setError('Los PINs no coinciden. Vuelve a intentar.');
      setPin('');
      setConfirmPin('');
      setOnboardingPinPhase('create');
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
          nickname: nickname.trim(),
          pin,
          confirmPin: finalConfirmPin,
          dietNote: dietNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo crear tu perfil.');
        setPin('');
        setConfirmPin('');
        setOnboardingPinPhase('create');
        return;
      }
      try {
        if (data.nickname) localStorage.setItem('cc-ops-last-id', `@${data.nickname}`);
      } catch {
        // ignore
      }
      router.replace('/');
      router.refresh();
    } catch {
      setError('Error de conexión al guardar tu PIN.');
      setPin('');
      setConfirmPin('');
      setOnboardingPinPhase('create');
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
        void submitDirectPinLogin(next);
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
    <div className="flex min-h-screen flex-col">
      <div className="summit-bar" />

      {/* Top Header */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/logo-dark.png"
            alt="Cripto Conferencia"
            className="logo-for-dark h-8 w-auto sm:h-9"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/logo-light.png"
            alt="Cripto Conferencia"
            className="logo-for-light h-8 w-auto sm:h-9"
          />
          <span className="brutal-stamp hidden bg-[var(--accent-warn)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-warn-fg)] sm:inline-block">
            OPS VOLUNTARIOS · 12 DIC 2026
          </span>
        </div>
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-4 sm:px-6">
        {step === 'pin' ? (
          <div className="grid w-full max-w-4xl grid-cols-1 gap-6 lg:grid-cols-12">
            {/* BLOQUE PRINCIPAL: ACCESO DIRECTO CON PIN DE 6 DÍGITOS */}
            <section className="brutal-box flex flex-col justify-between p-5 sm:p-7 lg:col-span-7">
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="brutal-stamp inline-flex items-center gap-1.5 bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-bold uppercase text-[var(--accent-live)]">
                    <span className="live-dot inline-block h-2 w-2 bg-[var(--accent-live)]" />
                    ACCESO RÁPIDO · PIN 6 DÍGITOS
                  </span>
                  <span className="font-mono-num text-[11px] font-bold text-[var(--text-muted)]">
                    PC / MÓVIL
                  </span>
                </div>

                <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  Ingresa tu PIN
                </h1>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Si ya configuraste tu perfil en cualquier dispositivo, marca directamente tu PIN de 6 dígitos para entrar al instante.
                </p>

                {lockSeconds > 0 && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-3 border-2 border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3 text-sm"
                  >
                    <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-danger)]" />
                    <div>
                      <p className="font-display text-xs font-extrabold uppercase text-[var(--status-danger)]">
                        Acceso pausado por seguridad
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Alcanzaste 3 intentos fallidos. Espera{' '}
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
                    className="mt-4 flex items-start gap-2 border-2 border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-danger)]" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Identificador opcional (solo si quiere especificar o si hubo colisión de PIN) */}
                {(showIdentifierHint || identifier) && (
                  <div className="mt-4">
                    <label
                      htmlFor="pin-identifier"
                      className="mb-1 block font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Perfil (opcional — @nickname o correo)
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="pin-identifier"
                        type="text"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="@tu_alias o correo"
                        className="h-10 flex-1 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] outline-none"
                      />
                      {identifier && (
                        <button
                          type="button"
                          onClick={() => {
                            setIdentifier('');
                            setShowIdentifierHint(false);
                            try {
                              localStorage.removeItem('cc-ops-last-id');
                            } catch {
                              // ignore
                            }
                          }}
                          className="brutal-btn bg-[var(--bg-elevated)] px-3 text-[11px] font-bold uppercase text-[var(--text-secondary)] cursor-pointer"
                        >
                          Limpiar
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="my-5">
                  <PinDots value={activePinValue} loading={loading} />
                </div>

                <PinKeypad onKey={handleKeypad} disabled={lockSeconds > 0 || loading} />
              </div>
            </section>

            {/* BLOQUE SECUNDARIO: PRIMER INGRESO CON CORREO AUTORIZADO */}
            <section className="brutal-box flex flex-col justify-between bg-[var(--bg-elevated)] p-5 sm:p-6 lg:col-span-5">
              <div className="space-y-4">
                <div>
                  <span className="brutal-stamp inline-flex items-center gap-1.5 bg-[var(--accent-warn)] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[var(--accent-warn-fg)]">
                    <UserPlus className="h-3.5 w-3.5" />
                    ¿Primera vez aquí?
                  </span>
                  <h2 className="font-display mt-2.5 text-xl font-extrabold uppercase text-[var(--text-primary)]">
                    Activa tu perfil con correo
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Si ingresas por primera vez al sistema de voluntarios, valida tu correo en lista blanca para crear tu <strong>@nickname</strong> y tu <strong>PIN de 6 dígitos</strong>.
                  </p>
                </div>

                <form onSubmit={handleCheckFirstTimeEmail} className="space-y-3">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1.5 block font-mono-num text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Correo autorizado
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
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
                        className="h-12 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] pl-10 pr-3 text-sm font-medium text-[var(--text-primary)] outline-none focus:bg-[var(--bg-canvas)] disabled:opacity-50"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={lockSeconds > 0 || loading}
                    className="brutal-btn font-display flex h-12 w-full items-center justify-center gap-2 bg-[var(--accent-primary)] px-5 text-xs font-extrabold uppercase tracking-wider text-[var(--accent-primary-fg)] disabled:opacity-50 cursor-pointer"
                  >
                    <KeyRound className="h-4 w-4" />
                    {loading ? 'Verificando...' : 'Continuar al PIN'}
                  </button>
                </form>
              </div>

              <div className="mt-6 border-t-2 border-[var(--border-subtle)] pt-4 text-[11px] text-[var(--text-secondary)]">
                <div className="font-mono-num font-bold uppercase text-[var(--text-primary)]">
                  Pabellón Brasil · Fexpocruz
                </div>
                <p className="mt-0.5">
                  Solo correos autorizados por coordinación. 3 intentos fallidos pausan el acceso por 3 minutos.
                </p>
              </div>
            </section>
          </div>
        ) : (
          /* ONBOARDING PRIMERA VEZ */
          <section className="brutal-box w-full max-w-lg p-5 sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="brutal-stamp inline-flex items-center gap-1.5 bg-[var(--status-ok)] px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-[var(--brand-midnight)]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Primer ingreso autorizado
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep('pin');
                  setPin('');
                  setConfirmPin('');
                  setError(null);
                }}
                className="brutal-btn inline-flex h-9 items-center gap-1 bg-[var(--bg-elevated)] px-3 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver
              </button>
            </div>

            <h1 className="font-display text-2xl font-extrabold uppercase text-[var(--text-primary)]">
              Crea tu perfil y PIN
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {fullName ? `${fullName} · ` : ''}
              <span className="font-mono-num font-bold">{email}</span>
            </p>

            {error && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 border-2 border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-danger)]" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="onb-nick"
                  className="mb-1 block font-mono-num text-[10px] font-bold uppercase text-[var(--text-secondary)]"
                >
                  Nickname operativo
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="onb-nick"
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="tu_alias"
                    className="h-11 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] pl-9 pr-3 text-sm font-semibold text-[var(--text-primary)] outline-none"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="onb-diet"
                  className="mb-1 block font-mono-num text-[10px] font-bold uppercase text-[var(--text-secondary)]"
                >
                  Restricción alimentaria (opc.)
                </label>
                <input
                  id="onb-diet"
                  type="text"
                  value={dietNote}
                  onChange={(e) => setDietNote(e.target.value)}
                  placeholder="Ej. Sin lácteos"
                  className="h-11 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] outline-none"
                />
              </div>
            </div>

            <div className="my-4 border-t-2 border-[var(--border-subtle)] pt-4">
              <p className="mb-3 text-center font-mono-num text-xs font-extrabold uppercase text-[var(--accent-warn)]">
                {onboardingPinPhase === 'create'
                  ? 'Paso 1/2: Crea tu PIN de 6 dígitos'
                  : 'Paso 2/2: Confirma tu PIN de 6 dígitos'}
              </p>
              <PinDots value={activePinValue} loading={loading} />
            </div>

            <PinKeypad onKey={handleKeypad} disabled={lockSeconds > 0 || loading} />
          </section>
        )}
      </main>
    </div>
  );
}

function PinDots({ value, loading }: { value: string; loading: boolean }) {
  return (
    <div
      className="flex justify-center gap-2 sm:gap-3"
      aria-label={`PIN ingresado: ${value.length} de 6 dígitos`}
    >
      {Array.from({ length: 6 }).map((_, i) => {
        const filled = i < value.length;
        return (
          <div
            key={i}
            className={`flex h-13 w-11 items-center justify-center border-2 text-xl font-extrabold transition ${
              filled
                ? 'border-[var(--border-ink)] bg-[var(--accent-warn)] text-[var(--accent-warn-fg)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
            } ${loading ? 'animate-pulse' : ''}`}
          >
            {filled ? '■' : ''}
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
            className={`brutal-btn font-mono-num flex h-13 items-center justify-center disabled:opacity-40 cursor-pointer ${
              isAction
                ? 'bg-[var(--bg-canvas)] text-xs font-extrabold uppercase text-[var(--text-secondary)]'
                : 'bg-[var(--bg-elevated)] text-xl font-extrabold text-[var(--text-primary)]'
            }`}
          >
            {k === 'clear' ? 'Limpiar' : k === 'back' ? <Delete className="h-5 w-5" /> : k}
          </button>
        );
      })}
    </div>
  );
}
