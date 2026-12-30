import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, InjectionToken, inject, signal } from '@angular/core';
import {
  Observable,
  catchError,
  finalize,
  map,
  of,
  shareReplay,
  throwError,
} from 'rxjs';
import { API_BASE_URL } from '../../api/api.config';
import { apiProblemMessage, toApiProblem } from '../../api/api-error';
import { ApiProblem } from '../../api/api.models';
import type { ChampType } from '../../affichage/affichage.models';
import {
  ActionBackendDto,
  ActionMeta,
  ActionSurcharge,
  ChampBackendDto,
  ChampFiltre,
  ChampMeta,
  ChampSurcharge,
  ChampVue,
  Colonne,
  Lien,
  LookupBackendDto,
  LookupMeta,
  MetadataBackendDto,
  OptionMeta,
  PageConsulte,
  PageInsert,
  PageInsertMultiple,
  PageRecherche,
  RelationBackendDto,
  ResourceBackendDto,
  ResourceMeta,
  ResourceSurcharge,
} from '../models';

export type ApjResourceDefinition = ResourceMeta<never>;
export type ApjResourceSurcharge = ResourceSurcharge<never>;

export const APJ_RESOURCE_REGISTRY = new InjectionToken<readonly ApjResourceSurcharge[]>(
  'APJ_RESOURCE_REGISTRY',
  { providedIn: 'root', factory: () => [] },
);

const FILTRES: readonly ChampFiltre[] = [
  'none',
  'text',
  'select',
  'number',
  'date',
  'booleen',
];

/** Humanise un nom technique sans dépendre d'un libellé backend. */
export function humaniserLibelle(nom: string): string {
  return nom
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((mot) => mot.charAt(0).toUpperCase() + mot.slice(1))
    .join(' ');
}

function estObjet(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function lireChaine(objet: Record<string, unknown>, cle: string, contexte: string): string {
  const value = objet[cle];
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Métadonnées APJ invalides : ${contexte}.${cle} doit être une chaîne non vide.`);
  }
  return value;
}

function lireBooleen(objet: Record<string, unknown>, cle: string, contexte: string): boolean {
  const value = objet[cle];
  if (typeof value !== 'boolean') {
    throw new Error(`Métadonnées APJ invalides : ${contexte}.${cle} doit être un booléen.`);
  }
  return value;
}

function lireNombre(objet: Record<string, unknown>, cle: string, contexte: string): number {
  const value = objet[cle];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`Métadonnées APJ invalides : ${contexte}.${cle} doit être un nombre positif.`);
  }
  return value;
}

function lireTableauChaines(
  value: unknown,
  contexte: string,
): readonly string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(`Métadonnées APJ invalides : ${contexte} doit être un tableau de chaînes.`);
  }
  return [...value] as string[];
}

function validerMetadata(value: unknown): MetadataBackendDto {
  if (!estObjet(value) || !estObjet(value['resources']) || !estObjet(value['lookups'])) {
    throw new Error('Métadonnées APJ invalides : resources et lookups sont attendus.');
  }
  const lookups: Record<string, LookupBackendDto> = {};
  for (const [cle, brut] of Object.entries(value['lookups'])) {
    if (!estObjet(brut)) {
      throw new Error(`Métadonnées APJ invalides : lookup ${cle} non objet.`);
    }
    const contexte = `lookups.${cle}`;
    lookups[cle] = {
      name: lireChaine(brut, 'name', contexte),
      valueField: lireChaine(brut, 'valueField', contexte),
      labelField: lireChaine(brut, 'labelField', contexte),
      searchFields: lireTableauChaines(brut['searchFields'], `${contexte}.searchFields`),
    };
  }
  const resources: Record<string, ResourceBackendDto> = {};
  for (const [cle, brut] of Object.entries(value['resources'])) {
    if (!estObjet(brut)) {
      throw new Error(`Métadonnées APJ invalides : ressource ${cle} non objet.`);
    }
    const contexte = `resources.${cle}`;
    const capabilitiesBrutes = brut['capabilities'];
    if (!estObjet(capabilitiesBrutes)) {
      throw new Error(`Métadonnées APJ invalides : ${contexte}.capabilities non objet.`);
    }
    const capabilities = {
      list: lireBooleen(capabilitiesBrutes, 'list', `${contexte}.capabilities`),
      read: lireBooleen(capabilitiesBrutes, 'read', `${contexte}.capabilities`),
      create: lireBooleen(capabilitiesBrutes, 'create', `${contexte}.capabilities`),
      update: lireBooleen(capabilitiesBrutes, 'update', `${contexte}.capabilities`),
      delete: lireBooleen(capabilitiesBrutes, 'delete', `${contexte}.capabilities`),
    };
    const champsBruts = brut['fields'];
    if (!Array.isArray(champsBruts)) {
      throw new Error(`Métadonnées APJ invalides : ${contexte}.fields doit être un tableau.`);
    }
    const fields: ChampBackendDto[] = champsBruts.map((champBrut, index) => {
      if (!estObjet(champBrut)) {
        throw new Error(`Métadonnées APJ invalides : ${contexte}.fields[${index}] non objet.`);
      }
      const contexteChamp = `${contexte}.fields[${index}]`;
      const type = lireChaine(champBrut, 'type', contexteChamp);
      if (!['string', 'number', 'date', 'boolean', 'geoPoints'].includes(type)) {
        throw new Error(`Métadonnées APJ invalides : ${contexteChamp}.type inconnu (${type}).`);
      }
      const filtre = lireChaine(champBrut, 'filter', contexteChamp);
      if (!FILTRES.includes(filtre as ChampFiltre)) {
        throw new Error(`Métadonnées APJ invalides : ${contexteChamp}.filter inconnu (${filtre}).`);
      }
      const lookup = champBrut['lookup'];
      if (lookup !== null && typeof lookup !== 'string') {
        throw new Error(`Métadonnées APJ invalides : ${contexteChamp}.lookup doit être une chaîne ou null.`);
      }
      const choices = champBrut['choices'];
      if (
        choices !== null &&
        (!Array.isArray(choices) ||
          choices.some((item) => typeof item !== 'string' && typeof item !== 'number'))
      ) {
        throw new Error(
          `Métadonnées APJ invalides : ${contexteChamp}.choices doit être un tableau de chaînes/nombres ou null.`,
        );
      }
      return {
        name: lireChaine(champBrut, 'name', contexteChamp),
        type: type as ChampBackendDto['type'],
        readable: lireBooleen(champBrut, 'readable', contexteChamp),
        writable: lireBooleen(champBrut, 'writable', contexteChamp),
        required: lireBooleen(champBrut, 'required', contexteChamp),
        creationOnly: lireBooleen(champBrut, 'creationOnly', contexteChamp),
        maxLength: lireNombre(champBrut, 'maxLength', contexteChamp),
        sortable: lireBooleen(champBrut, 'sortable', contexteChamp),
        filter: filtre as ChampFiltre,
        virtual: lireBooleen(champBrut, 'virtual', contexteChamp),
        lookup,
        choices: choices === null ? null : [...choices] as (string | number)[],
      };
    });
    const actionsBrutes = brut['actions'];
    if (!Array.isArray(actionsBrutes)) {
      throw new Error(`Métadonnées APJ invalides : ${contexte}.actions doit être un tableau.`);
    }
    const actions: ActionBackendDto[] = actionsBrutes.map((actionBrute, index) => {
      if (!estObjet(actionBrute)) {
        throw new Error(`Métadonnées APJ invalides : ${contexte}.actions[${index}] non objet.`);
      }
      return {
        name: lireChaine(actionBrute, 'name', `${contexte}.actions[${index}]`),
        type: lireChaine(actionBrute, 'type', `${contexte}.actions[${index}]`),
      };
    });
    const mdBrut = brut['masterDetail'];
    let masterDetail: ResourceBackendDto['masterDetail'] = null;
    if (mdBrut !== null) {
      if (!estObjet(mdBrut)) {
        throw new Error(`Métadonnées APJ invalides : ${contexte}.masterDetail non objet.`);
      }
      masterDetail = {
        detailResource: lireChaine(mdBrut, 'detailResource', `${contexte}.masterDetail`),
        parentLinkField: lireChaine(mdBrut, 'parentLinkField', `${contexte}.masterDetail`),
      };
    }
    const relationsBrutes = brut['relations'];
    if (!Array.isArray(relationsBrutes)) {
      throw new Error(`Métadonnées APJ invalides : ${contexte}.relations doit être un tableau.`);
    }
    const relations: RelationBackendDto[] = relationsBrutes.map((relationBrute, index) => {
      if (!estObjet(relationBrute)) {
        throw new Error(`Métadonnées APJ invalides : ${contexte}.relations[${index}] non objet.`);
      }
      return {
        name: lireChaine(relationBrute, 'name', `${contexte}.relations[${index}]`),
        fields: lireTableauChaines(
          relationBrute['fields'],
          `${contexte}.relations[${index}].fields`,
        ),
        linkField: lireChaine(relationBrute, 'linkField', `${contexte}.relations[${index}]`),
      };
    });
    resources[cle] = {
      name: lireChaine(brut, 'name', contexte),
      endpoint: lireChaine(brut, 'endpoint', contexte),
      exposed: lireBooleen(brut, 'exposed', contexte),
      capabilities,
      fields,
      actions,
      masterDetail,
      relations,
    };
  }
  return { resources, lookups };
}

function typeFrontend(
  champ: ChampBackendDto,
  surcharge: ChampSurcharge | undefined,
): ChampType {
  if (surcharge?.type) return surcharge.type;
  switch (champ.type) {
    case 'boolean':
      return 'checkbox';
    case 'geoPoints':
      return 'geoPoints';
    case 'number':
      return 'number';
    case 'date':
      return 'date';
    case 'string':
      return champ.lookup !== null || champ.choices !== null ? 'select' : 'text';
  }
}

function construireChamp(
  champ: ChampBackendDto,
  surcharge: ChampSurcharge | undefined,
  lookups: Readonly<Record<string, LookupBackendDto>>,
  contexte: string,
): ChampMeta {
  if (champ.lookup !== null && !Object.hasOwn(lookups, champ.lookup)) {
    throw new Error(
      `Métadonnées APJ invalides : lookup inconnu "${champ.lookup}" pour ${contexte}.${champ.name}.`,
    );
  }
  let lookup: LookupMeta | undefined;
  if (champ.lookup !== null) {
    const definition = lookups[champ.lookup];
    const presentation = surcharge?.lookup;
    lookup = {
      name: definition.name,
      resource: definition.name,
      valueField: definition.valueField,
      labelField: definition.labelField,
      searchFields: [...definition.searchFields],
      ...(presentation?.minChars !== undefined ? { minChars: presentation.minChars } : {}),
      ...(presentation?.limit !== undefined ? { limit: presentation.limit } : {}),
      ...(presentation?.debounceMs !== undefined ? { debounceMs: presentation.debounceMs } : {}),
      ...(presentation?.initialLabelField !== undefined
        ? { initialLabelField: presentation.initialLabelField }
        : {}),
      ...(presentation?.contextFields
        ? { contextFields: { ...presentation.contextFields } }
        : {}),
      ...(presentation?.copyValues
        ? { copyValues: { ...presentation.copyValues } }
        : {}),
    };
  }
  const choices = champ.choices ? [...champ.choices] : undefined;
  let options: readonly OptionMeta[] | undefined;
  if (surcharge?.options) {
    options = surcharge.options;
  } else if (choices) {
    options = choices.map((valeur) => ({
      value: String(valeur),
      label: surcharge?.choiceLabels?.[String(valeur)] ?? String(valeur),
    }));
  }
  const validations = surcharge?.validations?.filter(
    (rule) => rule.type !== 'required' && rule.type !== 'maxLength',
  );
  return {
    name: champ.name,
    label: surcharge?.label ?? humaniserLibelle(champ.name),
    type: typeFrontend(champ, surcharge),
    placeholder: surcharge?.placeholder,
    helpText: surcharge?.helpText,
    options,
    choices,
    lookup,
    validations,
    generation: surcharge?.generation,
    format: surcharge?.format,
    readable: champ.readable,
    writable: champ.writable,
    required: champ.required,
    creationOnly: champ.creationOnly,
    maxLength: champ.maxLength > 0 ? champ.maxLength : undefined,
    sortable: champ.sortable,
    filter: champ.filter,
    virtual: champ.virtual,
  };
}

function champsParPredicat(
  champs: readonly ChampMeta[],
  predicat: (champ: ChampMeta) => boolean,
): ChampVue[] {
  const resultat: ChampVue[] = [];
  let ordre = 1;
  for (const champ of champs) {
    if (!predicat(champ)) continue;
    resultat.push({ name: champ.name, order: ordre++ });
  }
  return resultat;
}

function idDeLigne(row: unknown): string {
  if (typeof row !== 'object' || row === null) return '';
  const id = Reflect.get(row, 'id');
  if (typeof id === 'string') return id;
  if (typeof id === 'number') return String(id);
  return '';
}

function enc(valeur: string): string {
  return encodeURIComponent(valeur);
}

function construireActions<T extends object>(
  ressource: ResourceBackendDto,
  surcharges: readonly ActionSurcharge[] | undefined,
): ActionMeta<T>[] {
  const actionsBackend = new Map(ressource.actions.map((action) => [action.name, action]));
  const resultat: ActionMeta<T>[] = [];
  const traites = new Set<string>();
  if (surcharges) {
    for (const surcharge of surcharges) {
      const nom = surcharge.name;
      if (nom === 'supprimer' || surcharge.method === 'DELETE') {
        if (ressource.capabilities.delete !== true) continue;
        resultat.push({
          id: nom,
          label: surcharge.label ?? humaniserLibelle(nom),
          endpoint: `${ressource.endpoint}/{id}`,
          method: 'DELETE',
          confirmation: surcharge.confirmation,
          visibleSi: surcharge.visibleSi,
          disabledSi: surcharge.disabledSi,
          tone: surcharge.tone ?? 'danger',
          type: 'supprimer',
        });
        traites.add(nom);
        continue;
      }
      const action = actionsBackend.get(nom);
      if (!action) continue;
      resultat.push({
        id: nom,
        label: surcharge.label ?? humaniserLibelle(nom),
        endpoint: `${ressource.endpoint}/{id}/actions/${enc(nom)}`,
        method: surcharge.method ?? 'POST',
        confirmation: surcharge.confirmation,
        visibleSi: surcharge.visibleSi,
        disabledSi: surcharge.disabledSi,
        tone: surcharge.tone,
        type: action.type,
      });
      traites.add(nom);
    }
  }
  for (const action of ressource.actions) {
    if (traites.has(action.name)) continue;
    resultat.push({
      id: action.name,
      label: humaniserLibelle(action.name),
      endpoint: `${ressource.endpoint}/{id}/actions/${enc(action.name)}`,
      method: 'POST',
      type: action.type,
    });
  }
  if (
    ressource.capabilities.delete === true &&
    !surcharges &&
    !traites.has('supprimer')
  ) {
    resultat.push({
      id: 'supprimer',
      label: 'Supprimer',
      endpoint: `${ressource.endpoint}/{id}`,
      method: 'DELETE',
      tone: 'danger',
      type: 'supprimer',
    });
  }
  return resultat;
}

function libelleRessource(
  nom: string,
  surcharges: ReadonlyMap<string, ResourceSurcharge>,
): string {
  return surcharges.get(nom)?.label ?? humaniserLibelle(nom);
}

function construirePages<T extends object>(
  ressource: ResourceBackendDto,
  resourceLabel: string,
  champs: readonly ChampMeta[],
  surcharge: ResourceSurcharge<T> | undefined,
  champsDetail: readonly ChampMeta[] | undefined,
  detailLabel: string | undefined,
  surcharges: ReadonlyMap<string, ResourceSurcharge>,
): ResourceMeta<T>['pages'] {
  const colonnes: Colonne<T>[] = [];
  const criteres: ChampVue[] = [];
  let ordreCritere = 1;
  for (const champ of champs) {
    if (champ.readable && !champ.virtual) {
      colonnes.push({ key: champ.name, sortable: champ.sortable === true });
    }
    if (champ.readable && champ.filter && champ.filter !== 'none') {
      criteres.push({ name: champ.name, order: ordreCritere++ });
    }
  }
  const modifiableSi =
    surcharge?.pages?.consulte?.modifiableSi ?? surcharge?.modifiableSi;
  const liens: Lien<T>[] = [
    {
      label: 'Consulter',
      href: (row) => `/apj/${enc(ressource.name)}/${enc(idDeLigne(row))}`,
    },
  ];
  if (ressource.capabilities.update === true) {
    liens.push({
      label: 'Modifier',
      href: (row) => `/apj/${enc(ressource.name)}/${enc(idDeLigne(row))}/modifier`,
      ...(modifiableSi ? { visibleSi: modifiableSi } : {}),
    });
  }
  const rechercheGenerique: PageRecherche<T> = {
    title: resourceLabel,
    criteria: criteres,
    columns: colonnes,
    links: liens,
    pageSize: 25,
    createHref: `/apj/${enc(ressource.name)}/nouvelle`,
    createLabel: 'Nouvelle entrée',
  };
  const recherche = {
    ...rechercheGenerique,
    ...(surcharge?.pages?.recherche ?? {}),
  };

  const actions = construireActions<T>(ressource, surcharge?.pages?.consulte?.actions);
  const consulteGenerique: PageConsulte<T> = {
    title: resourceLabel,
    fields: champsParPredicat(champs, (champ) => champ.readable === true),
    actions,
    returnHref: `/apj/${enc(ressource.name)}`,
    editHref: (row) => `/apj/${enc(ressource.name)}/${enc(idDeLigne(row))}/modifier`,
    ...(modifiableSi ? { modifiableSi } : {}),
  };
  const surchargeConsulte = surcharge?.pages?.consulte;
  let consulte: PageConsulte<T> = consulteGenerique;
  if (surchargeConsulte) {
    const { actions: surchargesActions, ...reste } = surchargeConsulte;
    consulte = {
      ...consulteGenerique,
      ...reste,
      actions: construireActions<T>(ressource, surchargesActions),
    };
    if (!consulte.modifiableSi && modifiableSi) {
      consulte.modifiableSi = modifiableSi;
    }
  }

  const formGenerique: PageInsert['form'] = {
    fields: champsParPredicat(champs, (champ) => champ.writable === true),
  };
  const editFields = champsParPredicat(champs, (champ) => champ.writable === true).map(
    (vue) => {
      const champ = champs.find((item) => item.name === vue.name);
      return champ?.creationOnly === true
        ? { ...vue, readonly: true, submit: false }
        : vue;
    },
  );
  const editFormGenerique: PageInsert['form'] = { fields: editFields };
  const insertGenerique: PageInsert = {
    title: `Nouveau ${resourceLabel.toLowerCase()}`,
    editTitle: `Modifier ${resourceLabel.toLowerCase()}`,
    form: formGenerique,
    editForm: editFormGenerique,
  };
  const surchargeInsert = surcharge?.pages?.insert;
  const insert: PageInsert = {
    ...insertGenerique,
    ...(surchargeInsert ?? {}),
    form: surchargeInsert?.form ?? formGenerique,
    editForm: surchargeInsert?.editForm ?? editFormGenerique,
  };

  let insertMultiple: PageInsertMultiple | undefined;
  if (ressource.masterDetail) {
    const detailNom = ressource.masterDetail.detailResource;
    const champsDetailEffectifs = champsDetail ?? [];
    const detailTitle = detailLabel ?? humaniserLibelle(detailNom);
    const detailFields: ChampVue[] = [];
    if (champsDetailEffectifs.some((champ) => champ.name === 'id')) {
      detailFields.push({ name: 'id', visible: false, submit: false });
    }
    const linkField = ressource.masterDetail.parentLinkField;
    if (champsDetailEffectifs.some((champ) => champ.name === linkField)) {
      detailFields.push({ name: linkField, visible: false, submit: false });
    }
    detailFields.push(
      ...champsParPredicat(
        champsDetailEffectifs,
        (champ) => champ.writable === true,
      ),
    );
    const generique: PageInsertMultiple = {
      title: `Nouveau ${resourceLabel.toLowerCase()}`,
      editTitle: `Modifier ${resourceLabel.toLowerCase()}`,
      parentForm: formGenerique,
      detailTitle,
      detailFields,
    };
    const surchargeMultiple = surcharge?.pages?.insertMultiple;
    insertMultiple = {
      ...generique,
      ...(surchargeMultiple ?? {}),
      parentForm: surchargeMultiple?.parentForm ?? generique.parentForm,
      detailFields: surchargeMultiple?.detailFields ?? generique.detailFields,
    };
    void surcharges;
  }

  return {
    recherche,
    consulte,
    insert,
    insertMultiple,
  };
}

/** Fusionne les métadonnées backend et les surcharges de présentation frontend. */
export function fusionnerMetadata(
  reponseBrute: unknown,
  surcharges: readonly ResourceSurcharge<never>[],
): {
  ressources: ReadonlyMap<string, ResourceMeta<never>>;
  lookups: ReadonlyMap<string, LookupMeta>;
} {
  const reponse = validerMetadata(reponseBrute);
  const parNomSurcharge = new Map<string, ResourceSurcharge>();
  for (const surcharge of surcharges) {
    if (parNomSurcharge.has(surcharge.name)) {
      throw new Error(`Surcharge APJ dupliquée : ${surcharge.name}`);
    }
    parNomSurcharge.set(surcharge.name, surcharge as unknown as ResourceSurcharge);
  }
  const lookups = new Map<string, LookupMeta>();
  for (const [nom, definition] of Object.entries(reponse.lookups)) {
    lookups.set(nom, {
      name: definition.name,
      resource: definition.name,
      valueField: definition.valueField,
      labelField: definition.labelField,
      searchFields: [...definition.searchFields],
    });
  }
  const champsParRessource = new Map<string, ChampMeta[]>();
  for (const [nom, ressource] of Object.entries(reponse.resources)) {
    const surcharge = parNomSurcharge.get(nom) as ResourceSurcharge<never> | undefined;
    const surchargesChamps = new Map<string, ChampSurcharge>();
    for (const champ of surcharge?.fields ?? []) {
      surchargesChamps.set(champ.name, champ);
    }
    const champs = ressource.fields.map((champ) =>
      construireChamp(champ, surchargesChamps.get(champ.name), reponse.lookups, nom),
    );
    champsParRessource.set(nom, champs);
  }
  const ressources = new Map<string, ResourceMeta<never>>();
  for (const [nom, ressource] of Object.entries(reponse.resources)) {
    const surcharge = parNomSurcharge.get(nom) as ResourceSurcharge<never> | undefined;
    const champs = champsParRessource.get(nom) ?? [];
    const detailNom = ressource.masterDetail?.detailResource;
    const label = libelleRessource(nom, parNomSurcharge);
    let masterDetail: ResourceMeta['masterDetail'];
    if (ressource.masterDetail) {
      masterDetail = {
        detailResource: ressource.masterDetail.detailResource,
        parentLinkField: ressource.masterDetail.parentLinkField,
        ...(surcharge?.masterDetail ?? {}),
      };
    }
    const pages = construirePages(
      ressource,
      label,
      champs,
      surcharge,
      detailNom ? champsParRessource.get(detailNom) : undefined,
      detailNom ? libelleRessource(detailNom, parNomSurcharge) : undefined,
      parNomSurcharge,
    );
    ressources.set(nom, {
      name: ressource.name,
      label,
      endpoint: ressource.endpoint,
      exposed: ressource.exposed,
      capabilities: { ...ressource.capabilities },
      masterDetail,
      fields: champs,
      actions: ressource.actions,
      relations: ressource.relations,
      pages,
    } as ResourceMeta<never>);
  }
  return { ressources, lookups };
}

/** Accès aux métadonnées APJ chargées depuis le backend. */
@Injectable({ providedIn: 'root' })
export class ApjMetaService {
  private readonly http = inject(HttpClient);
  private readonly surcharges: readonly ResourceSurcharge[];
  readonly chargementEnCours = signal(false);
  readonly erreur = signal<string | null>(null);
  private readonly _ressources = signal<ReadonlyMap<string, ResourceMeta>>(new Map());
  private readonly _lookups = signal<ReadonlyMap<string, LookupMeta>>(new Map());
  private requeteEnCours: Observable<void> | null = null;
  private generation = 0;
  private chargee = false;

  constructor(@Inject(APJ_RESOURCE_REGISTRY) registry: readonly ApjResourceSurcharge[]) {
    const vus = new Set<string>();
    for (const surcharge of registry) {
      if (vus.has(surcharge.name)) {
        throw new Error(`Surcharge APJ dupliquée : ${surcharge.name}`);
      }
      vus.add(surcharge.name);
    }
    this.surcharges = registry as unknown as readonly ResourceSurcharge[];
  }

  /** Charge les métadonnées une seule fois ; un appel concurrent partage la requête. */
  charger(): Observable<void> {
    if (this.chargee) return of(undefined);
    if (this.requeteEnCours) return this.requeteEnCours;
    const generation = this.generation;
    this.chargementEnCours.set(true);
    this.erreur.set(null);
    const url = `${API_BASE_URL}/apj/metadata`;
    const requete = this.http.get<unknown>(url).pipe(
      map((reponse) => {
        if (generation !== this.generation) return;
        const fusion = fusionnerMetadata(reponse, this.surcharges as readonly ResourceSurcharge<never>[]);
        this._ressources.set(fusion.ressources as unknown as ReadonlyMap<string, ResourceMeta>);
        this._lookups.set(fusion.lookups);
        this.chargee = true;
      }),
      catchError((error: unknown) => {
        if (generation === this.generation) {
          const problem: ApiProblem = toApiProblem(error);
          this.erreur.set(apiProblemMessage(problem));
          this.chargee = false;
        }
        return throwError(() => error);
      }),
      finalize(() => {
        if (generation === this.generation) {
          this.chargementEnCours.set(false);
          this.requeteEnCours = null;
        }
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.requeteEnCours = requete;
    return requete;
  }

  reessayer(): Observable<void> {
    this.effacer();
    return this.charger();
  }

  /** Vide le cache mémoire et annule toute réponse en vol. */
  reinitialiser(): void {
    this.effacer();
  }

  viderCache(): void {
    this.effacer();
  }

  estChargee(): boolean {
    return this.chargee;
  }

  ressourcesListables(): ApjResourceDefinition[] {
    const resultat: ApjResourceDefinition[] = [];
    for (const resource of this._ressources().values()) {
      if (resource.capabilities?.list === true && resource.pages.recherche) {
        resultat.push(resource as ApjResourceDefinition);
      }
    }
    return resultat;
  }

  premiereRessourceListable(): string | null {
    const listables = this.ressourcesListables();
    return listables.length ? listables[0].name : null;
  }

  trouver<T extends object = Record<string, unknown>>(name: string): ResourceMeta<T> | undefined {
    const resource = this._ressources().get(name);
    return resource ? (resource as unknown as ResourceMeta<T>) : undefined;
  }

  obtenir<T extends object = Record<string, unknown>>(name: string): ResourceMeta<T> {
    const resource = this.trouver<T>(name);
    if (!resource) {
      throw new Error(`Ressource APJ inconnue : ${name}`);
    }
    return resource;
  }

  trouverLookup(name: string): LookupMeta | undefined {
    return this._lookups().get(name)
      ?? [...this._lookups().values()].find((lookup) => lookup.resource === name);
  }

  obtenirLookup(name: string): LookupMeta {
    const lookup = this.trouverLookup(name);
    if (!lookup) throw new Error(`Lookup APJ inconnu : ${name}`);
    return lookup;
  }

  private effacer(): void {
    this.generation += 1;
    this.requeteEnCours = null;
    this.chargee = false;
    this.chargementEnCours.set(false);
    this.erreur.set(null);
    this._ressources.set(new Map());
    this._lookups.set(new Map());
  }
}
