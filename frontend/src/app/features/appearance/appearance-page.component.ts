import { Component, computed, inject, signal } from '@angular/core';
import {
  APPEARANCE_FONTS,
  AppearanceFont,
  AppearanceService,
  AppearanceSettings,
} from '../../core/appearance/appearance.service';

@Component({
  selector: 'commune-appearance-page',
  standalone: true,
  template: `
    <header class="heading">
      <div>
        <h1>Apparence</h1>
        <p class="subtitle">Personnalisez les couleurs et la police de l’application.</p>
      </div>
    </header>

    <section class="appearance-card" aria-labelledby="appearance-options">
      <h2 id="appearance-options">Options du thème</h2>
      <div class="form-grid">
        <label>
          Couleur principale
          <span class="color-control">
            <input
              type="color"
              [value]="couleurPrincipale()"
              (input)="changerCouleur('primary', $event)"
            />
            <span>{{ couleurPrincipale() }}</span>
          </span>
        </label>
        <label>
          Couleur d’accent
          <span class="color-control">
            <input
              type="color"
              [value]="couleurAccent()"
              (input)="changerCouleur('accent', $event)"
            />
            <span>{{ couleurAccent() }}</span>
          </span>
        </label>
        <label class="font-field">
          Police
          <select [value]="police()" (change)="changerPolice($event)">
            @for (option of polices; track option.id) {
              <option [value]="option.id">{{ option.label }}</option>
            }
          </select>
        </label>
      </div>

      <section
        class="preview"
        aria-label="Aperçu du thème"
        [style.--preview-primary]="couleurPrincipale()"
        [style.--preview-primary-text]="texteSurPrincipale()"
        [style.--preview-accent]="couleurAccent()"
        [style.--preview-accent-text]="texteSurAccent()"
        [style.font-family]="famillePolice()"
      >
        <header class="preview-header">
          <strong>Commune Civique</strong>
          <span>État civil &amp; territoire</span>
        </header>
        <div class="preview-content">
          <h3>Aperçu en direct</h3>
          <p>Les couleurs et la police choisies sont appliquées immédiatement.</p>
          <button type="button">Action principale</button>
          <span class="accent-chip">Élément accentué</span>
        </div>
      </section>

      <div class="actions">
        <button type="button" class="button button-primary" (click)="enregistrer()">
          Enregistrer
        </button>
        <button type="button" class="button button-secondary" (click)="reinitialiser()">
          Réinitialiser
        </button>
      </div>
      @if (message()) {
        <p class="feedback" role="status" aria-live="polite">{{ message() }}</p>
      }
      @if (apparence.persistenceError(); as error) {
        <p class="error" role="alert">{{ error }}</p>
      }
    </section>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100%;
      padding: 28px 24px 46px;
      color: var(--ink);
      background: var(--paper);
    }
    .heading { margin: 0 0 20px; }
    h1, h2, h3 { font-family: var(--font-display); }
    h1 { margin: 0; font-size: 28px; line-height: 34px; }
    h2 { margin: 0 0 20px; font-size: 18px; }
    .subtitle { margin: 6px 0 0; color: var(--muted); }
    .appearance-card {
      max-width: 860px;
      padding: 24px;
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--surface);
    }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
    }
    label { display: grid; gap: 8px; font-size: 13px; font-weight: 600; }
    .color-control {
      min-height: 42px;
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--muted);
      font-weight: 400;
    }
    input[type='color'] {
      width: 52px;
      height: 42px;
      padding: 3px;
      border: 1px solid var(--line);
      border-radius: 4px;
      background: var(--surface);
      cursor: pointer;
    }
    select {
      min-height: 42px;
      padding: 8px 10px;
      border: 1px solid var(--line);
      border-radius: 4px;
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-weight: 400;
    }
    .preview {
      margin-top: 28px;
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: 6px;
    }
    .preview-header {
      min-height: 58px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 18px;
      background: var(--preview-primary);
      color: var(--preview-primary-text);
    }
    .preview-header span { font-size: 12px; opacity: .9; }
    .preview-content { padding: 18px; background: var(--surface); }
    .preview-content h3 { margin: 0; font-size: 18px; }
    .preview-content p { color: var(--muted); }
    .preview-content button {
      min-height: 38px;
      margin-right: 10px;
      padding: 8px 12px;
      border: 0;
      border-radius: 4px;
      background: var(--preview-primary);
      color: var(--preview-primary-text);
      font: inherit;
      font-weight: 600;
    }
    .accent-chip {
      display: inline-block;
      padding: 8px 10px;
      border-radius: 4px;
      background: var(--preview-accent);
      color: var(--preview-accent-text);
      font-size: 13px;
    }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
    .button {
      min-height: 40px;
      padding: 9px 14px;
      border: 1px solid transparent;
      border-radius: 4px;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .button-primary { background: var(--primary); color: var(--primary-contrast); }
    .button-secondary {
      border-color: var(--line);
      background: var(--surface);
      color: var(--ink);
    }
    .feedback, .error { margin: 14px 0 0; font-size: 13px; }
    .feedback { color: var(--muted); }
    .error { color: var(--danger); }
    @media (max-width: 640px) {
      :host { padding: 20px 16px 32px; }
      .appearance-card { padding: 18px; }
      .form-grid { grid-template-columns: 1fr; }
      .preview-header { align-items: flex-start; flex-direction: column; }
    }
  `],
})
export class AppearancePageComponent {
  readonly apparence = inject(AppearanceService);
  readonly polices = APPEARANCE_FONTS;
  readonly couleurPrincipale = signal(this.apparence.settings().primary);
  readonly couleurAccent = signal(this.apparence.settings().accent);
  readonly police = signal<AppearanceFont>(this.apparence.settings().font);
  readonly message = signal('');
  readonly texteSurPrincipale = computed(() =>
    this.apparence.couleurTexte(this.couleurPrincipale()),
  );
  readonly texteSurAccent = computed(() =>
    this.apparence.couleurTexte(this.couleurAccent()),
  );
  readonly famillePolice = computed(() =>
    this.polices.find((option) => option.id === this.police())?.family ?? 'Arial, sans-serif',
  );

  changerCouleur(type: 'primary' | 'accent', event: Event): void {
    const valeur = (event.target as HTMLInputElement).value;
    if (type === 'primary') this.couleurPrincipale.set(valeur);
    else this.couleurAccent.set(valeur);
    this.appliquerApercu();
  }

  changerPolice(event: Event): void {
    const valeur = (event.target as HTMLSelectElement).value;
    const option = this.polices.find((candidate) => candidate.id === valeur);
    if (!option) return;
    this.police.set(option.id);
    this.appliquerApercu();
  }

  enregistrer(): void {
    this.message.set(
      this.apparence.enregistrer(this.preferences())
        ? 'Préférences enregistrées.'
        : '',
    );
  }

  reinitialiser(): void {
    const enregistre = this.apparence.reinitialiser();
    const defaults = this.apparence.settings();
    this.couleurPrincipale.set(defaults.primary);
    this.couleurAccent.set(defaults.accent);
    this.police.set(defaults.font);
    this.message.set(enregistre ? 'Apparence réinitialisée.' : '');
  }

  private appliquerApercu(): void {
    this.message.set('');
    this.apparence.appliquer(this.preferences());
  }

  private preferences(): AppearanceSettings {
    return {
      primary: this.couleurPrincipale(),
      accent: this.couleurAccent(),
      font: this.police(),
    };
  }
}
