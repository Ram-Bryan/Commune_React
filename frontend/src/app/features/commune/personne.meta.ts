import { ResourceMeta } from '../../core/apj/models';
import { PersonneDto } from './models';

const lookupPersonnes = {
  resource: 'personnes',
  valueField: 'id',
  labelField: 'nomcomplet',
  searchFields: ['nomcomplet'],
  minChars: 2,
  limit: 20,
} as const;

export const personneMeta: ResourceMeta<PersonneDto> = {
  name: 'personnes',
  label: 'Personne',
  endpoint: '/apj/personnes',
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
      name: 'nomcomplet',
      label: 'Nom complet',
      type: 'text',
    },
    {
      name: 'nom',
      label: 'Nom',
      type: 'text',
      validations: [
        { type: 'required', message: 'Le nom est obligatoire.' },
        {
          type: 'maxLength',
          valeur: 255,
          message: 'Le nom ne doit pas dépasser 255 caractères.',
        },
      ],
    },
    {
      name: 'prenom',
      label: 'Prénom',
      type: 'text',
      validations: [
        {
          type: 'maxLength',
          valeur: 255,
          message: 'Le prénom ne doit pas dépasser 255 caractères.',
        },
      ],
    },
    {
      name: 'idsexe',
      label: 'Sexe',
      type: 'select',
      placeholder: 'Rechercher un sexe…',
      lookup: {
        resource: 'sexes',
        valueField: 'id',
        labelField: 'libelle',
        searchFields: ['libelle'],
        minChars: 2,
        limit: 20,
        initialLabelField: 'sexelib',
      },
      validations: [{ type: 'required', message: 'Le sexe est obligatoire.' }],
    },
    {
      name: 'sexelib',
      label: 'Sexe (libellé)',
      type: 'text',
    },
    {
      name: 'datenaissance',
      label: 'Date de naissance',
      type: 'date',
      validations: [
        { type: 'required', message: 'La date de naissance est obligatoire.' },
      ],
    },
    {
      name: 'lieunaissance',
      label: 'Lieu de naissance',
      type: 'text',
      validations: [
        {
          type: 'maxLength',
          valeur: 255,
          message: 'Le lieu de naissance ne doit pas dépasser 255 caractères.',
        },
      ],
    },
    {
      name: 'idpere',
      label: 'Père',
      type: 'select',
      lookup: lookupPersonnes,
      placeholder: 'Rechercher une personne…',
      helpText: 'Rechercher par nom complet ; le serveur vérifie l’âge du parent.',
    },
    {
      name: 'idmere',
      label: 'Mère',
      type: 'select',
      lookup: lookupPersonnes,
      placeholder: 'Rechercher une personne…',
      helpText: 'Rechercher par nom complet ; le serveur vérifie l’âge du parent.',
    },
    {
      name: 'datedeces',
      label: 'Date de décès',
      type: 'date',
      helpText: 'Renseignée uniquement par le visa d’un acte de décès.',
    },
    {
      name: 'statutlib',
      label: 'Statut',
      type: 'text',
    },
    {
      name: 'idlogement',
      label: 'Logement actuel (identifiant)',
      type: 'text',
    },
    {
      name: 'logementlib',
      label: 'Logement actuel',
      type: 'text',
    },
    {
      name: 'longitude',
      label: 'Longitude',
      type: 'number',
    },
    {
      name: 'latitude',
      label: 'Latitude',
      type: 'number',
    },
    {
      name: 'idfokontany',
      label: 'Fokontany (identifiant)',
      type: 'text',
    },
    {
      name: 'fokontanylib',
      label: 'Fokontany',
      type: 'text',
    },
    {
      name: 'idcommune',
      label: 'Commune (identifiant)',
      type: 'text',
    },
    {
      name: 'communelib',
      label: 'Commune',
      type: 'text',
    },
  ],
  pages: {
    recherche: {
      title: 'Personnes',
      criteria: [
        { name: 'nom', order: 1 },
        { name: 'prenom', order: 2 },
        { name: 'idsexe', order: 3 },
        { name: 'datenaissance', order: 4 },
      ],
      columns: [
        { key: 'id', sortable: true },
        { key: 'nomcomplet', label: 'Nom complet', sortable: false },
        { key: 'sexelib', label: 'Sexe', sortable: false },
        { key: 'datenaissance', label: 'Naissance', sortable: true },
        { key: 'statutlib', label: 'Statut', sortable: false },
        { key: 'logementlib', label: 'Logement', sortable: false },
        { key: 'communelib', label: 'Commune', sortable: false },
      ],
      links: [
        {
          label: 'Consulter',
          href: (personne) => `/apj/personnes/${encodeURIComponent(personne.id)}`,
        },
        {
          label: 'Modifier',
          href: (personne) => `/apj/personnes/${encodeURIComponent(personne.id)}/modifier`,
        },
      ],
      pageSize: 25,
      createHref: '/apj/personnes/nouvelle',
      createLabel: 'Créer une personne',
    },
    consulte: {
      title: (personne) => personne.nomcomplet ?? `${personne.nom} ${personne.prenom ?? ''}`.trim(),
      fields: [
        { name: 'id', order: 1 },
        { name: 'nomcomplet', order: 2 },
        { name: 'nom', order: 3 },
        { name: 'prenom', order: 4 },
        { name: 'sexelib', label: 'Sexe', order: 5 },
        { name: 'datenaissance', order: 6 },
        { name: 'lieunaissance', order: 7 },
        { name: 'idpere', label: 'Père (identifiant)', order: 8 },
        { name: 'idmere', label: 'Mère (identifiant)', order: 9 },
        { name: 'datedeces', order: 10 },
        { name: 'statutlib', order: 11 },
        { name: 'logementlib', order: 12 },
        { name: 'fokontanylib', order: 13 },
        { name: 'communelib', order: 14 },
        { name: 'longitude', order: 15 },
        { name: 'latitude', order: 16 },
      ],
      returnHref: '/apj/personnes',
      editHref: (personne) => `/apj/personnes/${encodeURIComponent(personne.id)}/modifier`,
      actions: [
        {
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/personnes/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cette personne ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouvelle personne',
      editTitle: 'Modifier la personne',
      form: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'nom', required: true, order: 1 },
          { name: 'prenom', order: 2 },
          { name: 'idsexe', required: true, order: 3 },
          { name: 'datenaissance', required: true, order: 4 },
          { name: 'lieunaissance', order: 5 },
          { name: 'idpere', order: 6 },
          { name: 'idmere', order: 7 },
          { name: 'datedeces', readonly: true, submit: false, order: 8 },
        ],
      },
      submitLabel: 'Enregistrer la personne',
    },
  },
};
