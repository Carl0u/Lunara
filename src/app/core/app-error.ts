/**
 * Errores de la app con un mismo modelo en todos los servicios: la pantalla decide qué decir según
 * el tipo, no según el código de Supabase.
 * - duplicate: ya existe (restricción única).
 * - not-found: el registro no existe o no es de esta clínica.
 * - conflict: alguien lo cambió en otro dispositivo después de abrirlo.
 * - offline: no hubo conexión.
 * - rejected: el servidor no lo permitió por una regla del negocio (en `detail`, cuál).
 * - failed: cualquier otro error.
 */
export type AppErrorKind =
  'duplicate' | 'not-found' | 'conflict' | 'offline' | 'rejected' | 'failed';

export class AppError<Detail = null> extends Error {
  constructor(
    readonly kind: AppErrorKind,
    readonly detail: Detail | null = null,
    options?: { cause?: unknown },
  ) {
    super(kind, options);
    this.name = 'AppError';
  }
}

/** Código de Postgres para una restricción única violada. */
const UNIQUE_VIOLATION = '23505';
/** PostgREST: `.single()` no encontró ninguna fila. */
const NO_ROWS = 'PGRST116';

/** Traduce un error de Supabase (o de la red) al modelo de la app. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error as AppError;
  if (!navigator.onLine || isNetworkError(error))
    return new AppError('offline', null, { cause: error });
  const code = (error as { code?: string } | null)?.code;
  if (code === UNIQUE_VIOLATION) return new AppError('duplicate', null, { cause: error });
  if (code === NO_ROWS) return new AppError('not-found', null, { cause: error });
  return new AppError('failed', null, { cause: error });
}

export function isAppError(error: unknown, kind: AppErrorKind): error is AppError<unknown> {
  return error instanceof AppError && error.kind === kind;
}

/** fetch rechaza con TypeError cuando no llega a haber respuesta (sin red, DNS, CORS). */
function isNetworkError(error: unknown): boolean {
  const message = (error as { message?: string } | null)?.message ?? '';
  return error instanceof TypeError || /failed to fetch|network|load failed/i.test(message);
}
