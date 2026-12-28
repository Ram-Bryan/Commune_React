import { ResourceMeta } from '../../core/apj/models';
import { ResidenceDto } from './models';

const lookupActes = {
  resource: 'actes',
  valueField: 'id',
  labelField: 'designation',
  searchFields: ['typeactelib'],
  minChars: 2,
  limit: 20,
} as const;

export const residenceMeta: ResourceMeta<ResidenceDto> = {
  name: 'residences',
  label: 'Résidence',
  endpoint: '/apj/residences',
  capabilities: {
    list: true,
    read: true,
    create: true,
    update: true,
    delete: true,
  },
  fields: [
    {
      name: 'id',
      label: 'Identifiant',
      type: 'text',
      helpText: 'Identifiant généré par le serveur.',
    },
    {
      name: 'idpersonne',
      label: 'Personne',
      type: 'select',
      placeholder: 'Rechercher une personne…',
      lookup: {
        resource: 'personnes',
        valueField: 'id',
        labelField: 'nomcomplet',
        searchFields: ['nomcomplet'],
        minChars: 2,
        limit: 20,
        initialLabelField: 'personne',
      },
      validations: [{ type: 'required', message: 'La personne est obligatoire.' }],
    },
    {
      name: 'idlogement',
      label: 'Logement',
      type: 'select',
      placeholder: 'Rechercher un logement…',
      lookup: {
        resource: 'logements',
        valueField: 'id',
        labelField: 'nom',
        searchFields: ['nom'],
        minChars: 2,
        limit: 20,
        initialLabelField: 'logementlib',
      },
      validations: [{ type: 'required', message: 'Le logement est obligatoire.' }],
    },
    {
      name: 'datedebut',
      label: 'Date de début',
      type: 'date',
      validations: [{ type: 'required', message: 'La date de début est obligatoire.' }],
    },
    {
      name: 'datefin',
      label: 'Date de fin',
      type: 'date',
    },
    {
      name: 'idactedebut',
      label: 'Acte de début',
      type: 'select',
      placeholder: 'Rechercher un acte…',
      lookup: lookupActes,
      helpText: 'Acte lié au début de la résidence.',
    },
    { name: 'nom', label: 'Nom', type: 'text' },
    { name: 'prenom', label: 'Prénom', type: 'text' },
    { name: 'personne', label: 'Personne (libellé)', type: 'text' },
    { name: 'logementlib', label: 'Logement (libellé)', type: 'text' },
    { name: 'idfokontany', label: 'Fokontany (identifiant)', type: 'text' },
    { name: 'fokontanylib', label: 'Fokontany', type: 'text' },
    { name: 'idcommune', label: 'Commune (identifiant)', type: 'text' },
    { name: 'communelib', label: 'Commune', type: 'text' },
    { name: 'longitude', label: 'Longitude', type: 'number' },
    { name: 'latitude', label: 'Latitude', type: 'number' },
    { name: 'typeactelib', label: "Type d'acte de début", type: 'text' },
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
      links: [
        {
          label: 'Consulter',
          href: (residence) => `/apj/residences/${encodeURIComponent(residence.id)}`,
        },
        {
          label: 'Modifier',
          href: (residence) =>
            `/apj/residences/${encodeURIComponent(residence.id)}/modifier`,
        },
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
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/residences/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cette résidence ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouvelle résidence',
      editTitle: 'Modifier la résidence',
      form: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'personne', visible: false, submit: false },
          { name: 'logementlib', visible: false, submit: false },
          { name: 'idpersonne', required: true, order: 1 },
          { name: 'idlogement', required: true, order: 2 },
          { name: 'datedebut', required: true, order: 3 },
          { name: 'datefin', order: 4 },
          { name: 'idactedebut', order: 5 },
        ],
      },
      submitLabel: 'Enregistrer la résidence',
    },
  },
};
