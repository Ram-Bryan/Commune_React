import { ContexteGeneration, ResourceMeta } from '../../core/apj/models';
import { ActeDto } from './models';

const lookupActes = {
  resource: 'actes',
  valueField: 'id',
  labelField: 'designation',
  searchFields: ['typeactelib'],
  minChars: 2,
  limit: 20,
} as const;

function texte(valeur: unknown): string {
  return typeof valeur === 'string' ? valeur.trim() : '';
}

function joindreNoms(noms: readonly string[]): string {
  if (noms.length <= 1) return noms[0] ?? '';
  if (noms.length === 2) return `${noms[0]} et ${noms[1]}`;
  return `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`;
}

function genererDesignation(contexte: ContexteGeneration): string {
  const type =
    texte(contexte.libelles['idtypeacte']) || texte(contexte.valeurs['typeactelib']);
  if (!type) return '';

  const concernes: string[] = [];
  for (const ligne of contexte.lignes) {
    const nom = texte(ligne.libelles['idpersonne']);
    if (nom && !concernes.includes(nom)) concernes.push(nom);
  }
  const demandeur =
    texte(contexte.libelles['iddemandeur']) || texte(contexte.valeurs['demandeurlib']);
  const personnes = concernes.length ? concernes : demandeur ? [demandeur] : [];
  return personnes.length ? `${type} de ${joindreNoms(personnes)}` : type;
}

export const acteMeta: ResourceMeta<ActeDto> = {
  name: 'actes',
  label: 'Acte',
  endpoint: '/apj/actes',
  capabilities: {
    list: true,
    read: true,
    create: true,
    update: true,
    delete: true,
  },
  masterDetail: {
    detailResource: 'acte-personne',
    parentLinkField: 'idacte',
    minRows: 1,
  },
  fields: [
    { name: 'id', label: 'Identifiant', type: 'text' },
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
        initialLabelField: 'typeactelib',
      },
      validations: [{ type: 'required', message: "Le type d'acte est obligatoire." }],
    },
    {
      name: 'idcommune',
      label: 'Commune',
      type: 'select',
      lookup: {
        resource: 'communes',
        valueField: 'id',
        labelField: 'nom',
        searchFields: ['nom'],
        minChars: 2,
        limit: 20,
        initialLabelField: 'communelib',
      },
      validations: [{ type: 'required', message: 'La commune est obligatoire.' }],
    },
    {
      name: 'iddemandeur',
      label: 'Demandeur',
      type: 'select',
      lookup: {
        resource: 'personnes',
        valueField: 'id',
        labelField: 'nomcomplet',
        searchFields: ['nomcomplet'],
        minChars: 2,
        limit: 20,
        initialLabelField: 'demandeurlib',
      },
      validations: [{ type: 'required', message: 'Le demandeur est obligatoire.' }],
    },
    {
      name: 'dateacte',
      label: "Date de l'acte",
      type: 'date',
      validations: [{ type: 'required', message: "La date de l'acte est obligatoire." }],
    },
    { name: 'dateevenement', label: "Date de l'événement", type: 'date' },
    {
      name: 'dateexpiration',
      label: "Date d'expiration",
      type: 'date',
      helpText: 'Calculée par le serveur selon le type d’acte.',
    },
    {
      name: 'idlogement',
      label: 'Logement',
      type: 'select',
      lookup: {
        resource: 'logements',
        valueField: 'id',
        labelField: 'nom',
        searchFields: ['nom'],
        minChars: 2,
        limit: 20,
      },
    },
    {
      name: 'idacteprecedent',
      label: 'Acte précédent',
      type: 'select',
      placeholder: 'Rechercher un acte…',
      lookup: lookupActes,
      helpText: 'Acte lié précédent, contrôlé côté serveur.',
    },
    {
      name: 'idactecible',
      label: 'Acte cible',
      type: 'select',
      placeholder: 'Rechercher un acte…',
      lookup: lookupActes,
      helpText: 'Acte visé par une certification ou une légalisation.',
    },
    {
      name: 'designation',
      label: 'Désignation',
      type: 'textarea',
      generation: { calculer: genererDesignation },
    },
    { name: 'montant', label: 'Montant', type: 'number' },
    { name: 'etat', label: 'État (code)', type: 'number' },
    { name: 'typeactelib', label: "Type d'acte", type: 'text' },
    { name: 'communelib', label: 'Commune', type: 'text' },
    { name: 'demandeurlib', label: 'Demandeur', type: 'text' },
    { name: 'etatlib', label: 'État', type: 'text' },
  ],
  pages: {
    recherche: {
      title: 'Registre des actes',
      criteria: [
        { name: 'idtypeacte' },
        { name: 'idcommune' },
        { name: 'iddemandeur' },
        { name: 'dateacte' },
        { name: 'dateevenement' },
        { name: 'montant' },
      ],
      columns: [
        { key: 'id', sortable: true },
        { key: 'typeactelib', label: "Type d'acte", sortable: false },
        { key: 'dateacte', label: 'Date', sortable: true },
        { key: 'communelib', label: 'Commune', sortable: false },
      ],
      links: [
        { label: 'Consulter', href: (acte) => `/apj/actes/${encodeURIComponent(acte.id)}` },
        { label: 'Modifier', href: (acte) => `/apj/actes/${encodeURIComponent(acte.id)}/modifier` },
      ],
      createHref: '/apj/actes/nouvelle',
      createLabel: 'Saisir un acte',
    },
    consulte: {
      title: (acte) => acte.typeactelib ?? acte.idtypeacte,
      fields: [
        { name: 'id', order: 1 },
        { name: 'typeactelib', label: "Type d'acte", order: 2 },
        { name: 'dateacte', label: "Date de l'acte", order: 3 },
        { name: 'dateevenement', order: 4 },
        { name: 'dateexpiration', order: 5 },
        { name: 'communelib', label: 'Commune', order: 6 },
        { name: 'demandeurlib', label: 'Demandeur', order: 7 },
        { name: 'idlogement', label: 'Logement (identifiant)', order: 8 },
        { name: 'designation', order: 9 },
        { name: 'montant', order: 10 },
        { name: 'etatlib', label: 'État', order: 11 },
        { name: 'idacteprecedent', order: 12 },
        { name: 'idactecible', order: 13 },
      ],
      returnHref: '/apj/actes',
      editHref: (acte) => `/apj/actes/${encodeURIComponent(acte.id)}/modifier`,
      actions: [
        {
          id: 'valider',
          label: 'Valider',
          endpoint: '/apj/actes/{id}/actions/valider',
          method: 'POST',
          confirmation: 'Valider définitivement cet acte ?',
          visibleSi: { champ: 'etat', operateur: 'egal', valeur: 1 },
        },
        {
          id: 'annuler',
          label: 'Annuler',
          endpoint: '/apj/actes/{id}/actions/annuler',
          method: 'POST',
          confirmation: 'Annuler cet acte créé ?',
          visibleSi: { champ: 'etat', operateur: 'inferieur', valeur: 11 },
        },
        {
          id: 'supprimer',
          label: 'Supprimer',
          endpoint: '/apj/actes/{id}',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cet acte ?',
          tone: 'danger',
          visibleSi: { champ: 'etat', operateur: 'inferieur', valeur: 11 },
        },
      ],
    },
    insertMultiple: {
      title: 'Nouvel acte',
      editTitle: "Modifier l'acte",
      parentForm: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'typeactelib', visible: false, submit: false },
          { name: 'communelib', visible: false, submit: false },
          { name: 'demandeurlib', visible: false, submit: false },
          { name: 'idtypeacte', required: true, order: 1 },
          { name: 'idcommune', required: true, order: 2 },
          { name: 'iddemandeur', required: true, order: 3 },
          { name: 'dateacte', required: true, order: 4 },
          { name: 'dateevenement', order: 5 },
          { name: 'idlogement', order: 6 },
          { name: 'idacteprecedent', order: 7 },
          { name: 'idactecible', order: 8 },
          { name: 'designation', order: 9 },
        ],
      },
      detailTitle: 'Personnes concernées',
      detailFields: [
        { name: 'id', visible: false, submit: false },
        { name: 'idacte', visible: false, submit: false },
        { name: 'idpersonne', required: true },
      ],
      submitLabel: 'Enregistrer l’acte',
    },
  },
};
