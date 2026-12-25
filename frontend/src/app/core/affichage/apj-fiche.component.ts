import { Component, Input } from '@angular/core';
import { FicheAffichage } from './affichage.models';

@Component({
  selector: 'apj-fiche',
  standalone: true,
  template: `
    <dl class="apj-detail">
      @for (champ of champs; track champ.label) {
        <div><dt>{{ champ.label }}</dt><dd>{{ champ.value ?? '—' }}</dd></div>
      }
    </dl>
  `,
  styles: [`
    .apj-detail { width:min(760px,100%); margin:0; display:grid; grid-template-columns:minmax(140px,200px) 1fr; gap:0; }
    .apj-detail div { display:contents; }
    dt, dd { padding:13px 10px; border-bottom:1px solid var(--line, #c0c9be); }
    dt { color:var(--muted, #404941); font-size:13px; font-weight:700; }
    dd { margin:0; overflow-wrap:anywhere; }
  `],
})
export class ApjFicheComponent {
  @Input() champs: readonly FicheAffichage[] = [];
}
