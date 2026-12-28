import { ContexteGeneration, ResourceSurcharge } from '../../core/apj/models';
import { ActeDto } from './models';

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

export const acteSurcharge: ResourceSurcharge<ActeDto> = {
  name: 'actes',
  label: 'Acte',
  masterDetail: { minRows: 1 },
  fields: [
    { name: 'id', label: 'Identifiant' },
    {
      name: 'idtypeacte',
      label: "Type d'acte",
      lookup: {
        minChars: 2,
        limit: 20,
        initialLabelField: 'typeactelib',
      },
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
      name: 'iddemandeur',
      label: 'Demandeur',
      lookup: {
        minChars: 2,
        limit: 20,
        initialLabelField: 'demandeurlib',
      },
    },
    { name: 'dateacte', label: "Date de l'acte" },
    { name: 'dateevenement', label: "Date de l'événement" },
    {
      name: 'dateexpiration',
      label: "Date d'expiration",
      helpText: 'Calculée par le serveur selon le type d’acte.',
    },
    {
      name: 'idlogement',
      label: 'Logement',
      lookup: { minChars: 2, limit: 20 },
    },
    {
      name: 'idacteprecedent',
      label: 'Acte précédent',
      placeholder: 'Rechercher un acte…',
      lookup: { minChars: 2, limit: 20 },
      helpText: 'Acte lié précédent, contrôlé côté serveur.',
    },
    {
      name: 'idactecible',
      label: 'Acte cible',
      placeholder: 'Rechercher un acte…',
      lookup: { minChars: 2, limit: 20 },
      helpText: 'Acte visé par une certification ou une légalisation.',
    },
    {
      name: 'designation',
      label: 'Désignation',
      generation: { calculer: genererDesignation },
    },
    { name: 'montant', label: 'Montant' },
    { name: 'etat', label: 'État (code)' },
    { name: 'typeactelib', label: "Type d'acte" },
    { name: 'communelib', label: 'Commune' },
    { name: 'demandeurlib', label: 'Demandeur' },
    { name: 'etatlib', label: 'État' },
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
          name: 'valider',
          label: 'Valider',
          method: 'POST',
          confirmation: 'Valider définitivement cet acte ?',
          visibleSi: { champ: 'etat', operateur: 'egal', valeur: 1 },
        },
        {
          name: 'annuler',
          label: 'Annuler',
          method: 'POST',
          confirmation: 'Annuler cet acte créé ?',
          visibleSi: { champ: 'etat', operateur: 'inferieur', valeur: 11 },
        },
        {
          name: 'supprimer',
          label: 'Supprimer',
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
      detailTitle: 'Personnes concernées',
      submitLabel: 'Enregistrer l’acte',
    },
  },
};
