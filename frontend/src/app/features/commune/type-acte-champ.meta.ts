import { ResourceMeta } from '../../core/apj/models';
import { libelleBooleen, libelleOption } from './libelles-format';
import { TypeActeChampDto, TypeActeChampNom } from './models';

export const typeActeChampNoms: readonly { value: TypeActeChampNom; label: string }[] = [
  { value: 'dateevenement', label: "Date de l'événement" },
  { value: 'idlogement', label: 'Logement' },
  { value: 'idacteprecedent', label: 'Acte précédent' },
  { value: 'idactecible', label: 'Acte cible' },
  { value: 'designation', label: 'Désignation' },
];

export const typeActeChampMeta: ResourceMeta<TypeActeChampDto> = {
  name: 'types-actes-champs',
  label: "Champ de type d'acte",
  endpoint: '/apj/types-actes-champs',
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
      name: 'idtypeacte',
      label: "Type d'acte",
      type: 'select',
      lookup: {
        resource: 'types-actes',
        valueField: 'id',
        labelField: 'nom',
        searchFields: ['nom'],
        minChars: 2,
        limit: 20,
      },
      validations: [
        { type: 'required', message: "Le type d'acte est obligatoire." },
      ],
    },
    {
      name: 'nomchamp',
      label: 'Champ configuré',
      type: 'select',
      options: typeActeChampNoms,
      format: (valeur) => libelleOption(typeActeChampNoms, valeur),
      validations: [
        { type: 'required', message: 'Le champ configuré est obligatoire.' },
      ],
      helpText: 'Un même champ ne peut être configuré qu’une fois par type d’acte.',
    },
    {
      name: 'obligatoire',
      label: 'Obligatoire (0/1)',
      type: 'number',
      helpText: '0 = facultatif, 1 = obligatoire.',
      format: libelleBooleen,
      validations: [
        { type: 'min', valeur: 0, message: 'La valeur doit être 0 ou 1.' },
        { type: 'max', valeur: 1, message: 'La valeur doit être 0 ou 1.' },
      ],
    },
  ],
  pages: {
    recherche: {
      title: "Champs des types d'actes",
      criteria: [
        { name: 'idtypeacte', order: 1 },
        { name: 'nomchamp', order: 2 },
        { name: 'obligatoire', order: 3 },
      ],
      columns: [
        { key: 'id', sortable: true },
        { key: 'idtypeacte', label: "Type d'acte (identifiant)", sortable: false },
        {
          key: 'nomchamp',
          label: 'Champ configuré',
          sortable: false,
          format: (champ) => libelleOption(typeActeChampNoms, champ.nomchamp) ?? '—',
        },
        {
          key: 'obligatoire',
          sortable: false,
          align: 'center',
          format: (champ) => libelleBooleen(champ.obligatoire) ?? '—',
        },
      ],
      links: [
        {
          label: 'Consulter',
          href: (champ) => `/apj/types-actes-champs/${encodeURIComponent(champ.id)}`,
        },
        {
          label: 'Modifier',
          href: (champ) =>
            `/apj/types-actes-champs/${encodeURIComponent(champ.id)}/modifier`,
        },
      ],
      pageSize: 25,
      createHref: '/apj/types-actes-champs/nouvelle',
      createLabel: 'Nouveau champ',
    },
    consulte: {
      title: (champ) =>
        `${libelleOption(typeActeChampNoms, champ.nomchamp) ?? champ.nomchamp} — ${champ.idtypeacte}`,
      fields: [
        { name: 'id', order: 1 },
        { name: 'idtypeacte', label: "Type d'acte (identifiant)", order: 2 },
        { name: 'nomchamp', order: 3 },
        { name: 'obligatoire', order: 4 },
      ],
      returnHref: '/apj/types-actes-champs',
      editHref: (champ) =>
        `/apj/types-actes-champs/${encodeURIComponent(champ.id)}/modifier`,
      actions: [
        {
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/types-actes-champs/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cette configuration ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: "Nouveau champ de type d'acte",
      editTitle: "Modifier le champ du type d'acte",
      form: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'idtypeacte', required: true, order: 1 },
          { name: 'nomchamp', required: true, order: 2 },
          { name: 'obligatoire', order: 3 },
        ],
      },
      submitLabel: 'Enregistrer la configuration',
    },
  },
};
