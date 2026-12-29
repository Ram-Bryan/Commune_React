import { Component, computed, inject, signal } from '@angular/core';
import {
  APPEARANCE_FONTS,
  APPEARANCE_THEMES,
  AppearanceFont,
  AppearanceService,
  AppearanceSettings,
  AppearanceTheme,
} from '../../core/appearance/appearance.service';

@Component({
  selector: 'commune-appearance-page',
  standalone: true,
  template: `
    <header class="heading">
      <div>
        <h1>Apparence</h1>
        <p class="subtitle">Personnalisez le mode d’apparence, les couleurs et la police de l’application.</p>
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
        <label>
          Mode d’apparence
          <select [value]="theme()" (change)="changerTheme($event)">
            @for (option of themes; track option.id) {
              <option [value]="option.id">{{ option.label }}</option>
            }
          </select>
        </label>
        <label>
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
          <p>Les choix d’apparence sont appliqués immédiatement.</p>
          <span class="preview-button" aria-hidden="true">Action principale</span>
          <span class="accent-chip" aria-hidden="true">Élément accentué</span>
        </div>
      </section>

      <div class="actions">
        <button type="button" class="button button-primary" (click)="enregistrer()">
          Enregistrer les préférences
        </button>
        <button type="button" class="button button-secondary" (click)="reinitialiser()">
          Rétablir par défaut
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
      padding: var(--page-pad-y) var(--page-pad-x) 48px;
      color: var(--ink);
      background: var(--paper);
    }
    .heading { margin: 0 0 20px; }
    h1, h2, h3 { font-family: var(--font-display); }
    h1 { margin: 0; font-size: 1.75rem; line-height: 1.15; }
    h2 { margin: 0 0 20px; font-size: 1.25rem; }
    .subtitle { margin: 8px 0 0; color: var(--muted); font-size: 0.9375rem; }
    .appearance-card {
      max-width: 860px;
      padding: 24px;
      border: 1px solid var(--separator);
      border-radius: var(--radius-card);
      background: var(--surface);
    }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
    }
    label { display: grid; gap: 6px; font-size: 0.8125rem; font-weight: 600; }
    .color-control {
      min-height: var(--control-height);
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--muted);
      font-size: 0.9375rem;
      font-weight: 400;
      font-variant-numeric: tabular-nums;
    }
    input[type='color'] {
      width: 52px;
      height: var(--control-height);
      padding: 3px;
      border: 1px solid var(--outline);
      border-radius: var(--radius-row);
      background: var(--surface);
      cursor: pointer;
    }
    select {
      min-height: var(--control-height);
      padding: 0 10px;
      border: 1px solid var(--outline);
      border-radius: var(--radius-control);
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-size: 1rem;
      font-weight: 400;
    }
    .preview {
      margin-top: 28px;
      overflow: hidden;
      border: 1px solid var(--separator);
      border-radius: var(--radius-control);
    }
    .preview-header {
      min-height: 60px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 18px;
      background: var(--preview-primary);
      color: var(--preview-primary-text);
    }
    .preview-header span { font-size: 0.8125rem; opacity: .9; }
    .preview-content { padding: 20px; background: var(--surface); }
    .preview-content h3 { margin: 0; font-size: 1.125rem; }
    .preview-content p { color: var(--muted); font-size: 0.9375rem; }
    .preview-button {
      display: inline-flex;
      align-items: center;
      min-height: var(--control-height);
      margin-right: 10px;
      padding: 0 14px;
      border-radius: var(--radius-row);
      background: var(--preview-primary);
      color: var(--preview-primary-text);
      font-size: 0.9375rem;
      font-weight: 600;
    }
    .accent-chip {
      display: inline-flex;
      align-items: center;
      min-height: 36px;
      padding: 0 12px;
      border-radius: var(--radius-row);
      background: var(--preview-accent);
      color: var(--preview-accent-text);
      font-size: 0.8125rem;
      font-weight: 600;
    }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
    .button {
      min-height: var(--control-height);
      padding: 0 18px;
      border: 1px solid transparent;
      border-radius: var(--radius-control);
      font: inherit;
      font-size: 0.9375rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 150ms ease;
    }
    .button-primary { background: var(--primary); color: var(--primary-contrast); }
    .button-primary:hover {
      background: var(--primary-hover);
      color: var(--primary-hover-contrast);
    }
    .button-secondary {
      border-color: var(--outline);
      background: var(--surface);
      color: var(--ink);
    }
    .button-secondary:hover { background: var(--surface-low); }
    .feedback, .error { margin: 14px 0 0; font-size: 0.875rem; }
    .feedback { color: var(--muted); }
    .error {
      padding: 12px 16px;
      border: 1px solid var(--danger-border);
      border-radius: var(--radius-control);
      background: var(--danger-surface);
      color: var(--danger-ink);
    }
    @media (max-width: 640px) {
      :host { padding: 20px 16px 32px; }
      .appearance-card { padding: 18px 16px; }
      .form-grid { grid-template-columns: 1fr; }
      .preview-header { align-items: flex-start; flex-direction: column; }
      .actions .button { flex: 1 1 auto; }
    }
  `],
})
export class AppearancePageComponent {
  readonly apparence = inject(AppearanceService);
  readonly polices = APPEARANCE_FONTS;
  readonly themes = APPEARANCE_THEMES;
  readonly couleurPrincipale = signal(this.apparence.settings().primary);
  readonly couleurAccent = signal(this.apparence.settings().accent);
  readonly police = signal<AppearanceFont>(this.apparence.settings().font);
  readonly theme = signal<AppearanceTheme>(this.apparence.settings().theme);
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

  changerTheme(event: Event): void {
    const valeur = (event.target as HTMLSelectElement).value;
    const option = this.themes.find((candidate) => candidate.id === valeur);
    if (!option) return;
    this.theme.set(option.id);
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
    this.theme.set(defaults.theme);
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
      theme: this.theme(),
    };
  }
}
