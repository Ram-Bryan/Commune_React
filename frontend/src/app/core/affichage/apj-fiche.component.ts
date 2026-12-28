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
    .apj-detail {
      width: 100%;
      margin: 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 24px;
    }
    .apj-detail div {
      display: grid;
      gap: 4px;
      padding: 12px 0;
      border-bottom: 1px solid var(--line);
    }
    dt { color:var(--muted); font-size:12px; }
    dd { margin:0; overflow-wrap:anywhere; font-size:14px; }
    @media (max-width: 640px) {
      .apj-detail { grid-template-columns: 1fr; }
    }
  `],
})
export class ApjFicheComponent {
  @Input() champs: readonly FicheAffichage[] = [];
}
