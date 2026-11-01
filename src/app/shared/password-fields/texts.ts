import type { PasswordRule } from '../../core/auth/password-rules';

export const PASSWORD_FIELDS_TEXTS = {
  newLabel: 'Contraseña nueva',
  confirmLabel: 'Repite la contraseña nueva',
  show: 'Mostrar',
  hide: 'Ocultar',
  showLabel: 'Mostrar las contraseñas',
  rulesTitle: 'Debe tener:',
  rules: {
    length: 'De 8 a 72 caracteres',
    upper: 'Una letra mayúscula',
    lower: 'Una letra minúscula',
    digit: 'Un número',
    symbol: 'Un símbolo, como - . ! @ # (la ñ, ¿ y ¡ no cuentan)',
  } satisfies Record<PasswordRule, string>,
  met: 'cumplido',
  pending: 'falta',
  mismatch: 'Las dos contraseñas no coinciden.',
} as const;
