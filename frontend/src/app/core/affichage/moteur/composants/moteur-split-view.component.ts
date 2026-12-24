import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { lireChemin } from '../engine';
import type {
  ActionDefinition,
  DefinitionListe,
  DefinitionSplitView,
} from '../modeles';
import { MoteurFicheComponent } from './moteur-fiche.component';
import { MoteurListeComponent } from './moteur-liste.component';

const LARGEUR_MIN = 25;
const LARGEUR_MAX = 60;
const LARGEUR_DEFAUT = 33.333;

/**
 * Vue divisée (`ApjSplitView`) : une liste déclarative (`DefinitionListe`) et
 * la fiche de la ligne sélectionnée dans un panneau latéral redimensionnable,
 * chargée de façon asynchrone par la source de la fiche. Un second clic sur la
 * même ligne, le bouton Fermer ou Échap referme le panneau.
 */
@Component({
  selector: 'apj-moteur-split-view',
  standalone: true,
  imports: [MoteurListeComponent, MoteurFicheComponent, RouterLink],
  template: `
    <div class="split" [class.ouvert]="selection() !== null" #conteneur>
      <div class="split-liste">
        <apj-moteur-liste [definition]="definitionEffective()" />
      </div>
      @if (selection(); as ligne) {
        <div
          class="split-resizer"
          role="separator"
          aria-orientation="vertical"
          aria-label="Redimensionner le panneau"
          [attr.aria-valuemin]="largeurMin"
          [attr.aria-valuemax]="largeurMax"
          [attr.aria-valuenow]="largeur()"
          tabindex="0"
          (mousedown)="debutRedimensionnement($event)"
          (keydown)="ajusterLargeur($event)"></div>
        <aside
          class="split-panneau"
          role="region"
          aria-label="Fiche de la ligne sélectionnée"
          [style.width.%]="largeur()">
          <header class="split-entete">
            <span class="split-titre">{{ titrePanneau() }}</span>
            <div class="split-actions">
              @if (hrefFiche(ligne); as href) {
                <a [routerLink]="href">Ouvrir</a>
              }
              <button type="button" aria-label="Fermer le panneau" (click)="fermer()">
                ×
              </button>
            </div>
          </header>
          <div class="split-contenu">
            @for (id of identifiantsDetail(); track id) {
              <apj-moteur-fiche
                [definition]="definition().fiche"
                [id]="id"
                (modifier)="modifierLigne.emit(ligne)" />
            }
          </div>
        </aside>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .split { display: flex; align-items: flex-start; position: relative; }
    .split-liste { flex: 1; min-width: 0; }
    .split-resizer {
      position: sticky;
      top: 0;
      align-self: stretch;
      flex: 0 0 6px;
      cursor: col-resize;
      background: transparent;
      transition: background .15s ease;
    }
    .split-resizer:hover, .split-resizer:focus-visible { background: rgba(16, 58, 142, .18); outline: none; }
    .split-panneau {
      position: sticky;
      top: 0;
      flex: 0 0 auto;
      max-height: 100vh;
      overflow: auto;
      border-left: 1px solid #e2e8f0;
      background: #fff;
      box-shadow: -4px 0 12px rgba(15, 23, 42, .06);
    }
    .split-entete {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .75rem;
      padding: .6rem .75rem;
      border-bottom: 1px solid #e2e8f0;
      background: #f8fafc;
    }
    .split-titre { font-weight: 600; color: #334155; font-size: .9rem; }
    .split-actions { display: flex; align-items: center; gap: .4rem; }
    .split-actions a { color: #1d4ed8; font-size: .85rem; }
    .split-actions button {
      width: 2rem;
      height: 2rem;
      border: 0;
      border-radius: .35rem;
      background: transparent;
      color: #334155;
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
    }
    .split-actions button:hover { background: #e2e8f0; }
    .split-contenu { min-width: 0; }
    @media (max-width: 768px) {
      .split-resizer { display: none; }
      .split-panneau {
        position: fixed;
        inset: 0;
        width: 100% !important;
        z-index: 100;
      }
    }
  `],
})
export class MoteurSplitViewComponent<T extends object> implements OnInit {
  readonly definition = input.required<DefinitionSplitView<T>>();
  readonly modifierLigne = output<T>();

  readonly largeurMin = LARGEUR_MIN;
  readonly largeurMax = LARGEUR_MAX;
  readonly largeur = signal(LARGEUR_DEFAUT);
  readonly selection = signal<T | null>(null);

  private readonly conteneur = viewChild<ElementRef<HTMLElement>>('conteneur');
  private readonly destroyRef = inject(DestroyRef);

  readonly definitionEffective = computed<DefinitionListe<T>>(() => {
    const { liste, libelleOuvrir } = this.definition();
    const action: ActionDefinition<T> = {
      id: 'split-ouvrir-panneau',
      libelle: libelleOuvrir ?? 'Consulter dans le panneau',
      ton: 'primaire',
      executer: (ligne) => this.ouvrir(ligne),
    };
    return {
      ...liste,
      actions: [...(liste.actions ?? []), action],
    };
  });

  readonly identifiantsDetail = computed<readonly string[]>(() => {
    const ligne = this.selection();
    if (!ligne) {
      return [];
    }
    const definition = this.definition();
    const cle = definition.cleDetail ?? definition.liste.cleLigne ?? 'id';
    const valeur = lireChemin(ligne, cle);
    return valeur === null || valeur === undefined ? [] : [String(valeur)];
  });

  readonly titrePanneau = computed(
    () => this.definition().titrePanneau ?? 'Fiche de la sélection',
  );

  ngOnInit(): void {
    const initiale = this.definition().largeurInitiale;
    if (initiale !== undefined) {
      this.largeur.set(this.borner(initiale));
    }
    const ecouteur = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.selection() !== null) {
        this.fermer();
      }
    };
    document.addEventListener('keydown', ecouteur);
    this.destroyRef.onDestroy(() => document.removeEventListener('keydown', ecouteur));
  }

  ouvrir(ligne: T): void {
    if (this.selection() === ligne) {
      this.fermer();
      return;
    }
    this.selection.set(ligne);
  }

  fermer(): void {
    this.selection.set(null);
  }

  hrefFiche(ligne: T): string | null {
    return this.definition().hrefFiche?.(ligne) ?? null;
  }

  debutRedimensionnement(event: MouseEvent): void {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    const zone = this.conteneur()?.nativeElement;
    if (!zone) {
      return;
    }
    const deplacer = (deplacement: MouseEvent) => {
      const rect = zone.getBoundingClientRect();
      if (rect.width <= 0) {
        return;
      }
      const largeurPx = rect.right - deplacement.clientX;
      this.largeur.set(this.borner((largeurPx / rect.width) * 100));
    };
    const terminer = () => {
      document.removeEventListener('mousemove', deplacer);
      document.removeEventListener('mouseup', terminer);
    };
    document.addEventListener('mousemove', deplacer);
    document.addEventListener('mouseup', terminer);
    this.destroyRef.onDestroy(terminer);
  }

  ajusterLargeur(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.largeur.update((largeur) => this.borner(largeur + 5));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.largeur.update((largeur) => this.borner(largeur - 5));
    }
  }

  private borner(largeur: number): number {
    return Math.max(LARGEUR_MIN, Math.min(LARGEUR_MAX, largeur));
  }
}
