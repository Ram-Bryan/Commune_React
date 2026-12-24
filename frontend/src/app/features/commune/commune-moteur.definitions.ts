import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../core/api/api.config';
import {
  ChampDefinition,
  DefinitionFiche,
  DefinitionFormulaire,
  DefinitionListe,
  ModeEcran,
  SourceDonnees,
  creerSourceHttp,
} from '../../core/affichage/moteur';
import { CommuneDto } from './commune-api.models';

export function sourceCommunes(http: HttpClient): SourceDonnees<CommuneDto> {
  return creerSourceHttp<CommuneDto>(http, {
    baseUrl: `${API_BASE_URL}/communes`,
  });
}

export const champsCommune: readonly ChampDefinition[] = [
  {
    nom: 'nom',
    libelle: 'Nom',
    type: 'text',
    requis: true,
    placeholder: 'Nom de la commune',
    valider: (valeur) => {
      if (typeof valeur === 'string' && valeur.trim().length > 255) {
        return 'Le nom ne doit pas dépasser 255 caractères.';
      }
      return null;
    },
  },
];

export interface OptionsEcransCommunes {
  /** Base des routes de consultation, modification et création. */
  basePath?: string;
  description?: string;
  creerLibelle?: string;
  libelleEnregistrer?: string;
  titreFiche?: string;
}

export function definitionListeCommunes(
  source: SourceDonnees<CommuneDto>,
  options: OptionsEcransCommunes = {},
): DefinitionListe<CommuneDto> {
  const basePath = options.basePath ?? '/commune/communes-moteur';
  return {
    type: 'liste',
    id: 'communes-pilote',
    titre: 'Communes',
    rubrique: 'Registres',
    description:
      options.description ??
      'Recherche et consultation des communes via le moteur d’affichage.',
    source,
    criteres: [
      { nom: 'nom', libelle: 'Nom', type: 'text', placeholder: 'Nom de la commune' },
    ],
    colonnes: [
      { cle: 'id', libelle: 'Identifiant' },
      { cle: 'nom', libelle: 'Nom' },
    ],
    actions: [
      {
        id: 'consulter',
        libelle: 'Consulter',
        href: (commune) => `${basePath}/${encodeURIComponent(commune.id)}`,
      },
      {
        id: 'modifier',
        libelle: 'Modifier',
        href: (commune) =>
          `${basePath}/${encodeURIComponent(commune.id)}/modifier`,
      },
    ],
    pagination: { taille: 25 },
    creerHref: `${basePath}/nouvelle`,
    creerLibelle: options.creerLibelle ?? 'Nouvelle commune',
    cleLigne: 'id',
    messageVide: 'Aucune commune reçue du serveur.',
  };
}

export function definitionFormulaireCommune(
  source: SourceDonnees<CommuneDto>,
  mode: ModeEcran = 'creation',
  options: OptionsEcransCommunes = {},
): DefinitionFormulaire<CommuneDto> {
  const modification = mode === 'modification';
  return {
    type: 'formulaire',
    id: 'commune-formulaire-pilote',
    titre: modification ? 'Modifier une commune' : 'Nouvelle commune',
    rubrique: 'Registres',
    description: 'Renseignez le nom de la commune.',
    source,
    champs: champsCommune,
    mode,
    libelleEnregistrer:
      options.libelleEnregistrer ??
      (modification ? 'Enregistrer les modifications' : 'Créer la commune'),
  };
}

export function definitionFicheCommune(
  source: SourceDonnees<CommuneDto>,
  options: OptionsEcransCommunes = {},
): DefinitionFiche<CommuneDto> {
  return {
    type: 'fiche',
    id: 'commune-fiche-pilote',
    titre: options.titreFiche ?? ((commune) => commune.nom),
    rubrique: 'Registres',
    description: 'Détails de la commune sélectionnée.',
    source,
    champs: [
      { nom: 'id', libelle: 'Identifiant' },
      { nom: 'nom', libelle: 'Nom' },
    ],
    modifiable: true,
  };
}
