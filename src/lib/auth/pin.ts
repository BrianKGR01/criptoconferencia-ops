import crypto from 'node:crypto';
import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Ingresa un correo electrónico válido.');

export const nicknameSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/^@+/, ''))
  .pipe(
    z
      .string()
      .min(3, 'El nickname debe tener al menos 3 caracteres.')
      .max(24, 'El nickname puede tener máximo 24 caracteres.')
      .regex(/^[a-zA-Z0-9_]+$/, 'Usa solo letras, números y guion bajo (_).')
  );

export const pinSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'El PIN debe tener exactamente 6 dígitos numéricos.');

export const checkEmailSchema = z.object({
  email: emailSchema,
});

export const registerPinSchema = z
  .object({
    email: emailSchema,
    nickname: nicknameSchema,
    pin: pinSchema,
    confirmPin: pinSchema,
    dietNote: z.string().trim().max(120).optional().default(''),
  })
  .refine((data) => data.pin === data.confirmPin, {
    message: 'Los PINs no coinciden.',
    path: ['confirmPin'],
  });

export const pinLoginSchema = z.object({
  email: emailSchema,
  pin: pinSchema,
});

export const directPinLoginSchema = z.object({
  identifier: z.string().trim().max(120).optional().default(''),
  email: z.string().trim().max(120).optional(),
  pin: pinSchema,
});

const SCRYPT_KEYLEN = 64;

export function computePinFingerprint(pin: string): string {
  const parsed = pinSchema.parse(pin);
  const secret =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.VAPID_PRIVATE_KEY ||
    'criptoconferencia-2026-pin-fp';
  return crypto.createHmac('sha256', secret).update(`pin:${parsed}`).digest('hex');
}

export function hashPin(pin: string, providedSalt?: string): { hash: string; salt: string } {
  const parsed = pinSchema.parse(pin);
  const salt = providedSalt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(parsed, salt, SCRYPT_KEYLEN);
  return { hash: derived.toString('hex'), salt };
}

export function verifyPin(pin: string, storedHash: string, storedSalt: string): boolean {
  const parsed = pinSchema.safeParse(pin);
  if (!parsed.success) return false;
  try {
    const candidate = crypto.scryptSync(parsed.data, storedSalt, SCRYPT_KEYLEN);
    const expected = Buffer.from(storedHash, 'hex');
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}
