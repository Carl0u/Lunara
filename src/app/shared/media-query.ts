import { DestroyRef, inject, signal, type Signal } from '@angular/core';

/**
 * Señal que sigue una media query (por ejemplo, "(min-width: 1024px)"). Debe llamarse en un
 * contexto de inyección. Sin `matchMedia` (pruebas en jsdom) devuelve siempre false.
 */
export function injectMediaQuery(query: string): Signal<boolean> {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return signal(false).asReadonly();
  }
  const list = window.matchMedia(query);
  const matches = signal(list.matches);
  const onChange = (event: MediaQueryListEvent) => matches.set(event.matches);
  list.addEventListener('change', onChange);
  inject(DestroyRef).onDestroy(() => list.removeEventListener('change', onChange));
  return matches.asReadonly();
}

/** Quien pidió menos movimiento en su sistema no recibe desplazamientos animados. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}
