import { ResourceMeta } from '../../core/apj/models';
import { TypeActeNecessaireDto } from './models';

const lookupTypesActes = {
  resource: 'types-actes',
  valueField: 'id',
  labelField: 'nom',
  searchFields: ['nom'],
  minChars: 2,
  limit: 20,
} as const;

export const typeActeNecessaireMeta: ResourceMeta<TypeActeNecessaireDto> = {
  name: 'types-actes-necessaires',
  label: "Acte nécessaire",
  endpoint: '/apj/types-actes-necessaires',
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
      name: 'idtypemere',
      label: "Type d'acte mère",
      type: 'select',
      lookup: lookupTypesActes,
      validations: [
        { type: 'required', message: "Le type d'acte mère est obligatoire." },
      ],
      helpText:
        'Les deux types doivent être distincts et ne pas créer de cycle ; le serveur refuse ces cas.',
    },
    {
      name: 'idtyperequis',
      label: "Type d'acte requis",
      type: 'select',
      lookup: lookupTypesActes,
      validations: [
        { type: 'required', message: "Le type d'acte requis est obligatoire." },
      ],
      helpText:
        'Une même dépendance ne peut être déclarée deux fois ; le serveur refuse les doublons.',
    },
  ],
  pages: {
    recherche: {
      title: "Actes nécessaires",
      criteria: [
        { name: 'idtypemere', order: 1 },
        { name: 'idtyperequis', order: 2 },
      ],
      columns: [
        { key: 'id', sortable: true },
        {
          key: 'idtypemere',
          label: "Type d'acte mère (identifiant)",
          sortable: false,
        },
        {
          key: 'idtyperequis',
          label: "Type d'acte requis (identifiant)",
          sortable: false,
        },
      ],
      links: [
        {
          label: 'Consulter',
          href: (necessaire) =>
            `/apj/types-actes-necessaires/${encodeURIComponent(necessaire.id)}`,
        },
        {
          label: 'Modifier',
          href: (necessaire) =>
            `/apj/types-actes-necessaires/${encodeURIComponent(necessaire.id)}/modifier`,
        },
      ],
      pageSize: 25,
      createHref: '/apj/types-actes-necessaires/nouvelle',
      createLabel: 'Nouvelle dépendance',
    },
    consulte: {
      title: (necessaire) => `${necessaire.idtypemere} → ${necessaire.idtyperequis}`,
      fields: [
        { name: 'id', order: 1 },
        {
          name: 'idtypemere',
          label: "Type d'acte mère (identifiant)",
          order: 2,
        },
        {
          name: 'idtyperequis',
          label: "Type d'acte requis (identifiant)",
          order: 3,
        },
      ],
      returnHref: '/apj/types-actes-necessaires',
      editHref: (necessaire) =>
        `/apj/types-actes-necessaires/${encodeURIComponent(necessaire.id)}/modifier`,
      actions: [
        {
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/types-actes-necessaires/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cette dépendance ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: "Nouvelle dépendance d'actes",
      editTitle: "Modifier la dépendance d'actes",
      form: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'idtypemere', required: true, order: 1 },
          { name: 'idtyperequis', required: true, order: 2 },
        ],
      },
      submitLabel: 'Enregistrer la dépendance',
    },
  },
};
