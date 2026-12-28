import { ResourceSurcharge } from '../../core/apj/models';
import { libelleBooleen, libelleOption } from './libelles-format';
import { TypeActeChampDto, TypeActeChampNom } from './models';

export const typeActeChampNoms: readonly { value: TypeActeChampNom; label: string }[] = [
  { value: 'dateevenement', label: "Date de l'événement" },
  { value: 'idlogement', label: 'Logement' },
  { value: 'idacteprecedent', label: 'Acte précédent' },
  { value: 'idactecible', label: 'Acte cible' },
  { value: 'designation', label: 'Désignation' },
];

const nomChampLabels: Readonly<Record<string, string>> = Object.fromEntries(
  typeActeChampNoms.map((option) => [option.value, option.label]),
);

export const typeActeChampSurcharge: ResourceSurcharge<TypeActeChampDto> = {
  name: 'types-actes-champs',
  label: "Champ de type d'acte",
  fields: [
    {
      name: 'id',
      label: 'Identifiant',
      helpText: 'Identifiant généré par le serveur.',
    },
    {
      name: 'idtypeacte',
      label: "Type d'acte",
      lookup: { minChars: 2, limit: 20 },
    },
    {
      name: 'nomchamp',
      label: 'Champ configuré',
      choiceLabels: nomChampLabels,
      format: (valeur) => libelleOption(typeActeChampNoms, valeur),
      helpText: 'Un même champ ne peut être configuré qu’une fois par type d’acte.',
    },
    {
      name: 'obligatoire',
      label: 'Obligatoire (0/1)',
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
          name: 'supprimer',
          label: 'Supprimer',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cette configuration ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: "Nouveau champ de type d'acte",
      editTitle: "Modifier le champ du type d'acte",
      submitLabel: 'Enregistrer la configuration',
    },
  },
};
