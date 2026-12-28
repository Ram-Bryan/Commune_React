import { ResourceSurcharge } from '../../core/apj/models';
import { TypeActeNecessaireDto } from './models';

export const typeActeNecessaireSurcharge: ResourceSurcharge<TypeActeNecessaireDto> = {
  name: 'types-actes-necessaires',
  label: 'Acte nécessaire',
  fields: [
    {
      name: 'id',
      label: 'Identifiant',
      helpText: 'Identifiant généré par le serveur.',
    },
    {
      name: 'idtypemere',
      label: "Type d'acte mère",
      lookup: { minChars: 2, limit: 20 },
      helpText:
        'Les deux types doivent être distincts et ne pas créer de cycle ; le serveur refuse ces cas.',
    },
    {
      name: 'idtyperequis',
      label: "Type d'acte requis",
      lookup: { minChars: 2, limit: 20 },
      helpText:
        'Une même dépendance ne peut être déclarée deux fois ; le serveur refuse les doublons.',
    },
  ],
  pages: {
    recherche: {
      title: 'Actes nécessaires',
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
          name: 'supprimer',
          label: 'Supprimer',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cette dépendance ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: "Nouvelle dépendance d'actes",
      editTitle: "Modifier la dépendance d'actes",
      submitLabel: 'Enregistrer la dépendance',
    },
  },
};
