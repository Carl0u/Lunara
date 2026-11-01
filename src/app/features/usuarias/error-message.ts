import { AppError } from '../../core/app-error';
import type { UsuariasRechazo } from './models';
import { USUARIAS_TEXTS } from './texts';

const ERRORS = USUARIAS_TEXTS.errors;

/** Qué decirle a la usuaria cuando la Edge Function `usuarias` no hizo el cambio. */
export function usuariasErrorMessage(error: unknown): string {
  if (!(error instanceof AppError)) return ERRORS.failed;
  switch (error.kind) {
    case 'offline':
      return ERRORS.offline;
    case 'duplicate':
      return ERRORS.usernameTaken;
    case 'not-found':
      return ERRORS.notFound;
    case 'rejected':
      return ERRORS.rejected[error.detail as UsuariasRechazo] ?? ERRORS.failed;
    default:
      return ERRORS.failed;
  }
}
