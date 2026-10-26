import type { CanDeactivateFn } from '@angular/router';

/** Pantalla con un formulario que se guarda con un botón. */
export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
  /** Pregunta para confirmar la salida sin guardar. */
  readonly leaveConfirm: string;
}

/** Avisa antes de salir de una pantalla con cambios sin guardar (otra pestaña, otra sección). */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (screen) =>
  !screen.hasUnsavedChanges() || confirm(screen.leaveConfirm);
