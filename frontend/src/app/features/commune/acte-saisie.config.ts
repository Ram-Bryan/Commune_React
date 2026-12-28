import { ChampVue, ResourceMeta } from '../../core/apj/models';
import { ActeDto } from './models';
import { TypeActeDto } from './models/type-acte.model';
import { TypeActeChampDto } from './models/type-acte-champ.model';
import { acteMeta } from './acte.meta';

const champsSpecifiques = new Set([
  'dateevenement',
  'idlogement',
  'idacteprecedent',
  'idactecible',
  'designation',
]);

export function champEstConfigure(
  configurations: readonly TypeActeChampDto[],
  nom: string,
): boolean {
  return configurations.some((champ) => champ.nomchamp === nom);
}

export function champEstObligatoireConfigure(
  configurations: readonly TypeActeChampDto[],
  nom: string,
): boolean {
  return configurations.some(
    (champ) => champ.nomchamp === nom && champ.obligatoire === 1,
  );
}

export function nombrePersonnes(type: TypeActeDto): number {
  const operation = type.operation;
  if (operation === 'NAISSANCE' || operation === 'DECES'
    || operation === 'MARIAGE' || operation === 'DIVORCE'
    || operation === 'DEMENAGEMENT' || operation === 'RESIDENCE'
    || operation === 'CIN') {
    return type.personnesmin;
  }
  return type.personnesmin;
}

export function limitePersonnes(type: TypeActeDto): number | undefined {
  if (type.personnesmax === null || type.personnesmax <= 0) return undefined;
  return type.personnesmax;
}

export function construireMetaActeSaisie(
  configurations: readonly TypeActeChampDto[],
  type: TypeActeDto,
): ResourceMeta<ActeDto> {
  const parentFields: ChampVue[] = [
    { name: 'id', visible: false, submit: false },
    { name: 'typeactelib', visible: false, submit: false },
    { name: 'communelib', visible: false, submit: false },
    { name: 'demandeurlib', visible: false, submit: false },
    { name: 'idtypeacte', required: true, order: 1 },
    { name: 'idcommune', required: true, order: 2 },
    { name: 'iddemandeur', required: true, order: 3 },
    { name: 'dateacte', required: true, order: 4 },
  ];

  let order = 5;
  for (const nom of ['dateevenement', 'idlogement', 'idacteprecedent', 'idactecible', 'designation']) {
    if (!champsSpecifiques.has(nom) || !champEstConfigure(configurations, nom)) continue;
    parentFields.push({
      name: nom,
      required: champEstObligatoireConfigure(configurations, nom),
      order: order++,
    });
  }

  const maxRows = limitePersonnes(type);
  return {
    ...acteMeta,
    masterDetail: {
      detailResource: 'acte-personne',
      parentLinkField: 'idacte',
      minRows: nombrePersonnes(type),
      maxRows,
    },
    pages: {
      ...acteMeta.pages,
      insertMultiple: {
        title: 'Nouvel acte',
        editTitle: "Modifier l'acte",
        parentForm: { fields: parentFields },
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
}
