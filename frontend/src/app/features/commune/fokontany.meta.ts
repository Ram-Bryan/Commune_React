import { ResourceSurcharge } from '../../core/apj/models';
import { FokontanyDto } from './models';
import { formaterPoints } from './points-format';

export const fokontanySurcharge: ResourceSurcharge<FokontanyDto> = {
  name: 'fokontany',
  label: 'Fokontany',
  fields: [
    {
      name: 'id',
      label: 'Identifiant',
      helpText: 'Identifiant généré par le serveur.',
    },
    {
      name: 'idcommune',
      label: 'Commune',
      lookup: {
        minChars: 2,
        limit: 20,
        initialLabelField: 'communelib',
      },
    },
    {
      name: 'nom',
      label: 'Nom',
      placeholder: 'Nom du fokontany',
    },
    { name: 'communelib', label: 'Commune' },
    { name: 'nombrelogements', label: 'Nombre de logements' },
    {
      name: 'points',
      label: 'Points géographiques',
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
          name: 'supprimer',
          label: 'Supprimer',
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
          { name: 'idcommune', label: 'Commune', order: 1 },
          { name: 'nom', order: 2 },
          { name: 'points', visible: false },
        ],
      },
      submitLabel: 'Créer le fokontany',
    },
  },
};
