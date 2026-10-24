import { Component } from '@angular/core';
import { DEMO_NOTICE_TEXTS } from './texts';

/** Aviso permanente de la demo (seguridad-y-datos.md). */
@Component({
  selector: 'app-demo-notice',
  host: { class: 'block shrink-0' },
  template: `
    <p
      role="note"
      class="border-b border-amber-300 bg-amber-100 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-center text-sm font-semibold text-amber-950"
    >
      {{ texts.notice }}
    </p>
  `,
})
export class DemoNotice {
  protected readonly texts = DEMO_NOTICE_TEXTS;
}
