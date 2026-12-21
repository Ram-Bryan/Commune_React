import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ChampAffichage } from './affichage.models';
import { ApjFormulaireComponent } from './apj-formulaire.component';

/** Équivalent Angular générique du conteneur PageInsert. */
@Component({
  selector: 'apj-form-page',
  standalone: true,
  imports: [ApjFormulaireComponent],
  template: `
    <main class="page-shell">
      <header class="page-heading">
        <div>
          <p class="eyebrow">{{ rubrique }}</p>
          <h1>{{ titre }}</h1>
          @if (description) { <p class="description">{{ description }}</p> }
        </div>
      </header>
      @if (erreur) { <p class="error" role="alert">{{ erreur }}</p> }
      <section class="page-card">
        <apj-formulaire
          [champs]="champs"
          [valeurs]="valeursInitiales"
          [libelleAction]="libelleAction"
          [envoiEnCours]="envoiEnCours"
          (enregistrer)="enregistrer.emit($event)"
          (annuler)="annuler.emit()" />
      </section>
    </main>
  `,
  styles: [`
    .page-shell { max-width:72rem; margin:0 auto; padding:2rem 1.25rem; }
    .page-heading { margin-bottom:1.5rem; } .eyebrow { margin:0 0 .35rem; color:#64748b; text-transform:uppercase; font-size:.8rem; letter-spacing:.08em; }
    h1 { margin:0; font-size:1.8rem; } .description { color:#64748b; }
    .page-card { padding:1.25rem; border:1px solid #e2e8f0; border-radius:.65rem; background:#fff; }
    .error { padding:.75rem 1rem; border-radius:.4rem; background:#fee2e2; color:#991b1b; }
  `],
})
export class ApjFormPageComponent {
  @Input() rubrique = 'Registres';
  @Input({ required: true }) titre!: string;
  @Input() description = '';
  @Input() champs: readonly ChampAffichage[] = [];
  @Input() valeursInitiales: Record<string, string> = {};
  @Input() libelleAction = 'Enregistrer';
  @Input() envoiEnCours = false;
  @Input() erreur = '';

  @Output() enregistrer = new EventEmitter<Record<string, string>>();
  @Output() annuler = new EventEmitter<void>();
}
