import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FicheAffichage } from './affichage.models';
import { ApjFicheComponent } from './apj-fiche.component';

/** Équivalent Angular générique du conteneur PageConsulte. */
@Component({
  selector: 'apj-fiche-page',
  standalone: true,
  imports: [ApjFicheComponent],
  template: `
    <main class="page-shell">
      <header class="page-heading">
        <div>
          <p class="eyebrow">{{ rubrique }}</p>
          <h1>{{ titre }}</h1>
          @if (description) { <p class="description">{{ description }}</p> }
        </div>
        @if (modifiable) {
          <button type="button" (click)="modifier.emit()">Modifier</button>
        }
      </header>
      <section class="page-card">
        <apj-fiche [champs]="champs" />
      </section>
    </main>
  `,
  styles: [`
    .page-shell { max-width:72rem; margin:0 auto; padding:2rem 1.25rem; }
    .page-heading { display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem; }
    .eyebrow { margin:0 0 .35rem; color:#64748b; text-transform:uppercase; font-size:.8rem; letter-spacing:.08em; }
    h1 { margin:0; font-size:1.8rem; } .description { color:#64748b; }
    .page-card { padding:1.25rem; border:1px solid #e2e8f0; border-radius:.65rem; background:#fff; }
    button { padding:.6rem .9rem; border:0; border-radius:.4rem; background:#1d4ed8; color:white; font:inherit; cursor:pointer; }
  `],
})
export class ApjFichePageComponent {
  @Input() rubrique = 'Registres';
  @Input({ required: true }) titre!: string;
  @Input() description = '';
  @Input() champs: readonly FicheAffichage[] = [];
  @Input() modifiable = false;
  @Output() modifier = new EventEmitter<void>();
}
