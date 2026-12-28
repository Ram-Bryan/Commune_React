import { ResourceSurcharge } from '../../core/apj/models';
import { SexeDto } from './models';

export const sexeSurcharge: ResourceSurcharge<SexeDto> = {
  name: 'sexes',
  label: 'Sexe',
  fields: [
    {
      name: 'id',
      label: 'Identifiant',
      helpText: 'Identifiant généré par le serveur.',
    },
    {
      name: 'libelle',
      label: 'Libellé',
      placeholder: 'Masculin, Féminin…',
    },
  ],
  pages: {
    recherche: {
      title: 'Sexes',
      criteria: [{ name: 'libelle', order: 1 }],
      columns: [
        { key: 'id', sortable: true },
        { key: 'libelle', sortable: true },
      ],
      pageSize: 25,
      createHref: '/apj/sexes/nouvelle',
      createLabel: 'Ajouter un libellé',
    },
    consulte: {
      title: (sexe) => sexe.libelle,
      fields: [
        { name: 'id', order: 1 },
        { name: 'libelle', order: 2 },
      ],
      returnHref: '/apj/sexes',
      editHref: (sexe) => `/apj/sexes/${encodeURIComponent(sexe.id)}/modifier`,
      actions: [
        {
          name: 'supprimer',
          label: 'Supprimer',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement ce sexe ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouveau sexe',
      editTitle: 'Modifier le sexe',
      submitLabel: 'Enregistrer le sexe',
    },
  },
};
