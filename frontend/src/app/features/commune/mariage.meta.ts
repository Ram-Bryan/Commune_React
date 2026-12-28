import { ResourceSurcharge } from '../../core/apj/models';
import { MariageDto } from './models';

export const mariageSurcharge: ResourceSurcharge<MariageDto> = {
  name: 'mariages',
  label: 'Mariage',
  fields: [
    {
      name: 'id',
      label: 'Identifiant',
      helpText: 'Identifiant généré par le serveur.',
    },
    {
      name: 'idconjoint1',
      label: 'Premier conjoint',
      placeholder: 'Rechercher une personne…',
      lookup: { minChars: 2, limit: 20 },
    },
    {
      name: 'idconjoint2',
      label: 'Second conjoint',
      placeholder: 'Rechercher une personne…',
      lookup: { minChars: 2, limit: 20 },
      helpText: 'Les deux conjoints doivent être distincts et sans mariage ouvert.',
    },
    { name: 'datedebut', label: 'Date de début' },
    {
      name: 'idactedebut',
      label: 'Acte de début',
      placeholder: 'Rechercher un acte…',
      lookup: { minChars: 2, limit: 20 },
      helpText: 'Acte lié au début du mariage.',
    },
    {
      name: 'idactefin',
      label: 'Acte de fin',
      placeholder: 'Rechercher un acte…',
      lookup: { minChars: 2, limit: 20 },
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
          name: 'supprimer',
          label: 'Supprimer',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement ce mariage ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouveau mariage',
      editTitle: 'Modifier le mariage',
      submitLabel: 'Enregistrer le mariage',
    },
  },
};
