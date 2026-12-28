import { ChampVue, ResourceMeta } from '../../core/apj/models';
import { ActeDto } from './models';
import { TypeActeDto } from './models/type-acte.model';
import { TypeActeChampDto } from './models/type-acte-champ.model';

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
  base: ResourceMeta<ActeDto>,
  configurations: readonly TypeActeChampDto[],
  type: TypeActeDto,
): ResourceMeta<ActeDto> {
  const parentFields: ChampVue[] = [
    { name: 'idtypeacte', order: 1 },
    { name: 'idcommune', order: 2 },
    { name: 'iddemandeur', order: 3 },
    { name: 'dateacte', order: 4 },
  ];

  let order = 5;
  for (const nom of ['dateevenement', 'idlogement', 'idacteprecedent', 'idactecible', 'designation']) {
    if (!champsSpecifiques.has(nom) || !champEstConfigure(configurations, nom)) continue;
    const champ: ChampVue = { name: nom, order: order++ };
    if (champEstObligatoireConfigure(configurations, nom)) champ.required = true;
    parentFields.push(champ);
  }

  const maxRows = limitePersonnes(type);
  return {
    ...base,
    masterDetail: {
      ...base.masterDetail,
      detailResource: base.masterDetail?.detailResource ?? 'acte-personne',
      parentLinkField: base.masterDetail?.parentLinkField ?? 'idacte',
      minRows: nombrePersonnes(type),
      maxRows,
    },
    pages: {
      ...base.pages,
      insertMultiple: {
        title: base.pages.insertMultiple?.title ?? 'Nouvel acte',
        editTitle: base.pages.insertMultiple?.editTitle ?? "Modifier l'acte",
        parentForm: { fields: parentFields },
        detailTitle: base.pages.insertMultiple?.detailTitle ?? 'Personnes concernées',
        detailFields: [
          { name: 'id', visible: false, submit: false },
          { name: 'idacte', visible: false, submit: false },
          { name: 'idpersonne' },
        ],
        submitLabel: base.pages.insertMultiple?.submitLabel ?? 'Enregistrer l’acte',
      },
    },
  };
}
