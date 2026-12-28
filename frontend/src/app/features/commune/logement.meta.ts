import { ResourceMeta } from '../../core/apj/models';
import { LogementDto } from './models';
import { formaterPoints } from './points-format';

export const logementMeta: ResourceMeta<LogementDto> = {
  name: 'logements',
  label: 'Logement',
  endpoint: '/apj/logements',
  capabilities: {
    list: true,
    read: true,
    create: true,
    update: true,
    delete: true,
  },
  fields: [
    { name: 'id', label: 'Identifiant', type: 'text' },
    {
      name: 'idfokontany',
      label: 'Fokontany',
      type: 'select',
      lookup: {
        resource: 'fokontany',
        valueField: 'id',
        labelField: 'nom',
        searchFields: ['nom'],
        minChars: 2,
        limit: 20,
        initialLabelField: 'fokontanylib',
      },
      validations: [{ type: 'required', message: 'Le fokontany est obligatoire.' }],
    },
    { name: 'nom', label: 'Nom / adresse', type: 'text' },
    {
      name: 'longitude',
      label: 'Longitude',
      type: 'number',
      validations: [
        { type: 'min', valeur: -180, message: 'La longitude doit être supérieure ou égale à -180.' },
        { type: 'max', valeur: 180, message: 'La longitude doit être inférieure ou égale à 180.' },
      ],
    },
    {
      name: 'latitude',
      label: 'Latitude',
      type: 'number',
      validations: [
        { type: 'min', valeur: -90, message: 'La latitude doit être supérieure ou égale à -90.' },
        { type: 'max', valeur: 90, message: 'La latitude doit être inférieure ou égale à 90.' },
      ],
    },
    { name: 'fokontanylib', label: 'Fokontany', type: 'text' },
    { name: 'idcommune', label: 'Commune (identifiant)', type: 'text' },
    { name: 'communelib', label: 'Commune', type: 'text' },
    { name: 'nombrepersonnes', label: 'Occupants actuels', type: 'number' },
    {
      name: 'points',
      label: 'Points géographiques',
      type: 'text',
      format: formaterPoints,
      helpText: 'Point construit depuis la longitude et la latitude du logement.',
    },
  ],
  pages: {
    recherche: {
      title: 'Logements',
      criteria: [{ name: 'nom' }, { name: 'idfokontany' }, { name: 'nombrepersonnes' }],
      columns: [
        { key: 'id', sortable: true },
        { key: 'nom', label: 'Nom / adresse', sortable: true },
        { key: 'fokontanylib', label: 'Fokontany', sortable: false },
        { key: 'nombrepersonnes', label: 'Occupants', sortable: true },
      ],
      links: [
        { label: 'Consulter', href: (logement) => `/apj/logements/${encodeURIComponent(logement.id)}` },
        { label: 'Modifier', href: (logement) => `/apj/logements/${encodeURIComponent(logement.id)}/modifier` },
      ],
      createHref: '/apj/logements/nouvelle',
      createLabel: 'Créer un logement',
    },
    consulte: {
      title: (logement) => logement.nom ?? `Logement ${logement.id}`,
      fields: [
        { name: 'id', order: 1 },
        { name: 'fokontanylib', label: 'Fokontany', order: 2 },
        { name: 'communelib', label: 'Commune', order: 3 },
        { name: 'nom', label: 'Nom / adresse', order: 4 },
        { name: 'longitude', order: 5 },
        { name: 'latitude', order: 6 },
        { name: 'nombrepersonnes', label: 'Occupants actuels', order: 7 },
        { name: 'points', order: 8 },
      ],
      lists: [
        {
          title: 'Liste des occupants actuels',
          emptyMessage: 'Aucun occupant actuel pour ce logement.',
          items: (logement) =>
            (logement.occupants ?? []).map((occupant) => ({
              label: occupant.personne,
              detail: occupant.idpersonne,
            })),
        },
      ],
      returnHref: '/apj/logements',
      editHref: (logement) => `/apj/logements/${encodeURIComponent(logement.id)}/modifier`,
      actions: [
        {
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/logements/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement ce logement ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouveau logement',
      editTitle: 'Modifier le logement',
      form: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'fokontanylib', visible: false, submit: false },
          { name: 'idfokontany', required: true, order: 1 },
          { name: 'nom', order: 2 },
          { name: 'longitude', order: 3 },
          { name: 'latitude', order: 4 },
        ],
      },
      submitLabel: 'Enregistrer le logement',
    },
  },
};
