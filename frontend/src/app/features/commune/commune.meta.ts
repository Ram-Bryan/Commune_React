import { ResourceSurcharge } from '../../core/apj/models';
import { CommuneDto } from './models';
import { formaterPoints } from './points-format';

export const communeSurcharge: ResourceSurcharge<CommuneDto> = {
  name: 'communes',
  label: 'Commune',
  fields: [
    {
      name: 'id',
      label: 'Identifiant',
      helpText: 'Identifiant généré par le serveur.',
    },
    {
      name: 'nom',
      label: 'Nom',
      placeholder: 'Nom de la commune',
      helpText: 'Nom officiel de la commune.',
    },
    {
      name: 'points',
      label: 'Points géographiques',
      format: formaterPoints,
      helpText: 'Coordonnées issues de la géométrie enregistrée côté serveur.',
    },
  ],
  pages: {
    recherche: {
      title: 'Communes',
      criteria: [{ name: 'nom', order: 1 }],
      columns: [
        { key: 'id', sortable: true, align: 'left' },
        { key: 'nom', sortable: true, align: 'left' },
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
          name: 'supprimer',
          label: 'Supprimer',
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
          { name: 'nom', order: 1 },
          { name: 'points', visible: false },
        ],
      },
      submitLabel: 'Créer la commune',
    },
  },
};
