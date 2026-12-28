import { ResourceSurcharge } from '../../core/apj/models';
import { ResidenceDto } from './models';

export const residenceSurcharge: ResourceSurcharge<ResidenceDto> = {
  name: 'residences',
  label: 'Résidence',
  fields: [
    {
      name: 'id',
      label: 'Identifiant',
      helpText: 'Identifiant généré par le serveur.',
    },
    {
      name: 'idpersonne',
      label: 'Personne',
      placeholder: 'Rechercher une personne…',
      lookup: {
        minChars: 2,
        limit: 20,
        initialLabelField: 'personne',
      },
    },
    {
      name: 'idlogement',
      label: 'Logement',
      placeholder: 'Rechercher un logement…',
      lookup: {
        minChars: 2,
        limit: 20,
        initialLabelField: 'logementlib',
      },
    },
    { name: 'datedebut', label: 'Date de début' },
    { name: 'datefin', label: 'Date de fin' },
    {
      name: 'idactedebut',
      label: 'Acte de début',
      placeholder: 'Rechercher un acte…',
      lookup: { minChars: 2, limit: 20 },
      helpText: 'Acte lié au début de la résidence.',
    },
    { name: 'nom', label: 'Nom' },
    { name: 'prenom', label: 'Prénom' },
    { name: 'personne', label: 'Personne (libellé)' },
    { name: 'logementlib', label: 'Logement (libellé)' },
    { name: 'idfokontany', label: 'Fokontany (identifiant)' },
    { name: 'fokontanylib', label: 'Fokontany' },
    { name: 'idcommune', label: 'Commune (identifiant)' },
    { name: 'communelib', label: 'Commune' },
    { name: 'longitude', label: 'Longitude' },
    { name: 'latitude', label: 'Latitude' },
    { name: 'typeactelib', label: "Type d'acte de début" },
  ],
  pages: {
    recherche: {
      title: 'Résidences',
      criteria: [
        { name: 'idpersonne', order: 1 },
        { name: 'idlogement', order: 2 },
        { name: 'datedebut', order: 3 },
        { name: 'datefin', order: 4 },
      ],
      columns: [
        { key: 'id', sortable: true },
        { key: 'personne', label: 'Personne', sortable: false },
        { key: 'logementlib', label: 'Logement', sortable: false },
        { key: 'fokontanylib', label: 'Fokontany', sortable: false },
        { key: 'communelib', label: 'Commune', sortable: false },
        { key: 'datedebut', label: 'Début', sortable: true },
        { key: 'datefin', label: 'Fin', sortable: false },
        { key: 'typeactelib', label: "Type d'acte de début", sortable: false },
      ],
      pageSize: 25,
      createHref: '/apj/residences/nouvelle',
      createLabel: 'Nouvelle résidence',
    },
    consulte: {
      title: (residence) =>
        residence.personne ?? residence.nom ?? `Résidence ${residence.id}`,
      fields: [
        { name: 'id', order: 1 },
        { name: 'personne', label: 'Personne', order: 2 },
        { name: 'logementlib', label: 'Logement', order: 3 },
        { name: 'fokontanylib', label: 'Fokontany', order: 4 },
        { name: 'communelib', label: 'Commune', order: 5 },
        { name: 'datedebut', label: 'Date de début', order: 6 },
        { name: 'datefin', label: 'Date de fin', order: 7 },
        { name: 'idactedebut', label: 'Acte de début', order: 8 },
        { name: 'typeactelib', label: "Type d'acte de début", order: 9 },
        { name: 'longitude', order: 10 },
        { name: 'latitude', order: 11 },
      ],
      returnHref: '/apj/residences',
      editHref: (residence) =>
        `/apj/residences/${encodeURIComponent(residence.id)}/modifier`,
      actions: [
        {
          name: 'supprimer',
          label: 'Supprimer',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cette résidence ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouvelle résidence',
      editTitle: 'Modifier la résidence',
      submitLabel: 'Enregistrer la résidence',
    },
  },
};
