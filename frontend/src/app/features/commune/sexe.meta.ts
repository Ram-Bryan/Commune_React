import { ResourceMeta } from '../../core/apj/models';
import { SexeDto } from './models';

export const sexeMeta: ResourceMeta<SexeDto> = {
  name: 'sexes',
  label: 'Sexe',
  endpoint: '/apj/sexes',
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
      name: 'libelle',
      label: 'Libellé',
      type: 'text',
      placeholder: 'Masculin, Féminin…',
      validations: [
        { type: 'required', message: 'Le libellé du sexe est obligatoire.' },
        {
          type: 'maxLength',
          valeur: 50,
          message: 'Le libellé ne doit pas dépasser 50 caractères.',
        },
      ],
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
      links: [
        { label: 'Consulter', href: (sexe) => `/apj/sexes/${encodeURIComponent(sexe.id)}` },
        {
          label: 'Modifier',
          href: (sexe) => `/apj/sexes/${encodeURIComponent(sexe.id)}/modifier`,
        },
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
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/sexes/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement ce sexe ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouveau sexe',
      editTitle: 'Modifier le sexe',
      form: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'libelle', required: true, order: 1 },
        ],
      },
      submitLabel: 'Enregistrer le sexe',
    },
  },
};
