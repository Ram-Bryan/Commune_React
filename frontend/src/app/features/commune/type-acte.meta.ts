import { ResourceMeta } from '../../core/apj/models';
import { libelleBooleen, libelleOption } from './libelles-format';
import { TypeActeDto, TypeActeOperation } from './models';

export const typeActeOperations: readonly { value: TypeActeOperation; label: string }[] = [
  { value: 'NAISSANCE', label: 'Naissance' },
  { value: 'DECES', label: 'Décès' },
  { value: 'MARIAGE', label: 'Mariage' },
  { value: 'DIVORCE', label: 'Divorce' },
  { value: 'RESIDENCE', label: 'Résidence' },
  { value: 'CERTIFICATION', label: 'Certification' },
  { value: 'LEGALISATION', label: 'Légalisation' },
  { value: 'DEMENAGEMENT', label: 'Déménagement' },
  { value: 'CIN', label: 'Carte d’identité nationale' },
  { value: 'AUTRE', label: 'Autre' },
];

export const typeActeMeta: ResourceMeta<TypeActeDto> = {
  name: 'types-actes',
  label: "Type d'acte",
  endpoint: '/apj/types-actes',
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
      label: 'Code',
      type: 'text',
      placeholder: 'NAISSANCE, CIN…',
      helpText: 'Code métier stable, obligatoire à la création et non modifiable.',
      validations: [
        { type: 'required', message: "Le code du type d'acte est obligatoire." },
        {
          type: 'maxLength',
          valeur: 30,
          message: "Le code ne doit pas dépasser 30 caractères.",
        },
      ],
    },
    {
      name: 'nom',
      label: 'Nom',
      type: 'text',
      placeholder: "Nom du type d'acte",
      validations: [
        { type: 'required', message: "Le nom du type d'acte est obligatoire." },
        {
          type: 'maxLength',
          valeur: 255,
          message: 'Le nom ne doit pas dépasser 255 caractères.',
        },
      ],
    },
    {
      name: 'operation',
      label: 'Opération métier',
      type: 'select',
      options: typeActeOperations,
      format: (valeur) => libelleOption(typeActeOperations, valeur),
      validations: [
        { type: 'required', message: "L'opération du type d'acte est obligatoire." },
      ],
    },
    {
      name: 'prix',
      label: 'Tarif',
      type: 'number',
      validations: [
        { type: 'min', valeur: 0, message: 'Le tarif ne peut pas être négatif.' },
      ],
    },
    {
      name: 'dureevaliditemois',
      label: 'Durée de validité (mois)',
      type: 'number',
      validations: [
        {
          type: 'min',
          valeur: 0,
          message: 'La durée de validité ne peut pas être négative.',
        },
      ],
    },
    {
      name: 'personnesmin',
      label: 'Personnes minimum',
      type: 'number',
      validations: [
        {
          type: 'required',
          message: 'Le nombre minimum de personnes est obligatoire.',
        },
        {
          type: 'min',
          valeur: 1,
          message: 'Le nombre minimum de personnes doit être positif.',
        },
      ],
    },
    {
      name: 'personnesmax',
      label: 'Personnes maximum',
      type: 'number',
      helpText: 'Vide ou 0 signifie aucune limite.',
      validations: [
        {
          type: 'min',
          valeur: 0,
          message: 'Le nombre maximum de personnes ne peut pas être négatif.',
        },
      ],
    },
    {
      name: 'ageminimum',
      label: 'Âge minimum',
      type: 'number',
      validations: [
        { type: 'min', valeur: 0, message: "L'âge minimum ne peut pas être négatif." },
      ],
    },
    {
      name: 'ciblepossible',
      label: 'Cible possible (0/1)',
      type: 'number',
      helpText: '0 = non, 1 = oui.',
      format: libelleBooleen,
      validations: [
        { type: 'min', valeur: 0, message: 'La cible possible doit valoir 0 ou 1.' },
        { type: 'max', valeur: 1, message: 'La cible possible doit valoir 0 ou 1.' },
      ],
    },
  ],
  pages: {
    recherche: {
      title: "Types d'actes",
      criteria: [
        { name: 'nom', order: 1 },
        { name: 'operation', order: 2 },
        { name: 'id', order: 3 },
      ],
      columns: [
        { key: 'id', label: 'Code', sortable: true },
        { key: 'nom', sortable: true },
        {
          key: 'operation',
          sortable: false,
          format: (type) => libelleOption(typeActeOperations, type.operation) ?? '—',
        },
        { key: 'prix', label: 'Tarif', sortable: false, align: 'right' },
        { key: 'personnesmin', sortable: false, align: 'right' },
        {
          key: 'ciblepossible',
          sortable: false,
          align: 'center',
          format: (type) => libelleBooleen(type.ciblepossible) ?? '—',
        },
      ],
      links: [
        {
          label: 'Consulter',
          href: (type) => `/apj/types-actes/${encodeURIComponent(type.id)}`,
        },
        {
          label: 'Modifier',
          href: (type) => `/apj/types-actes/${encodeURIComponent(type.id)}/modifier`,
        },
      ],
      pageSize: 25,
      createHref: '/apj/types-actes/nouvelle',
      createLabel: "Créer un type d’acte",
    },
    consulte: {
      title: (type) => type.nom,
      fields: [
        { name: 'id', label: 'Code', order: 1 },
        { name: 'nom', order: 2 },
        { name: 'operation', order: 3 },
        { name: 'prix', order: 4 },
        { name: 'dureevaliditemois', order: 5 },
        { name: 'personnesmin', order: 6 },
        { name: 'personnesmax', order: 7 },
        { name: 'ageminimum', order: 8 },
        { name: 'ciblepossible', order: 9 },
      ],
      returnHref: '/apj/types-actes',
      editHref: (type) => `/apj/types-actes/${encodeURIComponent(type.id)}/modifier`,
      actions: [
        {
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/types-actes/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement ce type d’acte ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: "Nouveau type d'acte",
      editTitle: "Modifier le type d'acte",
      form: {
        fields: [
          { name: 'id', label: 'Code', required: true, order: 1 },
          { name: 'nom', required: true, order: 2 },
          { name: 'operation', required: true, order: 3 },
          { name: 'prix', order: 4 },
          { name: 'dureevaliditemois', order: 5 },
          { name: 'personnesmin', order: 6 },
          { name: 'personnesmax', order: 7 },
          { name: 'ageminimum', order: 8 },
          { name: 'ciblepossible', order: 9 },
        ],
      },
      editForm: {
        fields: [
          { name: 'id', label: 'Code', readonly: true, submit: false, order: 1 },
          { name: 'nom', required: true, order: 2 },
          { name: 'operation', required: true, order: 3 },
          { name: 'prix', order: 4 },
          { name: 'dureevaliditemois', order: 5 },
          { name: 'personnesmin', order: 6 },
          { name: 'personnesmax', order: 7 },
          { name: 'ageminimum', order: 8 },
          { name: 'ciblepossible', order: 9 },
        ],
      },
      submitLabel: "Enregistrer le type d'acte",
    },
  },
};
