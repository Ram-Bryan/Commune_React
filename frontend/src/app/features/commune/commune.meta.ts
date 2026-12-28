import { ResourceMeta } from '../../core/apj/models';
import { CommuneDto } from './models';
import { formaterPoints } from './points-format';

export const communeFields = [
  {
    name: 'id',
    label: 'Identifiant',
    type: 'text',
    helpText: 'Identifiant généré par le serveur.',
  },
  {
    name: 'nom',
    label: 'Nom',
    type: 'text',
    placeholder: 'Nom de la commune',
    helpText: 'Nom officiel de la commune.',
    validations: [
      {
        type: 'required',
        message: 'Le nom de la commune est obligatoire.',
      },
      {
        type: 'maxLength',
        valeur: 255,
        message: 'Le nom ne doit pas dépasser 255 caractères.',
      },
    ],
  },
  {
    name: 'points',
    label: 'Points géographiques',
    type: 'hidden',
    format: formaterPoints,
    helpText: 'Coordonnées issues de la géométrie enregistrée côté serveur.',
  },
] as const;

export const communeMeta: ResourceMeta<CommuneDto> = {
  name: 'communes',
  label: 'Commune',
  endpoint: '/apj/communes',
  capabilities: {
    list: true,
    read: true,
    create: true,
    update: true,
    delete: true,
  },
  fields: communeFields,
  pages: {
    recherche: {
      title: 'Communes',
      criteria: [{ name: 'nom', order: 1 }],
      columns: [
        { key: 'id', sortable: true, align: 'left' },
        { key: 'nom', sortable: true, align: 'left' },
      ],
      links: [
        {
          label: 'Consulter',
          href: (commune) => `/apj/communes/${encodeURIComponent(commune.id)}`,
        },
        {
          label: 'Modifier',
          href: (commune) => `/apj/communes/${encodeURIComponent(commune.id)}/modifier`,
        },
      ],
      pageSize: 25,
      createHref: '/apj/communes/nouvelle',
      createLabel: 'Créer une commune',
    },
    consulte: {
      title: (commune) => commune.nom,
      returnHref: '/apj/communes',
      editHref: (commune) => `/apj/communes/${encodeURIComponent(commune.id)}/modifier`,
      fields: [
        { name: 'id', order: 1 },
        { name: 'nom', order: 2 },
        { name: 'points', order: 3 },
      ],
      actions: [
        {
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/communes/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cette commune ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouvelle commune',
      editTitle: 'Modifier la commune',
      form: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'nom', required: true, order: 1 },
          { name: 'points', visible: false },
        ],
      },
      submitLabel: 'Créer la commune',
    },
  },
};
