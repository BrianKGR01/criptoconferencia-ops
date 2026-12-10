import { describe, expect, it } from 'vitest';
import { hashPin, nicknameSchema, pinSchema, registerPinSchema, verifyPin } from '@/lib/auth/pin';
import {
  computeNextFailureState,
  evaluateRateLimit,
  LOCKOUT_SECONDS,
  MAX_AUTH_ATTEMPTS,
} from '@/lib/auth/rate-limit';

describe('PIN hashing y validación Zod (CA-01.3)', () => {
  it('genera hash scrypt con sal aleatoria y verifica el PIN correcto', () => {
    const { hash, salt } = hashPin('482910');
    expect(hash).not.toBe('482910');
    expect(salt.length).toBeGreaterThanOrEqual(32);
    expect(verifyPin('482910', hash, salt)).toBe(true);
    expect(verifyPin('482911', hash, salt)).toBe(false);
  });

  it('rechaza PINs que no tengan exactamente 6 dígitos numéricos', () => {
    expect(pinSchema.safeParse('12345').success).toBe(false);
    expect(pinSchema.safeParse('1234567').success).toBe(false);
    expect(pinSchema.safeParse('12ab56').success).toBe(false);
    expect(pinSchema.safeParse('019283').success).toBe(true);
  });

  it('normaliza nickname quitando @ inicial y valida formato', () => {
    expect(nicknameSchema.parse('@carla_z3')).toBe('carla_z3');
    expect(nicknameSchema.safeParse('ab').success).toBe(false);
    expect(nicknameSchema.safeParse('carla z3').success).toBe(false);
  });

  it('rechaza registro si PIN y confirmación no coinciden', () => {
    const res = registerPinSchema.safeParse({
      email: 'voluntario@ejemplo.com',
      nickname: 'carla_z3',
      pin: '112233',
      confirmPin: '112234',
    });
    expect(res.success).toBe(false);
  });
});

describe('Bloqueo anti-fuerza bruta: 3 fallos -> 3 minutos (RN-03 / CA-01.2)', () => {
  const T0 = Date.parse('2026-12-12T12:00:00.000Z');

  it('permite 2 fallos con intentos restantes y bloquea exactamente 180s en el 3er fallo', () => {
    const f1 = computeNextFailureState(null, T0);
    expect(f1.blocked).toBe(false);
    expect(f1.failed_attempts).toBe(1);
    expect(f1.remainingAttempts).toBe(MAX_AUTH_ATTEMPTS - 1);

    const f2 = computeNextFailureState(f1, T0 + 5_000);
    expect(f2.blocked).toBe(false);
    expect(f2.failed_attempts).toBe(2);
    expect(f2.remainingAttempts).toBe(1);

    const f3 = computeNextFailureState(f2, T0 + 10_000);
    expect(f3.blocked).toBe(true);
    expect(f3.retryAfterSeconds).toBe(LOCKOUT_SECONDS);
    expect(f3.locked_until).not.toBeNull();

    // Durante el bloqueo (60s después) sigue bloqueado con 120s restantes
    const mid = evaluateRateLimit(f3, T0 + 70_000);
    expect(mid.blocked).toBe(true);
    expect(mid.retryAfterSeconds).toBe(120);

    // Expirados los 180s vuelve a estar desbloqueado con 3 intentos nuevos
    const after = evaluateRateLimit(f3, T0 + 191_000);
    expect(after.blocked).toBe(false);
    expect(after.remainingAttempts).toBe(MAX_AUTH_ATTEMPTS);
  });
});
