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
    .apj-detail { margin:0; display:grid; grid-template-columns:repeat(auto-fit,minmax(15rem,1fr)); gap:.8rem 1.5rem; }
    .apj-detail div { padding:.75rem 0; border-bottom:1px solid #e2e8f0; }
    dt { color:#64748b; font-size:.9rem; } dd { margin:.25rem 0 0; font-weight:500; }
  `],
})
export class ApjFicheComponent {
  @Input() champs: readonly FicheAffichage[] = [];
}
