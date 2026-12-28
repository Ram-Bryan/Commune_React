import { ResourceMeta } from '../../core/apj/models';
import { MariageDto } from './models';

const lookupPersonnes = {
  resource: 'personnes',
  valueField: 'id',
  labelField: 'nomcomplet',
  searchFields: ['nomcomplet'],
  minChars: 2,
  limit: 20,
} as const;

const lookupActes = {
  resource: 'actes',
  valueField: 'id',
  labelField: 'designation',
  searchFields: ['typeactelib'],
  minChars: 2,
  limit: 20,
} as const;

export const mariageMeta: ResourceMeta<MariageDto> = {
  name: 'mariages',
  label: 'Mariage',
  endpoint: '/apj/mariages',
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
      name: 'idconjoint1',
      label: 'Premier conjoint',
      type: 'select',
      placeholder: 'Rechercher une personne…',
      lookup: lookupPersonnes,
      validations: [
        { type: 'required', message: 'Le premier conjoint est obligatoire.' },
      ],
    },
    {
      name: 'idconjoint2',
      label: 'Second conjoint',
      type: 'select',
      placeholder: 'Rechercher une personne…',
      lookup: lookupPersonnes,
      validations: [
        { type: 'required', message: 'Le second conjoint est obligatoire.' },
      ],
      helpText: 'Les deux conjoints doivent être distincts et sans mariage ouvert.',
    },
    {
      name: 'datedebut',
      label: 'Date de début',
      type: 'date',
      validations: [
        { type: 'required', message: 'La date de début du mariage est obligatoire.' },
      ],
    },
    {
      name: 'idactedebut',
      label: 'Acte de début',
      type: 'select',
      placeholder: 'Rechercher un acte…',
      lookup: lookupActes,
      helpText: 'Acte lié au début du mariage.',
    },
    {
      name: 'idactefin',
      label: 'Acte de fin',
      type: 'select',
      placeholder: 'Rechercher un acte…',
      lookup: lookupActes,
      helpText: 'Acte lié à la fin du mariage.',
    },
  ],
  pages: {
    recherche: {
      title: 'Mariages',
      criteria: [
        { name: 'idconjoint1', order: 1 },
        { name: 'idconjoint2', order: 2 },
        { name: 'datedebut', order: 3 },
      ],
      columns: [
        { key: 'id', sortable: true },
        {
          key: 'idconjoint1',
          label: 'Premier conjoint (identifiant)',
          sortable: false,
        },
        {
          key: 'idconjoint2',
          label: 'Second conjoint (identifiant)',
          sortable: false,
        },
        { key: 'datedebut', label: 'Début', sortable: true },
        {
          key: 'idactedebut',
          label: 'Acte de début (identifiant)',
          sortable: false,
        },
        {
          key: 'idactefin',
          label: 'Acte de fin (identifiant)',
          sortable: false,
        },
      ],
      links: [
        {
          label: 'Consulter',
          href: (mariage) => `/apj/mariages/${encodeURIComponent(mariage.id)}`,
        },
        {
          label: 'Modifier',
          href: (mariage) => `/apj/mariages/${encodeURIComponent(mariage.id)}/modifier`,
        },
      ],
      pageSize: 25,
      createHref: '/apj/mariages/nouvelle',
      createLabel: 'Nouveau mariage',
    },
    consulte: {
      title: (mariage) => `Mariage ${mariage.id}`,
      fields: [
        { name: 'id', order: 1 },
        { name: 'idconjoint1', label: 'Premier conjoint (identifiant)', order: 2 },
        { name: 'idconjoint2', label: 'Second conjoint (identifiant)', order: 3 },
        { name: 'datedebut', label: 'Date de début', order: 4 },
        { name: 'idactedebut', label: 'Acte de début', order: 5 },
        { name: 'idactefin', label: 'Acte de fin', order: 6 },
      ],
      returnHref: '/apj/mariages',
      editHref: (mariage) => `/apj/mariages/${encodeURIComponent(mariage.id)}/modifier`,
      actions: [
        {
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/mariages/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement ce mariage ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouveau mariage',
      editTitle: 'Modifier le mariage',
      form: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'idconjoint1', required: true, order: 1 },
          { name: 'idconjoint2', required: true, order: 2 },
          { name: 'datedebut', required: true, order: 3 },
          { name: 'idactedebut', order: 4 },
          { name: 'idactefin', order: 5 },
        ],
      },
      submitLabel: 'Enregistrer le mariage',
    },
  },
};
