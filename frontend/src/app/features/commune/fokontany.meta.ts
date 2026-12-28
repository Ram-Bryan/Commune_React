import { ResourceMeta } from '../../core/apj/models';
import { FokontanyDto } from './models';
import { formaterPoints } from './points-format';

export const fokontanyMeta: ResourceMeta<FokontanyDto> = {
  name: 'fokontany',
  label: 'Fokontany',
  endpoint: '/apj/fokontany',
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
      name: 'idcommune',
      label: 'Commune',
      type: 'select',
      lookup: {
        resource: 'communes',
        valueField: 'id',
        labelField: 'nom',
        searchFields: ['nom'],
        minChars: 2,
        limit: 20,
        initialLabelField: 'communelib',
      },
    },
    {
      name: 'nom',
      label: 'Nom',
      type: 'text',
      placeholder: 'Nom du fokontany',
      validations: [
        {
          type: 'maxLength',
          valeur: 255,
          message: 'Le nom ne doit pas dépasser 255 caractères.',
        },
      ],
    },
    { name: 'communelib', label: 'Commune', type: 'text' },
    { name: 'nombrelogements', label: 'Nombre de logements', type: 'number' },
    {
      name: 'points',
      label: 'Points géographiques',
      type: 'hidden',
      format: formaterPoints,
      helpText: 'Coordonnées issues de la géométrie enregistrée côté serveur.',
    },
  ],
  pages: {
    recherche: {
      title: 'Fokontany',
      criteria: [{ name: 'nom', order: 1 }, { name: 'idcommune', order: 2 }],
      columns: [
        { key: 'id', sortable: true },
        { key: 'nom', sortable: true },
        { key: 'communelib', label: 'Commune', sortable: false },
      ],
      links: [
        {
          label: 'Consulter',
          href: (fokontany) => `/apj/fokontany/${encodeURIComponent(fokontany.id)}`,
        },
        {
          label: 'Modifier',
          href: (fokontany) =>
            `/apj/fokontany/${encodeURIComponent(fokontany.id)}/modifier`,
        },
      ],
      pageSize: 25,
      createHref: '/apj/fokontany/nouvelle',
      createLabel: 'Créer un fokontany',
    },
    consulte: {
      title: (fokontany) => fokontany.nom,
      returnHref: '/apj/fokontany',
      editHref: (fokontany) => `/apj/fokontany/${encodeURIComponent(fokontany.id)}/modifier`,
      fields: [
        { name: 'id', order: 1 },
        { name: 'nom', order: 2 },
        { name: 'communelib', label: 'Commune', order: 3 },
        { name: 'nombrelogements', label: 'Nombre de logements', order: 4 },
        { name: 'points', order: 5 },
      ],
      actions: [
        {
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/fokontany/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement ce fokontany ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouveau fokontany',
      editTitle: 'Modifier le fokontany',
      form: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'communelib', visible: false, submit: false },
          { name: 'idcommune', label: 'Commune', required: true, order: 1 },
          { name: 'nom', required: true, order: 2 },
          { name: 'points', visible: false },
        ],
      },
      submitLabel: 'Créer le fokontany',
    },
  },
};
