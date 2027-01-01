import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { FormControl } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, ActivatedRouteSnapshot, Route, Router, RouterStateSnapshot, Routes, UrlTree, convertToParamMap, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ApiProblem } from '../api/api.models';
import { ApjActionBarComponent } from './components/apj-action-bar.component';
import { ApjChampComponent } from './components/apj-champ.component';
import { ApjFormulaireComponent } from './components/apj-formulaire.component';
import { erreursChamp, validateurDateIso } from './components/apj-form-validation';
import { ApjLookupComponent } from './components/apj-lookup.component';
import { ApjPageRechercheComponent } from './components/apj-page-recherche.component';
import { ApjPageConsulteComponent } from './components/apj-page-consulte.component';
import { ApjPageInsertComponent } from './components/apj-page-insert.component';
import { ApjResourcePageComponent } from './components/apj-resource-page.component';
import { actionsSelonCapacites, colonnesAffichage, ficheAffichage } from './components/apj-field-mapping';
import { ApjPageInsertMultipleComponent } from './components/apj-page-insert-multiple.component';
import { champsDuMeta } from './components/apj-field-mapping';
import { creerControleChamp } from './components/apj-form-helpers';
import {
  construirePayloadMaitreDetail,
  creerSnapshotsLignes,
  empreinteValeurs,
  ligneEstAjoutee,
  ligneEstModifiee,
  repartirErreursMaitreDetail,
  verifierReponseMaitreDetail,
} from './components/apj-master-detail';
import {
  ActionMeta,
  ChampBackendDto,
  ChampMeta,
  ChampVue,
  Colonne,
  ContexteGeneration,
  MetadataBackendDto,
  ResourceBackendDto,
  ResourceMeta,
  ResourceSurcharge,
  champVisible,
  conditionChampVraie,
} from './models';
import {
  APJ_ENDPOINT_ADAPTER,
  ApjActionService,
  ApjEndpointAdapter,
  ApjLookupService,
  ApjResourceService,
} from './services';
import { APJ_RESOURCE_REGISTRY, ApjMetaService } from './services';
import type { ApjResourceDefinition } from './services';
import { ApjRechercheComponent } from '../affichage/apj-recherche.component';
import { ApjListePageComponent } from '../affichage/apj-liste-page.component';
import { ApjTableauComponent } from '../affichage/apj-tableau.component';
import { APJ_RESOURCES } from '../../app.config';
import { MENU_GROUPES, construireMenuGroupes } from '../../app-menu';
import { routes } from '../../app.routes';
import { ActeSaisiePageComponent } from '../../features/commune/acte-saisie-page.component';
import { ApjMapComponent, pointGeoValide } from '../../features/carte/apj-map.component';
import { apjResourceGuard } from './apj-resource.guard';
import { typeActeChampNoms } from '../../features/commune/type-acte-champ.meta';
import { typeActeOperations } from '../../features/commune/type-acte.meta';
import { METADATA_BACKEND_FIXTURE } from './apj-metadata.fixture';
import type { ActeDto } from '../../features/commune/models';
import { fusionnerMetadata } from './services';
import {
  construireMetaActeInitiale,
  construireMetaActeSaisie,
  champEstObligatoireConfigure,
  limitePersonnes,
} from '../../features/commune/acte-saisie.config';

const METADATA_FUSIONNEE = fusionnerMetadata(
  METADATA_BACKEND_FIXTURE,
  APJ_RESOURCES as unknown as readonly ResourceSurcharge<never>[],
);

function metaRessource(
  name: string,
): ResourceMeta<Record<string, unknown>> {
  const meta = METADATA_FUSIONNEE.ressources.get(name);
  if (!meta) throw new Error(`Ressource de test introuvable : ${name}`);
  return meta as unknown as ResourceMeta<Record<string, unknown>>;
}

const acteMeta = metaRessource('actes') as unknown as ResourceMeta<ActeDto>;
const actePersonneMeta = metaRessource('acte-personne');
const communeMeta = metaRessource('communes');
const fokontanyMeta = metaRessource('fokontany');
const logementMeta = metaRessource('logements');
const mariageMeta = metaRessource('mariages');
const personneMeta = metaRessource('personnes');
const residenceMeta = metaRessource('residences');
const sexeMeta = metaRessource('sexes');
const typeActeMeta = metaRessource('types-actes');
const typeActeChampMeta = metaRessource('types-actes-champs');
const typeActeNecessaireMeta = metaRessource('types-actes-necessaires');

interface TestRow {
  id: string;
  nom: string;
  population: number | null;
  dateCreation: string | null;
  active: boolean;
}

const resource: ResourceMeta<TestRow> = {
  name: 'test',
  label: 'Test',
  endpoint: '/tests',
  fields: [
    { name: 'id', label: 'ID', type: 'text' },
    {
      name: 'nom',
      label: 'Nom',
      type: 'text',
      validations: [{ type: 'maxLength', valeur: 20, message: 'Trop long.' }],
    },
    { name: 'population', label: 'Population', type: 'number' },
    { name: 'dateCreation', label: 'Date', type: 'date' },
    { name: 'active', label: 'Actif', type: 'checkbox' },
  ],
  pages: {
    recherche: {
      title: 'Tests',
      criteria: [{ name: 'nom' }],
      columns: [{ key: 'id' }, { key: 'nom' }],
      pageSize: 10,
    },
  },
};

const guardedResource: ResourceMeta<TestRow> = {
  ...resource,
  capabilities: { list: true, read: true, create: true, update: true },
  pages: {
    ...resource.pages,
    consulte: { title: 'Test', fields: [] },
    insert: { title: 'Test', form: { fields: [] } },
  },
};

const detailResource: ResourceMeta<never> = {
  name: 'acte-personne',
  label: 'Personne liée',
  endpoint: '/acte-personnes',
  fields: [
    { name: 'id', label: 'Identifiant', type: 'text' },
    { name: 'idacte', label: 'Acte', type: 'text' },
    {
      name: 'personne',
      label: 'Personne',
      type: 'text',
      validations: [{ type: 'required', message: 'La personne est obligatoire.' }],
    },
  ],
  pages: {},
};

const masterDetailResource: ResourceMeta<never> = {
  name: 'actes',
  label: 'Acte',
  endpoint: '/apj/actes',
  masterDetail: {
    detailResource: 'acte-personne',
    parentLinkField: 'idacte',
    minRows: 1,
    maxRows: 3,
  },
  fields: [
    {
      name: 'reference',
      label: 'Référence',
      type: 'text',
      validations: [{ type: 'required', message: 'La référence est obligatoire.' }],
    },
  ],
  pages: {
    consulte: {
      title: (row) => String((row as unknown as { reference?: string }).reference ?? 'Acte'),
      fields: [{ name: 'reference', label: 'Référence' }],
    },
    insertMultiple: {
      title: 'Nouvel acte',
      editTitle: 'Modifier l’acte',
      parentForm: { fields: [{ name: 'reference', required: true }] },
      detailTitle: 'Personne',
      detailFields: [
        { name: 'id', visible: false, submit: false },
        { name: 'idacte', visible: false, submit: false },
        { name: 'personne', required: true },
      ],
    },
  },
};

const champsFormulaire: readonly ChampVue[] = [
  { name: 'id', visible: false, submit: false },
  { name: 'nom', required: true },
  { name: 'population' },
  { name: 'dateCreation' },
  { name: 'active' },
];

const generatedDetailResource: ResourceMeta<never> = {
  name: 'dossier-personnes',
  label: 'Personne du dossier',
  endpoint: '/dossier-personnes',
  fields: [
    { name: 'id', label: 'Identifiant', type: 'text' },
    { name: 'iddossier', label: 'Dossier', type: 'hidden' },
    {
      name: 'idpersonne',
      label: 'Personne',
      type: 'text',
      lookup: {
        resource: 'personnes',
        valueField: 'id',
        labelField: 'nomcomplet',
        searchFields: ['nomcomplet'],
      },
      validations: [{ type: 'required', message: 'La personne est obligatoire.' }],
    },
  ],
  pages: {},
};

function genererDesignationTest(contexte: ContexteGeneration): string {
  const type = (contexte.libelles['idtype'] ?? '').trim();
  if (!type) return '';
  const concernes = contexte.lignes
    .map((ligne) => (ligne.libelles['idpersonne'] ?? '').trim())
    .filter((nom) => nom.length > 0);
  const demandeur = (contexte.libelles['idpersonne'] ?? '').trim();
  const noms = concernes.length ? concernes : demandeur ? [demandeur] : [];
  return noms.length ? `${type} de ${noms.join(' et ')}` : type;
}

const generatedResource: ResourceMeta<never> = {
  name: 'dossiers',
  label: 'Dossier',
  endpoint: '/apj/dossiers',
  masterDetail: {
    detailResource: 'dossier-personnes',
    parentLinkField: 'iddossier',
    minRows: 1,
  },
  fields: [
    { name: 'id', label: 'Identifiant', type: 'text' },
    {
      name: 'idtype',
      label: 'Type',
      type: 'select',
      lookup: {
        resource: 'types-actes',
        valueField: 'id',
        labelField: 'nom',
        searchFields: ['nom'],
        initialLabelField: 'typelib',
      },
    },
    { name: 'typelib', label: 'Type', type: 'text' },
    {
      name: 'idpersonne',
      label: 'Demandeur',
      type: 'select',
      lookup: {
        resource: 'personnes',
        valueField: 'id',
        labelField: 'nomcomplet',
        searchFields: ['nomcomplet'],
        initialLabelField: 'personnelib',
      },
    },
    { name: 'personnelib', label: 'Demandeur', type: 'text' },
    {
      name: 'designation',
      label: 'Désignation',
      type: 'textarea',
      generation: { calculer: genererDesignationTest },
    },
  ],
  pages: {
    insertMultiple: {
      title: 'Nouveau dossier',
      parentForm: {
        fields: [
          { name: 'id', visible: false, submit: false },
          { name: 'typelib', visible: false, submit: false },
          { name: 'personnelib', visible: false, submit: false },
          { name: 'idtype', required: true },
          { name: 'idpersonne' },
          { name: 'designation' },
        ],
      },
      detailTitle: 'Personnes',
      detailFields: [
        { name: 'id', visible: false, submit: false },
        { name: 'iddossier', visible: false, submit: false },
        { name: 'idpersonne', required: true },
      ],
    },
  },
};

const conditionalDetailResource: ResourceMeta<never> = {
  name: 'demande-lignes',
  label: 'Ligne demande',
  endpoint: '/demande-lignes',
  fields: [
    { name: 'id', label: 'Identifiant', type: 'text' },
    { name: 'iddemande', label: 'Demande', type: 'hidden' },
    {
      name: 'personne',
      label: 'Personne',
      type: 'text',
      validations: [{ type: 'required', message: 'La personne est obligatoire.' }],
    },
    {
      name: 'dateDetail',
      label: 'Date détail',
      type: 'date',
      validations: [{ type: 'required', message: 'La date détail est obligatoire.' }],
    },
  ],
  pages: {},
};

const conditionalMasterDetailResource: ResourceMeta<never> = {
  name: 'demandes',
  label: 'Demande',
  endpoint: '/apj/demandes',
  masterDetail: {
    detailResource: 'demande-lignes',
    parentLinkField: 'iddemande',
    minRows: 1,
  },
  fields: [
    {
      name: 'type',
      label: 'Type',
      type: 'select',
      options: [
        { value: 'NAISSANCE', label: 'Naissance' },
        { value: 'AUTRE', label: 'Autre' },
      ],
      validations: [{ type: 'required', message: 'Le type est obligatoire.' }],
    },
    {
      name: 'dateEvenement',
      label: 'Date événement',
      type: 'date',
      validations: [{ type: 'required', message: 'La date est obligatoire.' }],
    },
  ],
  pages: {
    insertMultiple: {
      title: 'Nouvelle demande',
      parentForm: {
        fields: [
          { name: 'type', required: true },
          {
            name: 'dateEvenement',
            required: true,
            visibleSi: { champ: 'type', operateur: 'egal', valeur: 'NAISSANCE' },
          },
        ],
      },
      detailTitle: 'Lignes',
      detailFields: [
        { name: 'id', visible: false, submit: false },
        { name: 'iddemande', visible: false, submit: false },
        { name: 'personne', required: true },
        {
          name: 'dateDetail',
          required: true,
          visibleSi: { champ: 'personne', operateur: 'egal', valeur: 'P1' },
        },
      ],
    },
  },
};

const conditionalFormulaireResource: ResourceMeta<Record<string, unknown>> = {
  name: 'form-conditionnel',
  label: 'Formulaire conditionnel',
  endpoint: '/form-conditionnel',
  fields: [
    {
      name: 'type',
      label: 'Type',
      type: 'select',
      options: [
        { value: 'NAISSANCE', label: 'Naissance' },
        { value: 'AUTRE', label: 'Autre' },
      ],
    },
    {
      name: 'dateEvenement',
      label: 'Date événement',
      type: 'date',
      validations: [{ type: 'required', message: 'La date est obligatoire.' }],
    },
    {
      name: 'commune',
      label: 'Commune',
      type: 'select',
      lookup: {
        resource: 'communes',
        valueField: 'idcommune',
        labelField: 'nom',
        searchFields: ['nom'],
      },
    },
    { name: 'commentaire', label: 'Commentaire', type: 'textarea' },
    { name: 'actif', label: 'Actif', type: 'checkbox' },
    { name: 'piece', label: 'Pièce', type: 'file' },
  ],
  pages: {},
};

const formattedDetailResource: ResourceMeta<never> = {
  name: 'lignes-formatees',
  label: 'Ligne formatée',
  endpoint: '/lignes-formatees',
  fields: [
    { name: 'id', label: 'Identifiant', type: 'text' },
    { name: 'idfiche', label: 'Fiche', type: 'hidden' },
    {
      name: 'idcommune',
      label: 'Commune',
      type: 'select',
      lookup: {
        resource: 'communes',
        valueField: 'id',
        labelField: 'nom',
        searchFields: ['nom'],
        initialLabelField: 'communelib',
        copyValues: { duree: 'dureeRestante' },
      },
    },
    {
      name: 'duree',
      label: 'Durée',
      type: 'number',
      format: (valeur) => (typeof valeur === 'number' ? `${valeur} mois` : null),
    },
  ],
  pages: {},
};

const formattedMasterDetailResource: ResourceMeta<never> = {
  name: 'fiches-formatees',
  label: 'Fiche formatée',
  endpoint: '/fiches-formatees',
  masterDetail: {
    detailResource: 'lignes-formatees',
    parentLinkField: 'idfiche',
  },
  fields: [{ name: 'id', label: 'Identifiant', type: 'text' }],
  pages: {
    consulte: {
      title: 'Fiche formatée',
      fields: [{ name: 'id' }],
    },
    insertMultiple: {
      title: 'Nouvelle fiche',
      parentForm: { fields: [{ name: 'id', visible: false, submit: false }] },
      detailTitle: 'Lignes',
      detailFields: [
        { name: 'id', visible: false, submit: false },
        { name: 'idfiche', visible: false, submit: false },
        { name: 'idcommune', required: true },
        { name: 'duree' },
      ],
    },
  },
};

function champBackendTest(
  name: string,
  type: ChampBackendDto['type'] = 'string',
  extras: Partial<ChampBackendDto> = {},
): ChampBackendDto {
  return {
    name,
    type,
    readable: true,
    writable: true,
    required: false,
    creationOnly: false,
    maxLength: 0,
    sortable: false,
    filter: 'none',
    virtual: false,
    lookup: null,
    choices: null,
    ...extras,
  };
}

const METADATA_TEST: MetadataBackendDto = (() => {
  type RessourceTest = Omit<ResourceBackendDto, 'fields'> & {
    fields: ChampBackendDto[];
  };
  const copie = JSON.parse(JSON.stringify(METADATA_BACKEND_FIXTURE)) as {
    resources: Record<string, RessourceTest>;
    lookups: MetadataBackendDto['lookups'];
  };
  copie.resources['acte-personne'].fields.push(
    champBackendTest('personne', 'string', { required: true }),
  );
  copie.resources['dossier-personnes'] = {
    name: 'dossier-personnes',
    endpoint: '/dossier-personnes',
    exposed: true,
    capabilities: { list: true, read: true, create: true, update: true, delete: true },
    fields: [
      champBackendTest('id', 'string', { writable: false }),
      champBackendTest('iddossier', 'string'),
      champBackendTest('idpersonne', 'string', { lookup: 'personnes' }),
    ],
    actions: [],
    masterDetail: null,
    relations: [],
  };
  copie.resources['demande-lignes'] = {
    name: 'demande-lignes',
    endpoint: '/demande-lignes',
    exposed: true,
    capabilities: { list: true, read: true, create: true, update: true, delete: true },
    fields: [
      champBackendTest('id', 'string', { writable: false }),
      champBackendTest('iddemande', 'string'),
      champBackendTest('personne', 'string'),
      champBackendTest('dateDetail', 'date'),
    ],
    actions: [],
    masterDetail: null,
    relations: [],
  };
  copie.resources['lignes-formatees'] = {
    name: 'lignes-formatees',
    endpoint: '/lignes-formatees',
    exposed: true,
    capabilities: { list: true, read: true, create: true, update: true, delete: true },
    fields: [
      champBackendTest('id', 'string', { writable: false }),
      champBackendTest('idfiche', 'string'),
      champBackendTest('idcommune', 'string', { lookup: 'communes' }),
      champBackendTest('duree', 'number'),
    ],
    actions: [],
    masterDetail: null,
    relations: [],
  };
  return copie as unknown as MetadataBackendDto;
})();

const SURCHARGES_TEST = [
  ...(APJ_RESOURCES as unknown as readonly ResourceSurcharge<never>[]),
  formattedDetailResource as unknown as ResourceSurcharge<never>,
];

function chargerMetadataTest(
  http: HttpTestingController,
  reponse: MetadataBackendDto = METADATA_TEST,
): ApjMetaService {
  const metadata = TestBed.inject(ApjMetaService);
  metadata.charger().subscribe();
  http
    .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
    .flush(reponse);
  return metadata;
}

function routesPlates(): Route[] {
  const resultat: Route[] = [];
  const parcourir = (definitions: readonly Route[]): void => {
    for (const route of definitions) {
      resultat.push(route);
      if (route.children) parcourir(route.children);
    }
  };
  parcourir(routes);
  return resultat;
}

const champsConditionnels: readonly ChampVue[] = [
  { name: 'type', required: true },
  {
    name: 'dateEvenement',
    required: true,
    visibleSi: { champ: 'type', operateur: 'egal', valeur: 'NAISSANCE' },
  },
  {
    name: 'commune',
    visibleSi: { champ: 'type', operateur: 'egal', valeur: 'NAISSANCE' },
  },
  { name: 'commentaire' },
  { name: 'actif' },
  { name: 'piece' },
];

describe('APJ core', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: APJ_RESOURCE_REGISTRY,
          useValue: SURCHARGES_TEST,
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('charge la liste, recherche et change de page avec les bons paramètres', () => {
    const component = new ApjPageRechercheComponent<TestRow>(TestBed.inject(ApjResourceService));
    component.resource = resource;
    component.ngOnInit();

    http
      .expectOne(
        (request) =>
          request.url === '/api/v1/tests' &&
          request.params.get('page') === '1' &&
          request.params.get('pageSize') === '10',
      )
      .flush({ rows: [], page: 1, pageSize: 10, total: 0 });

    component.rechercher({ nom: ' Alpha ' });
    http
      .expectOne(
        (request) =>
          request.url === '/api/v1/tests' &&
          request.params.get('nom') === 'Alpha' &&
          request.params.get('page') === '1',
      )
      .flush({ rows: [], page: 1, pageSize: 10, total: 0 });

    component.allerPage(2);
    http
      .expectOne(
        (request) =>
          request.url === '/api/v1/tests' &&
          request.params.get('nom') === 'Alpha' &&
          request.params.get('page') === '2',
      )
      .flush({ rows: [], page: 2, pageSize: 10, total: 0 });

    component.changerTaillePage(50);
    http
      .expectOne(
        (request) =>
          request.url === '/api/v1/tests' &&
          request.params.get('pageSize') === '50' &&
          request.params.get('page') === '1',
      )
      .flush({ rows: [], page: 1, pageSize: 50, total: 0 });

    component.trier('nom');
    http
      .expectOne(
        (request) => request.params.get('sort') === 'nom' && request.params.get('order') === 'asc',
      )
      .flush({ rows: [], page: 1, pageSize: 50, total: 0 });

    component.trier('nom');
    http
      .expectOne(
        (request) => request.params.get('sort') === 'nom' && request.params.get('order') === 'desc',
      )
      .flush({ rows: [], page: 1, pageSize: 50, total: 0 });
    component.ngOnDestroy();
  });

  it('charge toutes les pages avec rechercherTout et annule une pagination en cours', () => {
    const service = TestBed.inject(ApjResourceService);
    const premierePage: TestRow[] = Array.from({ length: 200 }, (_, index) => ({
      id: `T${index + 1}`,
      nom: `Nom ${index + 1}`,
      population: null,
      dateCreation: null,
      active: true,
    }));
    let lignes: TestRow[] = [];
    let termine = false;
    service.rechercherTout<TestRow>(resource, { nom: 'Alpha' }).subscribe({
      next: (value) => (lignes = value),
      complete: () => (termine = true),
    });

    const premiere = http.expectOne(
      (request) =>
        request.url === '/api/v1/tests' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '200' &&
        request.params.get('nom') === 'Alpha',
    );
    premiere.flush({ rows: premierePage, page: 1, pageSize: 200, total: 201 });
    const seconde = http.expectOne(
      (request) =>
        request.url === '/api/v1/tests' &&
        request.params.get('page') === '2' &&
        request.params.get('pageSize') === '200' &&
        request.params.get('nom') === 'Alpha',
    );
    seconde.flush({
      rows: [{ id: 'T201', nom: 'Nom 201', population: null, dateCreation: null, active: true }],
      page: 2,
      pageSize: 200,
      total: 201,
    });
    expect(lignes).toHaveLength(201);
    expect(lignes[200].id).toBe('T201');
    expect(termine).toBe(true);

    let recu: TestRow[] | undefined;
    const annulation = service.rechercherTout<TestRow>(resource).subscribe((value) => (recu = value));
    http.expectOne(
      (request) =>
        request.url === '/api/v1/tests' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '200',
    ).flush({ rows: premierePage, page: 1, pageSize: 200, total: 201 });
    const suivante = http.expectOne(
      (request) =>
        request.url === '/api/v1/tests' &&
        request.params.get('page') === '2' &&
        request.params.get('pageSize') === '200',
    );
    annulation.unsubscribe();
    expect(suivante.cancelled).toBe(true);
    expect(recu).toBeUndefined();
  });

  it('prépare des filtres date/nombre et un lookup pour la recherche Acte', () => {
    const criteres = champsDuMeta(
      acteMeta,
      acteMeta.pages.recherche?.criteria ?? [],
    );
    expect(criteres.find((champ) => champ.name === 'dateacte')?.type).toBe('date');
    expect(criteres.find((champ) => champ.name === 'montant')?.type).toBe('number');
    expect(criteres.find((champ) => champ.name === 'idtypeacte')?.lookup?.resource)
      .toBe('types-actes');

    const recherche = new ApjRechercheComponent();
    recherche.champs = criteres;
    let resultat: Record<string, string> | undefined;
    recherche.rechercher.subscribe((valeurs) => (resultat = valeurs));
    recherche.mettreAJour('dateacte', '2026-12-25');
    recherche.mettreAJour('montant', 0);
    recherche.mettreAJour('idtypeacte', 'AUTRE');
    recherche.soumettre();
    expect(resultat).toEqual({
      dateacte: '2026-12-25',
      montant: '0',
      idtypeacte: 'AUTRE',
    });
  });

  it('conserve les types du formulaire, omet le champ caché exclu et affiche les erreurs serveur', () => {
    const component = new ApjFormulaireComponent<TestRow>();
    component.resource = resource;
    component.champs = champsFormulaire;
    component.valeurs = {
      id: 'hidden-id',
      nom: 'Village',
      population: 1200,
      dateCreation: '2024-01-02',
      active: true,
    };
    component.ngOnChanges();

    expect(component.form.controls['population'].value).toBe(1200);
    expect(component.form.controls['dateCreation'].value).toBe('2024-01-02');
    expect(component.form.controls['active'].value).toBe(true);

    let payload: Record<string, unknown> | undefined;
    component.enregistrer.subscribe((value) => (payload = value));
    component.soumettre();
    expect(payload).toEqual({
      nom: 'Village',
      population: 1200,
      dateCreation: '2024-01-02',
      active: true,
    });

    component.serverErrors = { nom: ['Nom déjà utilisé.'] };
    component.ngOnChanges();
    expect(component.erreurs('nom')).toContain('Nom déjà utilisé.');
    expect(component.form.controls['nom'].hasError('server')).toBe(true);

    component.soumettre();
    expect(component.form.controls['nom'].hasError('server')).toBe(false);
    expect(component.erreurs('nom')).not.toContain('Nom déjà utilisé.');
    expect(payload).toEqual({
      nom: 'Village',
      population: 1200,
      dateCreation: '2024-01-02',
      active: true,
    });
  });

  it('demande confirmation et appelle uniquement l’endpoint d’action explicite', () => {
    const confirm = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    const component = new ApjActionBarComponent<TestRow>(TestBed.inject(ApjActionService));
    const action: ActionMeta<TestRow> = {
      id: 'supprimer',
      label: 'Supprimer',
      endpoint: '/tests/{id}',
      method: 'DELETE',
      confirmation: 'Confirmer ?',
    };
    component.actions = [action];
    component.ligne = {
      id: 'a/b',
      nom: 'Village',
      population: null,
      dateCreation: null,
      active: true,
    };
    component.id = 'a/b';

    let succes = false;
    component.succes.subscribe(() => (succes = true));
    component.executer(action);

    const request = http.expectOne('/api/v1/tests/a%2Fb');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    expect(confirm).toHaveBeenCalledWith('Confirmer ?');
    expect(succes).toBe(true);

    confirm.mockReturnValue(false);
    component.executer(action);
    http.expectNone('/api/v1/tests/a%2Fb');
  });

  it('diffère la recherche de lookup, respecte le minimum et met en cache les résultats', () => {
    const service = TestBed.inject(ApjLookupService);
    const lookup = {
      resource: 'communes',
      valueField: 'idcommune',
      labelField: 'nom',
      searchFields: ['nom'],
      minChars: 2,
      limit: 20,
      debounceMs: 250,
    } as const;
    let tropCourt: readonly { value: string; label: string }[] = [];
    service.rechercher(lookup, 'A').subscribe((items) => (tropCourt = items));
    expect(tropCourt).toEqual([]);
    http.expectNone('/api/v1/apj/lookups/communes');

    vi.useFakeTimers();
    try {
      let resultat: readonly { value: string; label: string }[] = [];
      service.rechercher(lookup, 'An').subscribe((items) => (resultat = items));
      vi.advanceTimersByTime(249);
      http.expectNone('/api/v1/apj/lookups/communes');
      vi.advanceTimersByTime(1);
      http
        .expectOne(
          (request) =>
            request.url === '/api/v1/apj/lookups/communes' &&
            request.params.get('q') === 'An' &&
            request.params.get('limit') === '20',
        )
        .flush({ items: [{ value: 'C01', label: 'Analamanga' }] });
      expect(resultat).toEqual([{ value: 'C01', label: 'Analamanga' }]);

      let cache: readonly { value: string; label: string }[] = [];
      service.rechercher(lookup, 'An').subscribe((items) => (cache = items));
      expect(cache).toEqual([{ value: 'C01', label: 'Analamanga' }]);
      http.expectNone('/api/v1/apj/lookups/communes');
    } finally {
      vi.useRealTimers();
    }
  });

  it('transmet le contexte du lookup, sépare le cache et conserve les valeurs d’option', () => {
    const service = TestBed.inject(ApjLookupService);
    const lookup = {
      resource: 'lignes-vente',
      valueField: 'id',
      labelField: 'idproduit',
      searchFields: ['idproduit'],
      minChars: 2,
      debounceMs: 0,
      contextFields: { idvente: 'vente' },
    } as const;
    let premiereRecherche: readonly {
      value: string;
      label: string;
      values?: Readonly<Record<string, unknown>>;
    }[] = [];
    let secondeRecherche: readonly {
      value: string;
      label: string;
      values?: Readonly<Record<string, unknown>>;
    }[] = [];

    vi.useFakeTimers();
    try {
      service.rechercher(lookup, 'PR', { vente: 'V1' }).subscribe(
        (items) => (premiereRecherche = items),
      );
      vi.advanceTimersByTime(1);
      http.expectOne((request) =>
        request.url === '/api/v1/apj/lookups/lignes-vente' &&
        request.params.get('q') === 'PR' &&
        request.params.get('idvente') === 'V1',
      ).flush({
        items: [{
          value: 'VD1',
          label: 'PR001',
          values: { idproduit: 'PR001', qte: 3, unite: 'U1' },
        }],
      });
      expect(premiereRecherche).toEqual([{
        value: 'VD1',
        label: 'PR001',
        values: { idproduit: 'PR001', qte: 3, unite: 'U1' },
      }]);

      service.rechercher(lookup, 'PR', { vente: 'V1' }).subscribe(
        (items) => (secondeRecherche = items),
      );
      expect(secondeRecherche).toEqual(premiereRecherche);
      http.expectNone('/api/v1/apj/lookups/lignes-vente');

      service.rechercher(lookup, 'PR', { vente: 'V2' }).subscribe();
      vi.advanceTimersByTime(1);
      http.expectOne((request) =>
        request.url === '/api/v1/apj/lookups/lignes-vente' &&
        request.params.get('idvente') === 'V2',
      ).flush({ items: [] });
    } finally {
      vi.useRealTimers();
    }
  });

  it('charge les lookups personnes et types d’actes depuis la liste blanche', () => {
    const service = TestBed.inject(ApjLookupService);
    let personnes: readonly { value: string; label: string }[] = [];
    let types: readonly { value: string; label: string }[] = [];

    vi.useFakeTimers();
    try {
      service.rechercher(
        {
          resource: 'personnes',
          valueField: 'id',
          labelField: 'nomcomplet',
          searchFields: ['nomcomplet'],
          minChars: 2,
          debounceMs: 0,
        },
        'Rak',
      ).subscribe((items) => (personnes = items));
      vi.advanceTimersByTime(1);
      http
        .expectOne('/api/v1/apj/lookups/personnes?q=Rak&limit=20')
        .flush({ items: [{ value: 'PER001', label: 'Rakoto Jean' }] });

      service.rechercher(
        {
          resource: 'types-actes',
          valueField: 'id',
          labelField: 'nom',
          searchFields: ['nom'],
          minChars: 2,
          debounceMs: 0,
        },
        'Naissance',
      ).subscribe((items) => (types = items));
      vi.advanceTimersByTime(1);
      http
        .expectOne('/api/v1/apj/lookups/types-actes?q=Naissance&limit=20')
        .flush({ items: [{ value: 'NAISSANCE', label: 'Acte de naissance' }] });

      expect(personnes).toEqual([{ value: 'PER001', label: 'Rakoto Jean' }]);
      expect(types).toEqual([{ value: 'NAISSANCE', label: 'Acte de naissance' }]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('annule la recherche remplacée, sélectionne un résultat et affiche les erreurs', () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(ApjLookupComponent);
      fixture.componentRef.setInput('lookup', {
        resource: 'communes',
        valueField: 'idcommune',
        labelField: 'nom',
        searchFields: ['nom'],
        minChars: 2,
        debounceMs: 250,
      });
      fixture.componentRef.setInput('label', 'Commune');
      fixture.detectChanges(false);

      const input = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
      const selectionnes: unknown[] = [];
      const options: unknown[] = [];
      fixture.componentInstance.valeurChange.subscribe((value) => selectionnes.push(value));
      fixture.componentInstance.optionChange.subscribe((option) => options.push(option));
      input.value = 'An';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.value = 'Anal';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      vi.advanceTimersByTime(250);

      http
        .expectOne(
          (request) =>
            request.url === '/api/v1/apj/lookups/communes' &&
            request.params.get('q') === 'Anal',
        )
        .flush({ items: [{ value: 'C01', label: 'Analamanga' }] });
      expect(fixture.componentInstance.resultats).toEqual([
        { value: 'C01', label: 'Analamanga' },
      ]);
      fixture.detectChanges(false);
      expect(fixture.nativeElement.textContent).toContain('Analamanga');

      fixture.componentInstance.selectionner({ value: 'C01', label: 'Analamanga' });
      fixture.detectChanges(false);
      expect(selectionnes).toContain('C01');
      expect(options).toContainEqual({ value: 'C01', label: 'Analamanga' });
      expect(fixture.componentInstance.texte).toBe('Analamanga');

      input.value = 'Erreur';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      vi.advanceTimersByTime(250);
      http
        .expectOne('/api/v1/apj/lookups/communes?q=Erreur&limit=20')
        .flush(
          { status: 403, title: 'Accès refusé', detail: 'Lookup interdit.' },
          { status: 403, statusText: 'Forbidden' },
        );
      expect(fixture.componentInstance.erreur).toBe('Lookup interdit.');
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('annule un lookup en cours et efface sa sélection lorsque le contexte change', () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(ApjLookupComponent);
      fixture.componentRef.setInput('lookup', {
        resource: 'lots-disponibles',
        valueField: 'id',
        labelField: 'id',
        searchFields: ['id'],
        minChars: 2,
        debounceMs: 250,
        contextFields: { idmagasin: 'magasin' },
      });
      fixture.componentRef.setInput('contextValues', { magasin: 'M1' });
      fixture.detectChanges(false);
      const changements: unknown[] = [];
      fixture.componentInstance.valeurChange.subscribe((value) => changements.push(value));

      const input = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
      input.value = 'LO';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      vi.advanceTimersByTime(250);
      const request = http.expectOne((candidate) =>
        candidate.url === '/api/v1/apj/lookups/lots-disponibles' &&
        candidate.params.get('idmagasin') === 'M1',
      );

      fixture.componentRef.setInput('contextValues', { magasin: 'M2' });
      fixture.detectChanges(false);

      expect(request.cancelled).toBe(true);
      expect(fixture.componentInstance.texte).toBe('');
      expect(fixture.componentInstance.resultats).toEqual([]);
      expect(changements).toEqual([null]);
      expect(input.value).toBe('');
      fixture.destroy();

      const selectionFixture = TestBed.createComponent(ApjLookupComponent);
      selectionFixture.componentRef.setInput('lookup', {
        resource: 'lots-disponibles',
        valueField: 'id',
        labelField: 'id',
        searchFields: ['id'],
        contextFields: { idmagasin: 'magasin' },
      });
      selectionFixture.componentRef.setInput('contextValues', { magasin: 'M1' });
      selectionFixture.componentRef.setInput('valeur', 'LOT1');
      selectionFixture.componentRef.setInput('initialLabel', 'LOT1');
      selectionFixture.detectChanges(false);
      const selectionsEffacees: unknown[] = [];
      selectionFixture.componentInstance.valeurChange.subscribe(
        (value) => selectionsEffacees.push(value),
      );
      selectionFixture.componentRef.setInput('contextValues', { magasin: 'M2' });
      selectionFixture.detectChanges(false);
      expect(selectionFixture.componentInstance.texte).toBe('');
      expect(selectionsEffacees).toEqual([null]);
      selectionFixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('rend un champ date natif avec calendrier et émet une valeur ISO', () => {
    const fixture = TestBed.createComponent(ApjChampComponent);
    fixture.componentRef.setInput('champ', {
      name: 'dateCreation',
      label: 'Date',
      type: 'date',
    });
    fixture.componentRef.setInput('vue', { name: 'dateCreation' });
    fixture.componentRef.setInput('valeur', '2024-01-02');
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.type).toBe('date');
    expect(input.value).toBe('2024-01-02');

    let emise: unknown;
    fixture.componentInstance.valeurChange.subscribe((value) => (emise = value));
    input.value = '2024-02-29';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(emise).toBe('2024-02-29');
    fixture.destroy();
  });

  it('valide les dates ISO et refuse les dates impossibles ou l’ancien format', () => {
    expect(new FormControl('2024-02-29', [validateurDateIso]).valid).toBe(true);
    expect(new FormControl('', [validateurDateIso]).valid).toBe(true);
    expect(new FormControl('2024-02-30', [validateurDateIso]).hasError('dateInvalide'))
      .toBe(true);
    expect(new FormControl('02/01/2024', [validateurDateIso]).hasError('dateInvalide'))
      .toBe(true);
  });

  it('génère la désignation, la rend modifiable et exclut les champs cachés du payload', () => {
    chargerMetadataTest(http);
    const fixture = TestBed.createComponent(ApjPageInsertMultipleComponent);
    fixture.componentRef.setInput('resource', generatedResource);
    fixture.detectChanges(false);
    const component = fixture.componentInstance;

    component.changerOption(component.parentForm, 'idtype', {
      value: 'NAISSANCE',
      label: 'Acte de naissance',
    });
    expect(component.parentForm.controls['designation'].value).toBe('Acte de naissance');

    component.changerOption(component.parentForm, 'idpersonne', {
      value: 'PER001',
      label: 'Rakoto Jean',
    });
    expect(component.parentForm.controls['designation'].value).toBe(
      'Acte de naissance de Rakoto Jean',
    );

    component.changerOption(component.details.at(0), 'idpersonne', {
      value: 'PER002',
      label: 'Enfant Un',
    });
    expect(component.parentForm.controls['designation'].value).toBe(
      'Acte de naissance de Enfant Un',
    );

    component.changer(component.parentForm, 'designation', 'Désignation personnalisée');
    component.changerOption(component.parentForm, 'idtype', {
      value: 'RESIDENCE',
      label: 'Certificat de résidence',
    });
    expect(component.parentForm.controls['designation'].value).toBe(
      'Désignation personnalisée',
    );

    component.changer(component.parentForm, 'designation', '');
    component.changerOption(component.parentForm, 'idpersonne', {
      value: 'PER003',
      label: 'Autre Demandeur',
    });
    expect(component.parentForm.controls['designation'].value).toBe(
      'Certificat de résidence de Enfant Un',
    );

    component.enregistrer();
    const request = http.expectOne('/api/v1/apj/dossiers/actions/save-with-details');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.parent).toEqual({
      idtype: 'RESIDENCE',
      idpersonne: 'PER003',
      designation: 'Certificat de résidence de Enfant Un',
    });
    expect(request.request.body.lignesAjoutees).toEqual([{ idpersonne: 'PER002' }]);
    request.flush({
      parent: { id: 'DOS01' },
      details: [],
    });
    fixture.destroy();
  });

  it('déclare la règle de génération de la désignation Acte', () => {
    const designation = acteMeta.fields.find((champ) => champ.name === 'designation');
    expect(designation?.generation).toBeTruthy();
    const calculer = designation!.generation!.calculer;
    expect(
      calculer({
        valeurs: {},
        libelles: { idtypeacte: 'Acte de naissance', iddemandeur: 'Rakoto Jean' },
        lignes: [],
      }),
    ).toBe('Acte de naissance de Rakoto Jean');
    expect(
      calculer({
        valeurs: {},
        libelles: { idtypeacte: 'Acte de mariage' },
        lignes: [
          { valeurs: {}, libelles: { idpersonne: 'Rabe Aina' } },
          { valeurs: {}, libelles: { idpersonne: 'Rasoa B' } },
        ],
      }),
    ).toBe('Acte de mariage de Rabe Aina et Rasoa B');
    expect(
      calculer({ valeurs: {}, libelles: { idtypeacte: 'Certification' }, lignes: [] }),
    ).toBe('Certification');
  });

  it('préremplit le lookup commune en modification et soumet la nouvelle clé', () => {
    const fixture = TestBed.createComponent(ApjFormulaireComponent);
    fixture.componentRef.setInput('resource', fokontanyMeta);
    fixture.componentRef.setInput('champs', fokontanyMeta.pages.insert!.form.fields);
    fixture.componentRef.setInput('valeurs', {
      id: 'FOK01',
      idcommune: 'COM01',
      communelib: 'Commune initiale',
      nom: 'Quartier',
    });
    fixture.detectChanges(false);

    const lookupDebug = fixture.debugElement.query(By.directive(ApjLookupComponent));
    const lookup = lookupDebug.componentInstance as ApjLookupComponent;
    expect(lookup.texte).toBe('Commune initiale');
    lookup.selectionner({ value: 'COM02', label: 'Nouvelle commune' });
    expect(fixture.componentInstance.form.controls['idcommune'].value).toBe('COM02');
    expect(fixture.componentInstance.libelleInitial('idcommune', 'communelib'))
      .toBe('Nouvelle commune');

    let payload: Record<string, unknown> | undefined;
    fixture.componentInstance.enregistrer.subscribe((value) => (payload = value));
    fixture.componentInstance.soumettre();
    expect(payload).toEqual({ idcommune: 'COM02', nom: 'Quartier' });

    let resultat: { id: string; idcommune: string; nom: string } | undefined;
    TestBed.inject(ApjResourceService)
      .creer<{ id: string; idcommune: string; nom: string }, Record<string, unknown>>(fokontanyMeta as unknown as ResourceMeta<{ id: string; idcommune: string; nom: string }>, payload!)
      .subscribe((value) => (resultat = value));
    const request = http.expectOne('/api/v1/apj/fokontany');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ idcommune: 'COM02', nom: 'Quartier' });
    request.flush({ id: 'FOK01', idcommune: 'COM02', nom: 'Quartier' });
    expect(resultat).toEqual({ id: 'FOK01', idcommune: 'COM02', nom: 'Quartier' });
    fixture.destroy();
  });

  it('parcourt la liste et la fiche Acte via les endpoints génériques', () => {
    const service = TestBed.inject(ApjResourceService);
    let liste: unknown;
    let fiche: unknown;

    service.rechercher(acteMeta, {}, 1, 25).subscribe((value) => (liste = value));
    const requestListe = http.expectOne(
      (request) =>
        request.url === '/api/v1/apj/actes' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '25',
    );
    requestListe.flush({
      rows: [{ id: 'ACT001', idtypeacte: 'NAISSANCE', dateacte: '2010-01-20' }],
      page: 1,
      pageSize: 25,
      total: 1,
    });
    expect(liste).toBeTruthy();

    service.obtenirMaitreDetail(acteMeta, 'ACT001').subscribe((value) => (fiche = value));
    const requestFiche = http.expectOne('/api/v1/apj/actes/ACT001');
    expect(requestFiche.request.method).toBe('GET');
    requestFiche.flush({
      parent: {
        id: 'ACT001',
        idtypeacte: 'NAISSANCE',
        idcommune: 'COM001',
        iddemandeur: 'PER001',
        dateacte: '2010-01-20',
        dateevenement: '2010-01-10',
        idlogement: 'LOG001',
        designation: null,
      },
      details: [{ id: 'APE001', idacte: 'ACT001', idpersonne: 'PER001' }],
    });
    expect(fiche).toMatchObject({
      parent: { id: 'ACT001', idtypeacte: 'NAISSANCE' },
      details: [{ idpersonne: 'PER001' }],
    });

    let reponseMultiple: unknown;
    service
      .sauvegarderMaitreDetail(acteMeta, null, {
        parent: {
          idtypeacte: 'AUTRE',
          idcommune: 'COM001',
          iddemandeur: 'PER001',
          dateacte: '2026-12-25',
        },
        lignesAjoutees: [{ idpersonne: 'PER001' }],
        lignesModifiees: [],
        lignesSupprimees: [],
      })
      .subscribe((value) => (reponseMultiple = value));
    const requestMultiple = http.expectOne(
      '/api/v1/apj/actes/actions/save-with-details',
    );
    expect(requestMultiple.request.method).toBe('POST');
    expect(requestMultiple.request.body).toMatchObject({
      lignesAjoutees: [{ idpersonne: 'PER001' }],
    });
    requestMultiple.flush({
      parent: { id: 'ACT000011', idtypeacte: 'AUTRE' },
      details: [{ id: 'APE000012', idacte: 'ACT000011', idpersonne: 'PER001' }],
    });
    expect(reponseMultiple).toMatchObject({
      parent: { id: 'ACT000011' },
      details: [{ idpersonne: 'PER001' }],
    });
  });

  it('affiche une fiche maître/détail avec ses lignes détail génériques', () => {
    chargerMetadataTest(http);
    const fixture = TestBed.createComponent(ApjPageConsulteComponent);
    fixture.componentRef.setInput('resource', masterDetailResource);
    fixture.componentRef.setInput('id', 'ACT001');
    fixture.detectChanges(false);

    http
      .expectOne('/api/v1/apj/actes/ACT001')
      .flush({
        parent: { id: 'ACT001', reference: 'R-1' },
        details: [{ id: 'AP1', idacte: 'ACT001', personne: 'P1' }],
      });
    fixture.detectChanges(false);

    const component = fixture.componentInstance as ApjPageConsulteComponent<Record<string, unknown>>;
    expect(component.state.value()).toEqual({ id: 'ACT001', reference: 'R-1' });
    expect(component.details()).toEqual([{ id: 'AP1', idacte: 'ACT001', personne: 'P1' }]);
    expect(fixture.nativeElement.textContent).toContain('Personne : P1');
    fixture.destroy();
  });

  it('déclare le pilote Acte comme maître/détail avec ses lookups', () => {
    const acte = acteMeta;
    const personne = actePersonneMeta;

    expect(acte.masterDetail).toEqual({
      detailResource: 'acte-personne',
      parentLinkField: 'idacte',
      minRows: 1,
    });
    expect(acte.pages.insertMultiple?.detailFields).toContainEqual(
      expect.objectContaining({ name: 'id', visible: false, submit: false }),
    );
    expect(acte.pages.insertMultiple?.detailFields).toContainEqual(
      expect.objectContaining({ name: 'idacte', visible: false, submit: false }),
    );
    expect(acte.pages.insertMultiple?.detailFields).toContainEqual(
      expect.objectContaining({ name: 'idpersonne' }),
    );
    expect(
      acte.fields.find((champ) => champ.name === 'idtypeacte')?.lookup?.resource,
    ).toBe('types-actes');
    expect(
      acte.fields.find((champ) => champ.name === 'idtypeacte')?.lookup?.initialLabelField,
    ).toBe('typeactelib');
    expect(
      acte.fields.find((champ) => champ.name === 'iddemandeur')?.lookup?.resource,
    ).toBe('personnes');
    expect(
      acte.fields.find((champ) => champ.name === 'iddemandeur')?.lookup?.initialLabelField,
    ).toBe('demandeurlib');
    expect(acte.pages.insertMultiple?.parentForm.fields).toContainEqual(
      expect.objectContaining({ name: 'idtypeacte' }),
    );
    expect(acte.pages.insertMultiple?.parentForm.fields.map((champ) => champ.name))
      .not.toContain('typeactelib');
    expect(acte.pages.insertMultiple?.parentForm.fields.map((champ) => champ.name))
      .not.toContain('demandeurlib');
    expect(personne.fields.find((champ) => champ.name === 'idpersonne')?.lookup?.resource)
      .toBe('personnes');
    expect(personne.fields.find((champ) => champ.name === 'idpersonne')?.required)
      .toBe(true);
  });

  it('déclare Commune comme ressource simple avec Nom obligatoire', () => {
    const nom = communeMeta.fields.find((champ) => champ.name === 'nom');
    expect(nom?.required).toBe(true);
    expect(nom?.maxLength).toBe(255);
    expect(communeMeta.pages.insert?.form.fields).toContainEqual(
      expect.objectContaining({ name: 'nom' }),
    );
    const champNom = champsDuMeta(
      communeMeta,
      communeMeta.pages.insert!.form.fields,
    ).find((champ) => champ.name === 'nom');
    expect(champNom?.required).toBe(true);
  });

  it('déclare Logement avec un lookup Fokontany et des coordonnées numériques', () => {
    expect(logementMeta.endpoint).toBe('/apj/logements');
    expect(
      logementMeta.fields.find((champ) => champ.name === 'idfokontany')?.lookup?.resource,
    ).toBe('fokontany');
    expect(
      logementMeta.pages.consulte?.lists?.[0].items({
        id: 'LOG001',
        idfokontany: 'FOK001',
        nom: 'Maison',
        longitude: 0,
        latitude: 0,
        occupants: [
          {
            idpersonne: 'PER001',
            nom: 'Rabe',
            prenom: 'Jean',
            personne: 'Rabe Jean',
          },
        ],
      }),
    ).toEqual([{ label: 'Rabe Jean', detail: 'PER001' }]);
    expect(
      logementMeta.fields.find((champ) => champ.name === 'longitude')?.validations,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'min', valeur: -180 }),
        expect.objectContaining({ type: 'max', valeur: 180 }),
      ]),
    );
  });

  it('enregistre les 55 ressources et construit le menu par groupes métier', () => {
    const noms = APJ_RESOURCES.map((ressource) => ressource.name).sort();
    expect(noms).toEqual([
      'acte-personne',
      'actes',
      'bon-commande-client-lignes',
      'bon-commande-fournisseur-lignes',
      'bon-livraison-client-lignes',
      'bon-livraison-fournisseur-lignes',
      'bons-commande-client',
      'bons-commande-fournisseur',
      'bons-livraison-client',
      'bons-livraison-fournisseur',
      'categories',
      'clients',
      'communes',
      'demande-achat-lignes',
      'demandes-achat',
      'equivalences-vente',
      'etat-stock',
      'etat-stock-avec-engagement',
      'etat-stock-engage',
      'etat-stock-par-entree',
      'etat-stock-par-entree-fournisseur',
      'etat-stock-par-entree-standard',
      'facture-fournisseur-lignes',
      'factures-fournisseur',
      'fokontany',
      'fournisseurs',
      'historique-prix',
      'historique-prix-produits',
      'historique-validations-dmd-achat',
      'logements',
      'magasins',
      'mariages',
      'modes-paiement',
      'mvt-stock',
      'mvt-stock-lignes',
      'personnes',
      'produits',
      'residences',
      'sexes',
      'stock-engage',
      'stock-engage-lignes',
      'tarifs-produits',
      'transfert-stock-lignes',
      'transferts-stock',
      'types-achat',
      'types-actes',
      'types-actes-champs',
      'types-actes-necessaires',
      'types-fournisseur',
      'types-magasin',
      'types-mvt-stock',
      'types-stock',
      'unites',
      'vente-lignes',
      'ventes',
    ]);

    const metadata = TestBed.inject(ApjMetaService);
    metadata.charger().subscribe();
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);
    const listables = metadata.ressourcesListables().map((ressource) => ressource.name);
    expect(listables).toHaveLength(11);
    expect(listables).not.toContain('acte-personne');

    expect(MENU_GROUPES.map((groupe) => groupe.label)).toEqual([
      'Ventes',
      'Achats',
      'Stock',
      'Géographie',
      'Actes',
      'Personnes et familles',
      'Référentiels',
      'Tableau de bord',
      'Préférences',
    ]);
    const menu = construireMenuGroupes(metadata);
    expect(menu.map((groupe) => groupe.label)).toEqual([
      'Géographie',
      'Actes',
      'Personnes et familles',
      'Référentiels',
      'Tableau de bord',
      'Préférences',
    ]);
    expect(menu[0].items).toEqual([
      { label: 'Carte géographique', link: '/carte' },
      { label: 'Communes', link: '/apj/communes' },
      { label: 'Fokontany', link: '/apj/fokontany' },
      { label: 'Logements', link: '/apj/logements' },
    ]);
    expect(menu[1].items).toEqual([
      { label: 'Saisie d’acte', link: '/apj/actes/nouvelle' },
      { label: 'Registre des actes', link: '/apj/actes' },
      { label: 'Types d’actes', link: '/apj/types-actes' },
    ]);
    expect(menu[4].items).toEqual([
      { label: 'Tableau de bord', link: '/dashboard' },
    ]);
    expect(menu[5].items).toEqual([
      { label: 'Apparence', link: '/apparence' },
    ]);
  });

  it('utilise id par défaut comme clé de ligne dans les listes, recherches et tableaux', () => {
    const recherche = new ApjPageRechercheComponent<TestRow>(
      TestBed.inject(ApjResourceService),
    );
    const liste = new ApjListePageComponent<TestRow>();
    const tableau = new ApjTableauComponent<TestRow>();
    expect(recherche.cleLigne).toBe('id');
    expect(liste.cleLigne).toBe('id');
    expect(tableau.cleLigne).toBe('id');
    expect(tableau.cle({ id: 'R1', nom: 'Village' } as TestRow)).toBe('R1');
    tableau.cleLigne = null;
    expect(tableau.cleDeTexte({ id: 'R9', nom: 'Village' } as TestRow)).toBe('R9');
  });

  it('déclare les routes dédiées avant les routes génériques APJ', () => {
    const toutes = routesPlates();
    const chemins = toutes.map((route) => route.path);
    expect(chemins).toContain('dashboard');
    expect(chemins).toContain('carte');
    expect(chemins).toContain('apj/actes/nouvelle');
    expect(chemins).toContain('apj/actes/:id/modifier');
    expect(chemins).toContain('apj/types-actes/nouvelle');
    expect(chemins).toContain('apj/types-actes/:id/modifier');
    expect(toutes.indexOf(toutes.find((route) => route.path === 'apj/actes/nouvelle')!)).toBeLessThan(
      toutes.indexOf(toutes.find((route) => route.path === 'apj/:resource/:id')!),
    );
    expect(toutes.indexOf(toutes.find((route) => route.path === 'apj/types-actes/nouvelle')!)).toBeLessThan(
      toutes.indexOf(toutes.find((route) => route.path === 'apj/:resource/nouvelle')!),
    );
    expect(toutes.indexOf(toutes.find((route) => route.path === 'apj/types-actes/:id/modifier')!)).toBeLessThan(
      toutes.indexOf(toutes.find((route) => route.path === 'apj/:resource/:id/modifier')!),
    );
    expect(toutes.indexOf(toutes.find((route) => route.path === 'apj/actes/nouvelle')!)).toBeLessThan(
      toutes.indexOf(toutes.find((route) => route.path === 'apj/:resource')!),
    );
    expect(toutes.indexOf(toutes.find((route) => route.path === 'apj/actes/:id/modifier')!)).toBeLessThan(
      toutes.indexOf(toutes.find((route) => route.path === 'apj/:resource/:id/modifier')!),
    );
    expect(chemins.indexOf('dashboard')).toBeLessThan(chemins.indexOf('**'));
    const accueil = routes.find((route) => route.path === '');
    expect((accueil?.redirectTo as () => string)()).toBe('/dashboard');
  });

  it('complète les fiches avec points, libellés, état Acte et datedeces en lecture seule', () => {
    const commune = ficheAffichage(
      communeMeta,
      {
        id: 'COM1',
        nom: 'Ambatondrazaka',
        points: [{ longitude: 48.5, latitude: -17.8 }],
      },
      communeMeta.pages.consulte!.fields,
    );
    expect(commune).toContainEqual({
      label: 'Points géographiques',
      value: '-17.8, 48.5',
    });
    expect(
      ficheAffichage(
        fokontanyMeta,
        { id: 'FOK1', idcommune: 'COM1', nom: 'Village', points: [] },
        fokontanyMeta.pages.consulte!.fields,
      ),
    ).toContainEqual({ label: 'Points géographiques', value: null });

    const acte = ficheAffichage(
      acteMeta,
      {
        id: 'ACT1',
        idtypeacte: 'NAISSANCE',
        typeactelib: 'Acte de naissance',
        idcommune: 'COM1',
        communelib: 'Ambatondrazaka',
        iddemandeur: 'PER1',
        demandeurlib: 'Rabe Jean',
        dateacte: '2026-01-02',
        dateevenement: '2025-12-31',
        dateexpiration: null,
        idlogement: 'LOG1',
        designation: 'Acte de naissance de Rakoto',
        montant: 5000,
        etat: 11,
        etatlib: 'Vise',
        idacteprecedent: null,
        idactecible: null,
      },
      acteMeta.pages.consulte!.fields,
    );
    expect(acte).toContainEqual({ label: "Type d'acte", value: 'Acte de naissance' });
    expect(acte).toContainEqual({ label: "Date de l'événement", value: '2025-12-31' });
    expect(acte).toContainEqual({ label: 'Montant', value: 5000 });
    expect(acte).toContainEqual({ label: 'État', value: 'Vise' });

    const datedeces = personneMeta.pages.insert?.form.fields.find(
      (champ) => champ.name === 'datedeces',
    );
    expect(datedeces).toMatchObject({
      name: 'datedeces',
      readonly: true,
      submit: false,
    });
    expect(
      ficheAffichage(
        personneMeta,
        {
          id: 'PER1',
          nom: 'Rabe',
          prenom: 'Jean',
          idsexe: 'SEX_M',
          datenaissance: '1990-01-01',
          lieunaissance: null,
          idpere: null,
          idmere: null,
          datedeces: '2026-01-02',
        },
        personneMeta.pages.consulte!.fields,
      ),
    ).toContainEqual({ label: 'Date de décès', value: '2026-01-02' });
  });

  it('applique format et préfère le libellé initial des lookups dans les fiches et détails', () => {
    chargerMetadataTest(http);
    const formattedMaster = formattedMasterDetailResource as unknown as ResourceMeta<
      Record<string, unknown>
    >;
    const formattedWithDetail = {
      ...formattedMaster,
      fields: formattedDetailResource.fields,
    } as unknown as ResourceMeta<Record<string, unknown>>;
    expect(
      ficheAffichage(
        formattedMaster,
        { id: 'F1' },
        [{ name: 'id' }],
      ),
    ).toEqual([{ label: 'Identifiant', value: 'F1' }]);

    expect(
      ficheAffichage(
        formattedWithDetail,
        {
          id: 'L1',
          idcommune: 'COM1',
          communelib: 'Ambatondrazaka',
          duree: 12,
        },
        [
          { name: 'idcommune' },
          { name: 'duree' },
        ],
      ),
    ).toEqual([
      { label: 'Commune', value: 'Ambatondrazaka' },
      { label: 'Durée', value: '12 mois' },
    ]);
    expect(
      ficheAffichage(
        formattedWithDetail,
        { id: 'L1', idcommune: 'COM2', duree: null },
        [{ name: 'idcommune' }, { name: 'duree' }],
      ),
    ).toEqual([
      { label: 'Commune', value: 'COM2' },
      { label: 'Durée', value: null },
    ]);

    const fixture = TestBed.createComponent(ApjPageConsulteComponent);
    fixture.componentRef.setInput('resource', formattedMasterDetailResource);
    fixture.componentRef.setInput('id', 'F1');
    fixture.detectChanges(false);
    http
      .expectOne('/api/v1/fiches-formatees/F1')
      .flush({
        parent: { id: 'F1' },
        details: [
          {
            id: 'L1',
            idfiche: 'F1',
            idcommune: 'COM1',
            communelib: 'Ambatondrazaka',
            duree: 12,
          },
        ],
      });

    fixture.detectChanges(false);
    const component = fixture.componentInstance as ApjPageConsulteComponent<Record<string, unknown>>;
    expect(component.champsDetail(component.details()[0])).toEqual([
      { label: 'Commune', value: 'Ambatondrazaka' },
      { label: 'Durée', value: '12 mois' },
    ]);
    fixture.destroy();
  });

  it('copie les valeurs renvoyées par un lookup dans les champs de sa ligne', () => {
    chargerMetadataTest(http);
    const fixture = TestBed.createComponent(ApjPageInsertMultipleComponent);
    fixture.componentRef.setInput('resource', formattedMasterDetailResource);
    fixture.detectChanges(false);

    fixture.componentInstance.ajouterLigne();
    const ligne = fixture.componentInstance.details.at(0);
    fixture.componentInstance.changerOption(ligne, 'idcommune', {
      value: 'COM001',
      label: 'Commune centre',
      values: { dureeRestante: 12 },
    });

    expect(ligne.controls['idcommune'].value).toBe('COM001');
    expect(ligne.controls['duree'].value).toBe(12);
    fixture.destroy();
  });

  it('utilise editForm en modification pour le code TypeActe non modifiable', () => {
    const fixture = TestBed.createComponent(ApjPageInsertComponent);
    fixture.componentRef.setInput('resource', typeActeMeta);
    fixture.componentRef.setInput('id', 'NAISSANCE');
    fixture.detectChanges(false);

    http
      .expectOne('/api/v1/apj/types-actes/NAISSANCE')
      .flush({
        id: 'NAISSANCE',
        nom: 'Acte de naissance',
        operation: 'NAISSANCE',
        prix: 5000,
        dureevaliditemois: null,
        personnesmin: 1,
        personnesmax: 1,
        ageminimum: null,
        ciblepossible: 0,
      });
    fixture.detectChanges(false);

    const formulaire = fixture.debugElement
      .query(By.directive(ApjFormulaireComponent))
      .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
    expect(formulaire.champs).toContainEqual(
      expect.objectContaining({ name: 'id', readonly: true, submit: false }),
    );
    expect(formulaire.form.controls['id'].disabled).toBe(true);
    expect(formulaire.form.controls['id'].value).toBe('NAISSANCE');

    formulaire.changer('nom', 'Naissance modifiée');
    formulaire.soumettre();
    const requete = http.expectOne(
      (request) =>
        request.method === 'PUT' &&
        request.url === '/api/v1/apj/types-actes/NAISSANCE',
    );
    expect(requete.request.body).not.toHaveProperty('id');
    expect(requete.request.body).toMatchObject({
      nom: 'Naissance modifiée',
      operation: 'NAISSANCE',
    });
    requete.flush({
      id: 'NAISSANCE',
      nom: 'Naissance modifiée',
      operation: 'NAISSANCE',
      prix: 5000,
      dureevaliditemois: null,
      personnesmin: 1,
      personnesmax: 1,
      ageminimum: null,
      ciblepossible: 0,
    });
    fixture.destroy();
  });

  it('refuse une ressource inconnue, une capacité désactivée et un identifiant invalide', () => {
    chargerMetadataTest(http, METADATA_BACKEND_FIXTURE);
    const router = TestBed.inject(Router);
    const verifier = (
      resourceName: string,
      capability: string,
      id?: string,
      requiresId = false,
    ) =>
      TestBed.runInInjectionContext(() =>
        apjResourceGuard(
          {
            data: { apjCapability: capability, apjRequiresId: requiresId },
            paramMap: convertToParamMap({ resource: resourceName, ...(id ? { id } : {}) }),
          } as unknown as ActivatedRouteSnapshot,
          { url: '/' } as RouterStateSnapshot,
        ),
      );

    const inconnue = verifier('absente', 'read');
    expect(inconnue).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(inconnue as UrlTree)).toContain('cause=ressource-inconnue');

    const interdite = verifier('acte-personne', 'delete');
    expect(interdite).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(interdite as UrlTree)).toContain('cause=action-interdite');

    const idAbsent = verifier('communes', 'read', undefined, true);
    expect(idAbsent).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(idAbsent as UrlTree)).toContain('cause=id-invalide');

    const idInvalide = verifier('communes', 'read', '!invalide', true);
    expect(idInvalide).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(idInvalide as UrlTree)).toContain('cause=id-invalide');

    expect(verifier('communes', 'read', 'ABC-123', true)).toBe(true);
    expect(verifier('communes', 'read', 'TEST_UI_AGG', true)).toBe(true);
  });

  it('masque les actions de suppression quand la capacité delete est désactivée', () => {
    const suppression: ActionMeta<TestRow> = {
      id: 'supprimer',
      label: 'Supprimer',
      endpoint: '/tests/{id}',
      method: 'DELETE',
    };

    expect(actionsSelonCapacites(guardedResource, [suppression])).toEqual([]);
    expect(
      actionsSelonCapacites(
        { ...guardedResource, capabilities: { ...guardedResource.capabilities, delete: true } },
        [suppression],
      ),
    ).toEqual([suppression]);
  });

  it('gère les lignes maître/détail et envoie un payload métier classé', () => {
    chargerMetadataTest(http);
    const fixture = TestBed.createComponent(ApjPageInsertMultipleComponent);
    fixture.componentRef.setInput('resource', masterDetailResource);
    fixture.componentRef.setInput('id', 'ACT001');
    fixture.detectChanges(false);

    http
      .expectOne('/api/v1/apj/actes/ACT001')
      .flush({
        parent: { reference: 'R-1' },
        details: [
          { id: 'AP1', idacte: 'ACT001', personne: 'P1' },
          { id: 'AP2', idacte: 'ACT001', personne: 'P2' },
        ],
      });
    fixture.detectChanges(false);

    const component = fixture.componentInstance;
    expect(component.details.length).toBe(2);
    const clePremiereLigne = component.cleLigne(component.details.at(0));
    component.changer(component.details.at(0), 'personne', '');
    component.enregistrer();
    http.expectNone('/api/v1/apj/actes/ACT001/actions/save-with-details');
    component.changer(component.parentForm, 'reference', 'R-2');
    component.changer(component.details.at(0), 'personne', 'P1 modifiée');
    component.supprimerLigne(1);
    expect(component.cleLigne(component.details.at(0))).toBe(clePremiereLigne);
    expect(component.peutSupprimer).toBe(true);
    expect(component.messageLignesManquantes).toBe('');
    component.ajouterLigne();
    component.changer(component.details.at(1), 'personne', 'P3');
    component.ajouterLigne();
    component.changer(component.details.at(2), 'personne', 'P4');
    expect(component.peutAjouter).toBe(false);
    expect(() => component.ajouterLigne()).toThrow('Le nombre maximum de lignes est atteint.');

    let parentSauvegarde: Record<string, unknown> | undefined;
    component.sauvegarde.subscribe((parent) => (parentSauvegarde = parent));
    component.enregistrer();
    const request = http.expectOne('/api/v1/apj/actes/ACT001/actions/save-with-details');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      parent: { reference: 'R-2' },
      lignesAjoutees: [{ personne: 'P3' }, { personne: 'P4' }],
      lignesModifiees: [{ id: 'AP1', personne: 'P1 modifiée' }],
      lignesSupprimees: ['AP2'],
    });
    request.flush({
      parent: { id: 'ACT001', reference: 'R-2' },
      details: [
        { id: 'AP1', idacte: 'ACT001', personne: 'P1 modifiée' },
        { id: 'AP3', idacte: 'ACT001', personne: 'P3' },
      ],
    });
    expect(parentSauvegarde).toEqual({ id: 'ACT001', reference: 'R-2' });
    fixture.destroy();
  });

  it('répartit les erreurs serveur maître/détail sur parent, lignes et erreurs globales', () => {
    chargerMetadataTest(http);
    const fixture = TestBed.createComponent(ApjPageInsertMultipleComponent);
    fixture.componentRef.setInput('resource', masterDetailResource);
    fixture.componentRef.setInput('id', 'ACT001');
    fixture.detectChanges(false);
    http
      .expectOne('/api/v1/apj/actes/ACT001')
      .flush({
        parent: { reference: 'R-1' },
        details: [
          { id: 'AP1', idacte: 'ACT001', personne: 'P1' },
          { id: 'AP2', idacte: 'ACT001', personne: 'P2' },
        ],
      });
    fixture.detectChanges(false);
    const component = fixture.componentInstance;
    component.changer(component.parentForm, 'reference', 'R-2');
    component.changer(component.details.at(0), 'personne', 'P1 modifiée');
    component.supprimerLigne(1);
    component.ajouterLigne();
    component.changer(component.details.at(1), 'personne', 'P3');
    component.enregistrer();

    const requete = http.expectOne('/api/v1/apj/actes/ACT001/actions/save-with-details');
    expect(requete.request.body).toEqual({
      parent: { reference: 'R-2' },
      lignesAjoutees: [{ personne: 'P3' }],
      lignesModifiees: [{ id: 'AP1', personne: 'P1 modifiée' }],
      lignesSupprimees: ['AP2'],
    });
    requete.flush(
      {
        status: 400,
        title: 'Requête invalide',
        detail: 'Corrigez les erreurs.',
        errors: {
          reference: ['Référence refusée.'],
          'lignesAjoutees[0].personne': ['Personne ajoutée invalide.'],
          'lignesModifiees[0].personne': ['Personne modifiée invalide.'],
          'lignesAjoutees[0]': ['Ligne ajoutée invalide.'],
          'lignesSupprimees[0]': ['Suppression refusée.'],
        },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges(false);

    const parentReference = component.parentForm.controls['reference'];
    parentReference.markAsPristine();
    parentReference.markAsUntouched();
    expect(parentReference.hasError('server')).toBe(true);
    expect(component.erreurs(component.parentForm, 'reference')).toContain('Référence refusée.');
    expect(component.details.at(0).controls['personne'].hasError('server')).toBe(true);
    expect(component.erreurs(component.details.at(0), 'personne')).toContain(
      'Personne modifiée invalide.',
    );
    expect(component.erreurs(component.details.at(1), 'personne')).toContain(
      'Personne ajoutée invalide.',
    );
    expect(component.erreursLigne(component.details.at(1))).toContain('Ligne ajoutée invalide.');
    expect(component.erreursGlobales()).toContain('Suppression refusée.');
    expect(fixture.nativeElement.textContent).toContain('Ligne ajoutée invalide.');
    expect(fixture.nativeElement.textContent).toContain('Suppression refusée.');

    component.enregistrer();
    expect(parentReference.hasError('server')).toBe(false);
    expect(component.details.at(0).controls['personne'].hasError('server')).toBe(false);
    expect(component.erreursLigne(component.details.at(1))).toEqual([]);
    expect(component.erreursGlobales()).toEqual([]);
    const reprise = http.expectOne('/api/v1/apj/actes/ACT001/actions/save-with-details');
    expect(reprise.request.body).toEqual({
      parent: { reference: 'R-2' },
      lignesAjoutees: [{ personne: 'P3' }],
      lignesModifiees: [{ id: 'AP1', personne: 'P1 modifiée' }],
      lignesSupprimees: ['AP2'],
    });
    reprise.flush({ parent: { id: 'ACT001' }, details: [] });
    fixture.destroy();
  });

  it('ajuste les lignes conservées quand le type modifie les bornes min/max', () => {
    chargerMetadataTest(http);
    const fixture = TestBed.createComponent(ApjPageInsertMultipleComponent);
    fixture.componentRef.setInput('resource', masterDetailResource);
    fixture.detectChanges(false);
    const component = fixture.componentInstance;
    component.changer(component.details.at(0), 'personne', 'P1');
    component.ajouterLigne();
    component.changer(component.details.at(1), 'personne', 'P2');
    expect(component.details.length).toBe(2);

    const naissanceMeta: ResourceMeta<never> = {
      ...masterDetailResource,
      masterDetail: { ...masterDetailResource.masterDetail!, minRows: 1, maxRows: 1 },
    };
    fixture.componentRef.setInput('resource', naissanceMeta);
    fixture.detectChanges(false);
    expect(component.details.length).toBe(1);
    expect(component.details.at(0).getRawValue()).toMatchObject({ personne: 'P1' });
    expect(component.peutAjouter).toBe(false);

    const mariageMeta: ResourceMeta<never> = {
      ...masterDetailResource,
      masterDetail: { ...masterDetailResource.masterDetail!, minRows: 2, maxRows: 2 },
    };
    fixture.componentRef.setInput('resource', mariageMeta);
    fixture.detectChanges(false);
    expect(component.details.length).toBe(2);
    expect(component.peutAjouter).toBe(false);
    fixture.destroy();
  });

  it('permet de supprimer la dernière ligne vide et signale le minimum avant enregistrement', () => {
    chargerMetadataTest(http);
    const fixture = TestBed.createComponent(ApjPageInsertMultipleComponent);
    fixture.componentRef.setInput('resource', masterDetailResource);
    fixture.detectChanges(false);
    const component = fixture.componentInstance;

    expect(component.details.length).toBe(1);
    expect(component.peutSupprimer).toBe(true);
    component.supprimerLigne(0);
    expect(component.details.length).toBe(0);
    expect(component.peutSupprimer).toBe(false);
    expect(component.messageLignesManquantes).toContain('au moins une ligne');
    expect(() => component.supprimerLigne(0)).toThrow('Indice de ligne maître/détail invalide.');

    component.changer(component.parentForm, 'reference', 'R-3');
    component.enregistrer();
    http.expectNone('/api/v1/apj/actes/actions/save-with-details');

    component.ajouterLigne();
    expect(component.messageLignesManquantes).toBe('');
    component.changer(component.details.at(0), 'personne', 'P1');
    component.enregistrer();
    const request = http.expectOne('/api/v1/apj/actes/actions/save-with-details');
    expect(request.request.body).toEqual({
      parent: { reference: 'R-3' },
      lignesAjoutees: [{ personne: 'P1' }],
      lignesModifiees: [],
      lignesSupprimees: [],
    });
    request.flush({ parent: { id: 'ACT003' }, details: [] });
    fixture.destroy();
  });

  it('évalue les conditions et la visibilité d’un champ', () => {
    expect(champVisible(undefined, {})).toBe(true);
    expect(champVisible({ name: 'nom' }, {})).toBe(true);
    expect(champVisible({ name: 'nom', visible: false }, { nom: 'X' })).toBe(false);

    const conditionnel: ChampVue = {
      name: 'dateEvenement',
      visibleSi: { champ: 'type', operateur: 'egal', valeur: 'NAISSANCE' },
    };
    expect(champVisible(conditionnel, { type: 'NAISSANCE' })).toBe(true);
    expect(champVisible(conditionnel, { type: 'AUTRE' })).toBe(false);
    expect(champVisible(conditionnel, {})).toBe(false);

    expect(
      conditionChampVraie(
        { champ: 'type', operateur: 'different', valeur: 'AUTRE' },
        { type: 'NAISSANCE' },
      ),
    ).toBe(true);
    expect(
      conditionChampVraie(
        { champ: 'nom', operateur: 'contient', valeur: 'ako' },
        { nom: 'Rakoto' },
      ),
    ).toBe(true);
    expect(
      conditionChampVraie(
        { champ: 'montant', operateur: 'superieurOuEgal', valeur: 10 },
        { montant: 10 },
      ),
    ).toBe(true);
    expect(
      conditionChampVraie(
        { champ: 'montant', operateur: 'inferieur', valeur: 10 },
        { montant: 10 },
      ),
    ).toBe(false);
    expect(
      conditionChampVraie(
        { champ: 'montant', operateur: 'superieur', valeur: 10 },
        { montant: '20' },
      ),
    ).toBe(false);
  });

  it('applique les règles de validation simples et formate leurs erreurs', () => {
    const meta: ChampMeta = {
      name: 'population',
      label: 'Population',
      type: 'number',
      validations: [
        { type: 'min', valeur: 1, message: 'Population trop petite.' },
        { type: 'max', valeur: 1000, message: 'Population trop grande.' },
      ],
    };
    const control = creerControleChamp(meta, { name: 'population', required: true }, {});
    expect(control.hasError('required')).toBe(true);
    expect(erreursChamp(meta, control)).toEqual(['Population est obligatoire.']);

    control.setValue(0);
    expect(control.hasError('min')).toBe(true);
    expect(erreursChamp(meta, control)).toContain('Population trop petite.');

    control.setValue(1001);
    expect(control.hasError('max')).toBe(true);
    expect(erreursChamp(meta, control)).toContain('Population trop grande.');

    control.setValue(42);
    expect(control.valid).toBe(true);

    const texteMeta: ChampMeta = {
      name: 'code',
      label: 'Code',
      type: 'text',
      validations: [
        { type: 'minLength', valeur: 3, message: 'Code trop court.' },
        { type: 'pattern', valeur: '^[A-Z]+$', message: 'Code invalide.' },
      ],
    };
    const texte = creerControleChamp(texteMeta, { name: 'code' }, {});
    texte.setValue('ab');
    expect(erreursChamp(texteMeta, texte)).toEqual(['Code trop court.', 'Code invalide.']);
  });

  it('masque les champs conditionnels et désactive leur validation quand ils sont cachés', () => {
    const fixture = TestBed.createComponent(ApjFormulaireComponent);
    fixture.componentRef.setInput('resource', conditionalFormulaireResource);
    fixture.componentRef.setInput('champs', champsConditionnels);
    fixture.componentRef.setInput('valeurs', { type: 'AUTRE' });
    fixture.detectChanges(false);
    const component = fixture.componentInstance;

    expect(component.form.controls['dateEvenement'].valid).toBe(true);
    expect(fixture.debugElement.query(By.directive(ApjLookupComponent))).toBeNull();

    const payloads: Record<string, unknown>[] = [];
    component.enregistrer.subscribe((value) => payloads.push(value));
    component.soumettre();
    expect(payloads).toEqual([
      { type: 'AUTRE', commentaire: '', actif: false, piece: null },
    ]);

    component.changer('type', 'NAISSANCE');
    fixture.detectChanges(false);
    expect(component.form.controls['dateEvenement'].hasError('required')).toBe(true);
    expect(fixture.debugElement.query(By.directive(ApjLookupComponent))).not.toBeNull();
    component.soumettre();
    expect(payloads).toHaveLength(1);

    component.changer('type', 'AUTRE');
    component.changer('commentaire', 'RAS');
    component.changer('actif', true);
    fixture.detectChanges(false);
    expect(component.form.controls['dateEvenement'].valid).toBe(true);
    expect(fixture.debugElement.query(By.directive(ApjLookupComponent))).toBeNull();
    component.soumettre();
    expect(payloads).toHaveLength(2);
    expect(payloads[1]).toEqual({
      type: 'AUTRE',
      commentaire: 'RAS',
      actif: true,
      piece: null,
    });
  });

  it('rend les champs textarea, checkbox et file avec leurs valeurs typées', () => {
    const fixture = TestBed.createComponent(ApjChampComponent);
    let emise: unknown;
    fixture.componentInstance.valeurChange.subscribe((value) => (emise = value));

    fixture.componentRef.setInput('champ', {
      name: 'actif',
      label: 'Actif',
      type: 'checkbox',
    });
    fixture.componentRef.setInput('vue', { name: 'actif' });
    fixture.componentRef.setInput('valeur', false);
    fixture.detectChanges();
    const checkbox = fixture.nativeElement.querySelector(
      'input[type="checkbox"]',
    ) as HTMLInputElement;
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    expect(emise).toBe(true);

    fixture.componentRef.setInput('champ', {
      name: 'commentaire',
      label: 'Commentaire',
      type: 'textarea',
    });
    fixture.componentRef.setInput('vue', { name: 'commentaire' });
    fixture.componentRef.setInput('valeur', '');
    fixture.detectChanges();
    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea).not.toBeNull();
    textarea.value = 'Texte libre';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    expect(emise).toBe('Texte libre');

    fixture.componentRef.setInput('champ', {
      name: 'piece',
      label: 'Pièce',
      type: 'file',
    });
    fixture.componentRef.setInput('vue', { name: 'piece' });
    fixture.componentRef.setInput('valeur', null);
    fixture.detectChanges();
    const fichier = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fichier).not.toBeNull();
    emise = 'inchangée';
    fichier.dispatchEvent(new Event('change', { bubbles: true }));
    expect(emise).toBeNull();
    fixture.destroy();
  });

  it('présélectionne la valeur d’un champ select avec ses options statiques', () => {
    const fixture = TestBed.createComponent(ApjChampComponent);
    fixture.componentRef.setInput('champ', {
      name: 'operation',
      label: 'Opération',
      type: 'select',
      options: [
        { value: 'NAISSANCE', label: 'Naissance' },
        { value: 'AUTRE', label: 'Autre' },
      ],
    });
    fixture.componentRef.setInput('vue', { name: 'operation' });
    fixture.componentRef.setInput('valeur', 'AUTRE');
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    expect(select.value).toBe('AUTRE');
    expect(select.options[select.selectedIndex].textContent?.trim()).toBe('Autre');
    fixture.destroy();
  });

  it('retourne une erreur ApiProblem quand une action échoue côté serveur', () => {
    const service = TestBed.inject(ApjActionService);
    let erreur: ApiProblem | undefined;
    service
      .executer(
        { id: 'valider', label: 'Valider', endpoint: '/apj/actes/{id}/actions/valider' },
        'ACT/1',
      )
      .subscribe({
        next: () => {
          throw new Error('L’action aurait dû échouer.');
        },
        error: (error: ApiProblem) => (erreur = error),
      });

    const request = http.expectOne('/api/v1/apj/actes/ACT%2F1/actions/valider');
    expect(request.request.method).toBe('POST');
    request.flush(
      { status: 409, title: 'Conflit', detail: 'Acte déjà validé.' },
      { status: 409, statusText: 'Conflict' },
    );
    expect(erreur).toMatchObject({ status: 409, detail: 'Acte déjà validé.' });
  });

  it('affiche l’erreur serveur d’une action dans la barre d’actions', () => {
    const fixture = TestBed.createComponent(ApjActionBarComponent);
    const action: ActionMeta<TestRow> = {
      id: 'supprimer',
      label: 'Supprimer',
      endpoint: '/tests/{id}',
      method: 'DELETE',
    };
    fixture.componentRef.setInput('actions', [action]);
    fixture.componentRef.setInput('ligne', {
      id: 'T1',
      nom: 'Village',
      population: null,
      dateCreation: null,
      active: true,
    });
    fixture.componentRef.setInput('id', 'T1');
    fixture.detectChanges();

    fixture.componentInstance.executer(action);
    http
      .expectOne('/api/v1/tests/T1')
      .flush(
        { status: 403, title: 'Interdit', detail: 'Suppression refusée.' },
        { status: 403, statusText: 'Forbidden' },
      );
    expect(fixture.componentInstance.erreur).toMatchObject({ status: 403 });
    expect(fixture.componentInstance.messageErreur).toContain('Suppression refusée.');
    expect(fixture.componentInstance.chargement).toBeNull();
    fixture.destroy();
  });

  it('filtre les colonnes et la fiche selon leurs conditions simples', () => {
    const colonnes: readonly Colonne<TestRow>[] = [
      { key: 'id', label: 'ID', sortable: true },
      {
        key: 'nom',
        visibleSi: { champ: 'active', operateur: 'egal', valeur: true },
      },
      {
        key: 'population',
        visibleSi: { champ: 'active', operateur: 'egal', valeur: false },
      },
    ];
    expect(
      colonnesAffichage(resource, colonnes, { active: true }).map((colonne) => colonne.key),
    ).toEqual(['id', 'nom']);
    expect(
      colonnesAffichage(resource, colonnes, { active: false }).map((colonne) => colonne.key),
    ).toEqual(['id', 'population']);
    expect(colonnesAffichage(resource, colonnes).map((colonne) => colonne.key)).toEqual(['id']);

    const ligne: TestRow = {
      id: 'T1',
      nom: 'Village',
      population: 1200,
      dateCreation: '2024-01-02',
      active: false,
    };
    const fiche = ficheAffichage(resource, ligne, [
      { name: 'nom' },
      {
        name: 'population',
        visibleSi: { champ: 'active', operateur: 'egal', valeur: true },
      },
      {
        name: 'dateCreation',
        visibleSi: { champ: 'active', operateur: 'egal', valeur: false },
      },
    ]);
    expect(fiche).toEqual([
      { label: 'Nom', value: 'Village' },
      { label: 'Date', value: '2024-01-02' },
    ]);
  });

  it('construit un payload maître/détail réutilisable avec empreintes stables', () => {
    expect(empreinteValeurs({ b: 2, a: 1 })).toBe(empreinteValeurs({ a: 1, b: 2 }));
    const lignesInitiales = [
      { id: 'L1', iddemande: 'D1', personne: 'P1' },
      { id: 'L2', iddemande: 'D1', personne: 'P2' },
    ];
    const snapshots = creerSnapshotsLignes(lignesInitiales);
    expect(snapshots).toEqual([
      {
        id: 'L1',
        empreinte: empreinteValeurs({ id: 'L1', iddemande: 'D1', personne: 'P1' }),
      },
      {
        id: 'L2',
        empreinte: empreinteValeurs({ id: 'L2', iddemande: 'D1', personne: 'P2' }),
      },
    ]);

    const payload = construirePayloadMaitreDetail({
      parent: { id: 'D1', type: 'NAISSANCE', libelle: 'masqué' },
      champsParent: [
        { name: 'id', submit: false },
        { name: 'type' },
        { name: 'libelle', submit: false },
      ],
      lignes: [
        { id: 'L1', iddemande: 'D1', personne: 'P1 modifiée' },
        { id: 'L2', iddemande: 'D1', personne: 'P2' },
        { iddemande: 'D1', personne: 'P3' },
      ],
      champsDetail: [
        { name: 'id', submit: false },
        { name: 'iddemande', submit: false },
        { name: 'personne' },
      ],
      parentLinkField: 'iddemande',
      snapshots,
      lignesSupprimees: ['L9'],
    });
    expect(payload).toEqual({
      parent: { type: 'NAISSANCE' },
      lignesAjoutees: [{ personne: 'P3' }],
      lignesModifiees: [{ id: 'L1', personne: 'P1 modifiée' }],
      lignesSupprimees: ['L9'],
    });

    expect(ligneEstAjoutee({ personne: 'P3' })).toBe(true);
    expect(ligneEstAjoutee({ id: 'L1', personne: 'P1' })).toBe(false);
    expect(ligneEstModifiee({ id: 'L1', iddemande: 'D1', personne: 'P1 modifiée' }, snapshots))
      .toBe(true);
    expect(ligneEstModifiee({ id: 'L2', iddemande: 'D1', personne: 'P2' }, snapshots)).toBe(false);
    expect(
      repartirErreursMaitreDetail(
        {
          type: ['Type refusé.'],
          'lignesAjoutees[0].personne': ['Ajout refusé.'],
          'lignesModifiees[1]': ['Modification refusée.'],
          'lignesSupprimees[0]': ['Suppression refusée.'],
        },
        ['id', 'type', 'libelle'],
      ),
    ).toEqual([
      { type: 'parent', champ: 'type', messages: ['Type refusé.'] },
      { type: 'ajout', indice: 0, champ: 'personne', messages: ['Ajout refusé.'] },
      { type: 'modification', indice: 1, messages: ['Modification refusée.'] },
      { type: 'global', cle: 'lignesSupprimees[0]', messages: ['Suppression refusée.'] },
    ]);

    expect(verifierReponseMaitreDetail({ parent: {}, details: [] })).toEqual({
      parent: {},
      details: [],
    });
    expect(() => verifierReponseMaitreDetail({ parent: {}, details: null })).toThrow(
      'Réponse maître/détail invalide.',
    );
  });

  it('désactive la validation des champs conditionnels dans le formulaire maître/détail', () => {
    chargerMetadataTest(http);
    const fixture = TestBed.createComponent(ApjPageInsertMultipleComponent);
    fixture.componentRef.setInput('resource', conditionalMasterDetailResource);
    fixture.detectChanges(false);
    const component = fixture.componentInstance;

    expect(component.parentForm.controls['dateEvenement'].valid).toBe(true);
    expect(component.details.at(0).controls['dateDetail'].valid).toBe(true);

    component.changer(component.parentForm, 'type', 'NAISSANCE');
    expect(component.parentForm.controls['dateEvenement'].hasError('required')).toBe(true);

    component.changer(component.parentForm, 'type', 'AUTRE');
    expect(component.parentForm.controls['dateEvenement'].valid).toBe(true);

    component.changer(component.details.at(0), 'personne', 'P1');
    expect(component.details.at(0).controls['dateDetail'].hasError('required')).toBe(true);
    component.enregistrer();
    http.expectNone('/api/v1/apj/demandes/actions/save-with-details');

    component.changer(component.details.at(0), 'personne', 'P2');
    expect(component.details.at(0).controls['dateDetail'].valid).toBe(true);
    component.enregistrer();
    const request = http.expectOne('/api/v1/apj/demandes/actions/save-with-details');
    expect(request.request.body).toEqual({
      parent: { type: 'AUTRE' },
      lignesAjoutees: [{ personne: 'P2' }],
      lignesModifiees: [],
      lignesSupprimees: [],
    });
    request.flush({ parent: { id: 'D1' }, details: [] });
    fixture.destroy();
  });

  it('autorise les routes dédiées avec data.apjResource et vérifie l’identifiant', () => {
    const router = TestBed.inject(Router);
    const metadata = TestBed.inject(ApjMetaService);
    metadata.charger().subscribe();
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);
    const verifier = (
      data: Record<string, unknown>,
      params: Record<string, string> = {},
    ) =>
      TestBed.runInInjectionContext(() =>
        apjResourceGuard(
          {
            data,
            paramMap: convertToParamMap(params),
          } as unknown as ActivatedRouteSnapshot,
          { url: '/' } as RouterStateSnapshot,
        ),
      );

    expect(
      verifier({ apjResource: 'communes', apjCapability: 'create' }),
    ).toBe(true);
    expect(
      verifier(
        { apjResource: 'communes', apjCapability: 'update', apjRequiresId: true },
        { id: 'ABC-1' },
      ),
    ).toBe(true);

    const idAbsent = verifier(
      { apjResource: 'communes', apjCapability: 'update', apjRequiresId: true },
    );
    expect(idAbsent).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(idAbsent as UrlTree)).toContain('cause=id-invalide');

    const inconnue = verifier({ apjResource: 'absente', apjCapability: 'create' });
    expect(inconnue).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(inconnue as UrlTree)).toContain('cause=ressource-inconnue');

    const interdite = verifier({ apjResource: 'acte-personne', apjCapability: 'delete' });
    expect(interdite).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(interdite as UrlTree)).toContain('cause=action-interdite');
  });

});

describe('APJ core et APJ_ENDPOINT_ADAPTER', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    const adapter: ApjEndpointAdapter = {
      collectionUrl: (resource) =>
        `/custom/${resource.endpoint.replace(/^\/+/, '')}`,
      itemUrl: (resource, id) =>
        `/custom/${resource.endpoint.replace(/^\/+/, '')}/${encodeURIComponent(id)}`,
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: APJ_ENDPOINT_ADAPTER, useValue: adapter },
        { provide: APJ_RESOURCE_REGISTRY, useValue: [masterDetailResource] },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('construit les URLs maître/détail via l’adaptateur configuré', () => {
    const service = TestBed.inject(ApjResourceService);
    const payload = {
      parent: { reference: 'R-1' },
      lignesAjoutees: [],
      lignesModifiees: [],
      lignesSupprimees: [],
    };

    let fiche: unknown;
    service.obtenirMaitreDetail(masterDetailResource, 'ACT/1').subscribe((value) => (fiche = value));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/custom/apj/actes/ACT%2F1')
      .flush({ parent: { id: 'ACT/1' }, details: [] });
    expect(fiche).toEqual({ parent: { id: 'ACT/1' }, details: [] });

    let creation: unknown;
    service
      .sauvegarderMaitreDetail(masterDetailResource, null, payload)
      .subscribe((value) => (creation = value));
    http
      .expectOne(
        (request) =>
          request.method === 'POST' &&
          request.url === '/custom/apj/actes/actions/save-with-details',
      )
      .flush({ parent: { id: 'ACT/2' }, details: [] });
    expect(creation).toEqual({ parent: { id: 'ACT/2' }, details: [] });

    let modification: unknown;
    service
      .sauvegarderMaitreDetail(masterDetailResource, 'ACT/2', payload)
      .subscribe((value) => (modification = value));
    http
      .expectOne(
        (request) =>
          request.method === 'POST' &&
          request.url === '/custom/apj/actes/ACT%2F2/actions/save-with-details',
      )
      .flush({ parent: { id: 'ACT/2' }, details: [] });
    expect(modification).toEqual({ parent: { id: 'ACT/2' }, details: [] });
  });
});

describe('APJ route dédiée', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'apj/actes/nouvelle',
            component: ApjResourcePageComponent,
            data: { apjView: 'create', apjResource: 'actes' },
          },
        ]),
        { provide: APJ_RESOURCE_REGISTRY, useValue: APJ_RESOURCES },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const metadata = TestBed.inject(ApjMetaService);
    metadata.charger().subscribe();
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  it('résout la ressource depuis data.apjResource', async () => {
    await harness.navigateByUrl('/apj/actes/nouvelle');
    harness.detectChanges();
    const texte = harness.routeDebugElement!.nativeElement.textContent;
    expect(texte).toContain('Nouvel acte');
    expect(texte).toContain('Personnes concernées');
  });
});

describe('APJ parcours de modification', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'apj/:resource/:id/modifier',
            component: ApjResourcePageComponent,
            data: { apjView: 'edit' },
          },
          {
            path: 'apj/:resource/:id',
            component: ApjResourcePageComponent,
            data: { apjView: 'detail' },
          },
          {
            path: 'apj/:resource',
            component: ApjResourcePageComponent,
            data: { apjView: 'list' },
          },
        ]),
        { provide: APJ_RESOURCE_REGISTRY, useValue: APJ_RESOURCES },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const metadata = TestBed.inject(ApjMetaService);
    metadata.charger().subscribe();
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  it('charge la modification, enregistre puis revient à la fiche mise à jour', async () => {
    await harness.navigateByUrl('/apj/communes/COM01/modifier');
    const communes = http.expectOne(
      (request) =>
        request.method === 'GET' &&
        request.url === '/api/v1/apj/communes' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '200',
    );
    communes.flush({ rows: [], page: 1, pageSize: 200, total: 0 });
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/communes/COM01')
      .flush({ id: 'COM01', nom: 'Ancienne', points: [] });
    harness.detectChanges();

    const formulaire = harness.routeDebugElement!
      .query(By.directive(ApjFormulaireComponent))
      .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
    expect(formulaire.form.controls['nom'].value).toBe('Ancienne');

    formulaire.changer('nom', 'Nouvelle');
    formulaire.soumettre();
    const modification = http.expectOne(
      (request) => request.method === 'PUT' && request.url === '/api/v1/apj/communes/COM01',
    );
    expect(modification.request.body).toEqual({ nom: 'Nouvelle', points: [] });
    modification.flush({ id: 'COM01', nom: 'Nouvelle', points: [] });

    await harness.fixture.whenStable();
    harness.detectChanges();
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/communes/COM01')
      .flush({ id: 'COM01', nom: 'Nouvelle', points: [] });
    harness.detectChanges();
    expect(harness.routeDebugElement!.nativeElement.textContent).toContain('Nouvelle');
  });
});

describe('Étape 2 — CRUD des ressources', () => {
  type MetaEtape2 = ResourceMeta<Record<string, unknown>>;

  const etape2Metas: readonly {
    meta: MetaEtape2;
    row: Record<string, unknown>;
    write: Record<string, unknown>;
    criteres: Record<string, unknown>;
    champErreur: string;
    messageErreur: string;
  }[] = [
    {
      meta: sexeMeta as unknown as MetaEtape2,
      row: { id: 'ID/1', libelle: 'Masculin' },
      write: { libelle: 'Masculin' },
      criteres: { libelle: 'Mas' },
      champErreur: 'libelle',
      messageErreur: 'Ce libellé existe déjà.',
    },
    {
      meta: typeActeMeta as unknown as MetaEtape2,
      row: {
        id: 'ID/1',
        nom: 'Acte de naissance',
        operation: 'NAISSANCE',
        prix: 5000,
        dureevaliditemois: null,
        personnesmin: 1,
        personnesmax: 1,
        ageminimum: null,
        ciblepossible: 0,
      },
      write: {
        id: 'NAISSANCE',
        nom: 'Acte de naissance',
        operation: 'NAISSANCE',
        prix: 5000,
        personnesmin: 1,
      },
      criteres: { nom: 'Naiss' },
      champErreur: 'operation',
      messageErreur: 'Opération métier inconnue.',
    },
    {
      meta: typeActeChampMeta as unknown as MetaEtape2,
      row: {
        id: 'ID/1',
        idtypeacte: 'NAISSANCE',
        nomchamp: 'dateevenement',
        obligatoire: 1,
      },
      write: {
        idtypeacte: 'NAISSANCE',
        nomchamp: 'dateevenement',
        obligatoire: 1,
      },
      criteres: { nomchamp: 'dateevenement' },
      champErreur: 'nomchamp',
      messageErreur: 'Champ déjà configuré pour ce type d’acte.',
    },
    {
      meta: typeActeNecessaireMeta as unknown as MetaEtape2,
      row: {
        id: 'ID/1',
        idtypemere: 'MARIAGE',
        idtyperequis: 'NAISSANCE',
      },
      write: { idtypemere: 'MARIAGE', idtyperequis: 'NAISSANCE' },
      criteres: { idtypemere: 'MARIAGE' },
      champErreur: 'idtyperequis',
      messageErreur: 'Cette dépendance crée un cycle.',
    },
    {
      meta: personneMeta as unknown as MetaEtape2,
      row: {
        id: 'ID/1',
        nom: 'Rabe',
        prenom: 'Jean',
        idsexe: 'SEX_M',
        datenaissance: '1990-01-01',
        lieunaissance: null,
        idpere: null,
        idmere: null,
        datedeces: null,
        nomcomplet: 'Rabe Jean',
      },
      write: {
        nom: 'Rabe',
        prenom: 'Jean',
        idsexe: 'SEX_M',
        datenaissance: '1990-01-01',
      },
      criteres: { nom: 'Rab' },
      champErreur: 'idsexe',
      messageErreur: 'Sexe inconnu.',
    },
    {
      meta: residenceMeta as unknown as MetaEtape2,
      row: {
        id: 'ID/1',
        idpersonne: 'PER1',
        idlogement: 'LOG1',
        datedebut: '2020-01-01',
        datefin: null,
        idactedebut: null,
        personne: 'Rabe Jean',
        logementlib: 'Maison',
      },
      write: {
        idpersonne: 'PER1',
        idlogement: 'LOG1',
        datedebut: '2020-01-01',
      },
      criteres: { idpersonne: 'PER1' },
      champErreur: 'datefin',
      messageErreur: 'La date de fin précède la date de début.',
    },
    {
      meta: mariageMeta as unknown as MetaEtape2,
      row: {
        id: 'ID/1',
        idconjoint1: 'PER1',
        idconjoint2: 'PER2',
        datedebut: '2020-01-01',
        idactedebut: null,
        idactefin: null,
      },
      write: {
        idconjoint1: 'PER1',
        idconjoint2: 'PER2',
        datedebut: '2020-01-01',
      },
      criteres: { idconjoint1: 'PER1' },
      champErreur: 'idconjoint2',
      messageErreur: 'Les conjoints doivent être distincts.',
    },
  ];

  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('déclare les sept ressources CRUD cohérentes et reliées aux lookups enregistrés', () => {
    const nomsRessources = new Set<string>(
      APJ_RESOURCES.map((ressource) => ressource.name),
    );

    expect(etape2Metas.map(({ meta }) => meta.name)).toEqual([
      'sexes',
      'types-actes',
      'types-actes-champs',
      'types-actes-necessaires',
      'personnes',
      'residences',
      'mariages',
    ]);

    for (const { meta, row } of etape2Metas) {
      expect(meta.endpoint).toBe(`/apj/${meta.name}`);
      expect(meta.capabilities).toEqual({
        list: true,
        read: true,
        create: true,
        update: true,
        delete: true,
      });

      const nomsChamps = new Set(meta.fields.map((champ) => champ.name));
      const verifierChamps = (noms: readonly string[]) => {
        for (const nom of noms) {
          expect(nomsChamps.has(nom)).toBe(true);
        }
      };

      const recherche = meta.pages.recherche;
      expect(recherche).toBeTruthy();
      if (!recherche) continue;
      verifierChamps((recherche.criteria ?? []).map((critere) => critere.name));
      verifierChamps(recherche.columns.map((colonne) => String(colonne.key)));
      expect(recherche.createHref).toBe(`/apj/${meta.name}/nouvelle`);

      const liens = recherche.links ?? [];
      const lienConsulter = liens.find((lien) => lien.label === 'Consulter');
      const lienModifier = liens.find((lien) => lien.label === 'Modifier');
      expect(lienConsulter).toBeTruthy();
      expect(lienModifier).toBeTruthy();
      if (lienConsulter) {
        const href =
          typeof lienConsulter.href === 'function'
            ? lienConsulter.href(row)
            : lienConsulter.href;
        expect(href).toBe(`/apj/${meta.name}/ID%2F1`);
      }
      if (lienModifier) {
        const href =
          typeof lienModifier.href === 'function'
            ? lienModifier.href(row)
            : lienModifier.href;
        expect(href).toBe(`/apj/${meta.name}/ID%2F1/modifier`);
      }

      const consulte = meta.pages.consulte;
      expect(consulte).toBeTruthy();
      if (!consulte) continue;
      verifierChamps(consulte.fields.map((champ) => champ.name));
      expect(consulte.returnHref).toBe(`/apj/${meta.name}`);
      const editHref = consulte.editHref;
      expect(editHref).toBeTruthy();
      if (editHref) {
        const href = typeof editHref === 'function' ? editHref(row) : editHref;
        expect(href).toBe(`/apj/${meta.name}/ID%2F1/modifier`);
      }
      const actionSuppression = (consulte.actions ?? []).find(
        (action) => action.id === 'supprimer',
      );
      expect(actionSuppression).toMatchObject({
        method: 'DELETE',
        endpoint: `/apj/${meta.name}/{id}`,
      });

      const insert = meta.pages.insert;
      expect(insert).toBeTruthy();
      if (!insert) continue;
      verifierChamps(insert.form.fields.map((champ) => champ.name));
      if (insert.editForm) {
        verifierChamps(insert.editForm.fields.map((champ) => champ.name));
      }

      for (const champ of meta.fields) {
        if (champ.lookup) {
          expect(nomsRessources.has(champ.lookup.resource)).toBe(true);
        }
      }
    }
  });

  it('exécute recherche, lecture, création, modification et suppression via le service générique', () => {
    const service = TestBed.inject(ApjResourceService);

    for (const { meta, row, write, criteres } of etape2Metas) {
      const [critereNom, critereValeur] = Object.entries(criteres)[0];

      let page: unknown;
      service
        .rechercher(meta, criteres, 2, 25, 'id', 'desc')
        .subscribe((valeur) => (page = valeur));
      const requeteListe = http.expectOne(
        (request) =>
          request.method === 'GET' &&
          request.url === `/api/v1/apj/${meta.name}` &&
          request.params.get('page') === '2' &&
          request.params.get('pageSize') === '25' &&
          request.params.get('sort') === 'id' &&
          request.params.get('order') === 'desc' &&
          request.params.get(critereNom) === String(critereValeur),
      );
      requeteListe.flush({ rows: [row], page: 2, pageSize: 25, total: 1 });
      expect(page).toEqual({ rows: [row], page: 2, pageSize: 25, total: 1 });

      let lu: unknown;
      service.obtenir(meta, 'ID/1').subscribe((valeur) => (lu = valeur));
      const requeteLecture = http.expectOne(
        (request) =>
          request.method === 'GET' &&
          request.url === `/api/v1/apj/${meta.name}/ID%2F1`,
      );
      requeteLecture.flush(row);
      expect(lu).toEqual(row);

      let cree: unknown;
      service.creer(meta, write).subscribe((valeur) => (cree = valeur));
      const requeteCreation = http.expectOne(
        (request) =>
          request.method === 'POST' && request.url === `/api/v1/apj/${meta.name}`,
      );
      expect(requeteCreation.request.body).toEqual(write);
      requeteCreation.flush(row);
      expect(cree).toEqual(row);

      let modifie: unknown;
      service.modifier(meta, 'ID/1', write).subscribe((valeur) => (modifie = valeur));
      const requeteModification = http.expectOne(
        (request) =>
          request.method === 'PUT' &&
          request.url === `/api/v1/apj/${meta.name}/ID%2F1`,
      );
      expect(requeteModification.request.body).toEqual(write);
      requeteModification.flush(row);
      expect(modifie).toEqual(row);

      let supprime = false;
      service.supprimer(meta, 'ID/1').subscribe(() => (supprime = true));
      const requeteSuppression = http.expectOne(
        (request) =>
          request.method === 'DELETE' &&
          request.url === `/api/v1/apj/${meta.name}/ID%2F1`,
      );
      requeteSuppression.flush(null);
      expect(supprime).toBe(true);
    }
  });

  it('formate les opérations, champs configurés et drapeaux 0/1 en libellés lisibles', () => {
    expect(typeActeOperations).toHaveLength(10);
    expect(typeActeOperations.map((option) => option.value)).toEqual([
      'NAISSANCE',
      'DECES',
      'MARIAGE',
      'DIVORCE',
      'RESIDENCE',
      'CERTIFICATION',
      'LEGALISATION',
      'DEMENAGEMENT',
      'CIN',
      'AUTRE',
    ]);
    expect(typeActeChampNoms.map((option) => option.value)).toEqual([
      'dateevenement',
      'idlogement',
      'idacteprecedent',
      'idactecible',
      'designation',
    ]);

    const typeActe = {
      id: 'NAISSANCE',
      nom: 'Acte de naissance',
      operation: 'NAISSANCE' as const,
      prix: 5000,
      dureevaliditemois: null,
      personnesmin: 1,
      personnesmax: 1,
      ageminimum: null,
      ciblepossible: 0 as const,
    };
    const ficheTypeActe = ficheAffichage(
      typeActeMeta,
      typeActe,
      typeActeMeta.pages.consulte!.fields,
    );
    expect(ficheTypeActe).toContainEqual({
      label: 'Opération métier',
      value: 'Naissance',
    });
    expect(ficheTypeActe).toContainEqual({
      label: 'Cible possible (0/1)',
      value: 'Non',
    });
    const colonnesTypeActe = colonnesAffichage(
      typeActeMeta,
      typeActeMeta.pages.recherche!.columns,
    );
    expect(colonnesTypeActe.find((colonne) => colonne.key === 'operation')?.format?.(typeActe)).toBe(
      'Naissance',
    );
    expect(
      colonnesTypeActe.find((colonne) => colonne.key === 'ciblepossible')?.format?.(typeActe),
    ).toBe('Non');
    expect(
      typeActeMeta.fields.find((champ) => champ.name === 'ciblepossible')?.format?.(1),
    ).toBe('Oui');
    expect(
      typeActeMeta.fields.find((champ) => champ.name === 'operation')?.format?.('AUTRE'),
    ).toBe('Autre');
    expect(
      typeActeMeta.fields.find((champ) => champ.name === 'personnesmin')?.validations,
    ).toContainEqual(expect.objectContaining({ type: 'min', valeur: 1 }));

    const typeActeChamp = {
      id: 'TAC1',
      idtypeacte: 'NAISSANCE',
      nomchamp: 'dateevenement' as const,
      obligatoire: 0 as const,
    };
    const ficheChamp = ficheAffichage(
      typeActeChampMeta,
      typeActeChamp,
      typeActeChampMeta.pages.consulte!.fields,
    );
    expect(ficheChamp).toContainEqual({
      label: 'Champ configuré',
      value: "Date de l'événement",
    });
    expect(ficheChamp).toContainEqual({ label: 'Obligatoire (0/1)', value: 'Non' });
    const titreChamp = typeActeChampMeta.pages.consulte!.title;
    expect(typeof titreChamp === 'function' ? titreChamp(typeActeChamp) : titreChamp).toBe(
      "Date de l'événement — NAISSANCE",
    );
    const colonnesChamp = colonnesAffichage(
      typeActeChampMeta,
      typeActeChampMeta.pages.recherche!.columns,
    );
    expect(
      colonnesChamp.find((colonne) => colonne.key === 'nomchamp')?.format?.(typeActeChamp),
    ).toBe("Date de l'événement");
    expect(
      colonnesChamp.find((colonne) => colonne.key === 'obligatoire')?.format?.(typeActeChamp),
    ).toBe('Non');
    expect(
      typeActeChampMeta.fields.find((champ) => champ.name === 'obligatoire')?.format?.(1),
    ).toBe('Oui');
  });

  it('utilise les lookups disponibles et affiche les identifiants dans les fiches', () => {
    expect(
      typeActeChampMeta.fields.find((champ) => champ.name === 'idtypeacte')?.lookup,
    ).toMatchObject({
      resource: 'types-actes',
      valueField: 'id',
      labelField: 'nom',
    });
    for (const name of ['idtypemere', 'idtyperequis']) {
      expect(
        typeActeNecessaireMeta.fields.find((champ) => champ.name === name)?.lookup,
      ).toMatchObject({
        resource: 'types-actes',
        valueField: 'id',
        labelField: 'nom',
      });
    }

    const idPersonne = residenceMeta.fields.find((champ) => champ.name === 'idpersonne');
    const idLogement = residenceMeta.fields.find((champ) => champ.name === 'idlogement');
    expect(idPersonne).toMatchObject({
      placeholder: 'Rechercher une personne…',
      lookup: {
        resource: 'personnes',
        valueField: 'id',
        labelField: 'nomcomplet',
        initialLabelField: 'personne',
      },
    });
    expect(idLogement).toMatchObject({
      placeholder: 'Rechercher un logement…',
      lookup: {
        resource: 'logements',
        valueField: 'id',
        labelField: 'nom',
        initialLabelField: 'logementlib',
      },
    });
    for (const name of ['idconjoint1', 'idconjoint2']) {
      expect(
        mariageMeta.fields.find((champ) => champ.name === name)?.lookup,
      ).toMatchObject({
        resource: 'personnes',
        valueField: 'id',
        labelField: 'nomcomplet',
      });
    }

    const idsexe = personneMeta.fields.find((champ) => champ.name === 'idsexe');
    expect(idsexe?.options).toBeUndefined();
    expect(idsexe?.lookup).toMatchObject({
      resource: 'sexes',
      valueField: 'id',
      labelField: 'libelle',
      initialLabelField: 'sexelib',
    });
    expect(
      acteMeta.fields.find((champ) => champ.name === 'idacteprecedent')?.lookup?.resource,
    ).toBe('actes');
    expect(
      acteMeta.fields.find((champ) => champ.name === 'idactecible')?.lookup?.resource,
    ).toBe('actes');
    for (const [meta, noms] of [
      [residenceMeta, ['idactedebut']],
      [mariageMeta, ['idactedebut', 'idactefin']],
    ] as const) {
      for (const nom of noms) {
        expect(meta.fields.find((champ) => champ.name === nom)?.lookup).toMatchObject({
          resource: 'actes',
          valueField: 'id',
          searchFields: ['typeactelib'],
        });
      }
    }
    const fichePersonne = ficheAffichage(
      personneMeta,
      {
        id: 'PER1',
        nom: 'Rabe',
        prenom: 'Jean',
        idsexe: 'SEX_M',
        datenaissance: '1990-01-01',
        lieunaissance: null,
        idpere: 'PER0',
        idmere: 'PER9',
        datedeces: null,
        sexelib: 'Masculin',
      },
      personneMeta.pages.consulte!.fields,
    );
    expect(fichePersonne).toContainEqual({ label: 'Sexe', value: 'Masculin' });
    expect(fichePersonne).toContainEqual({ label: 'Père (identifiant)', value: 'PER0' });
    expect(fichePersonne).toContainEqual({ label: 'Mère (identifiant)', value: 'PER9' });
    expect(
      personneMeta.pages.insert?.form.fields.find((champ) => champ.name === 'datedeces'),
    ).toMatchObject({ readonly: true, submit: false });

    const residence = {
      id: 'RES1',
      idpersonne: 'PER1',
      idlogement: 'LOG1',
      datedebut: '2020-01-01',
      datefin: null,
      idactedebut: 'ACT1',
      personne: 'Rabe Jean',
      logementlib: 'Maison',
      typeactelib: 'Acte de naissance',
    };
    expect(
      ficheAffichage(
        residenceMeta,
        residence,
        residenceMeta.pages.consulte!.fields,
      ),
    ).toContainEqual({ label: 'Acte de début', value: 'ACT1' });

    const mariage = {
      id: 'MAR1',
      idconjoint1: 'PER1',
      idconjoint2: 'PER2',
      datedebut: '2020-01-01',
      idactedebut: null,
      idactefin: null,
    };
    const ficheMariage = ficheAffichage(
      mariageMeta,
      mariage,
      mariageMeta.pages.consulte!.fields,
    );
    expect(ficheMariage).toContainEqual({
      label: 'Premier conjoint (identifiant)',
      value: 'PER1',
    });
    expect(ficheMariage).toContainEqual({
      label: 'Second conjoint (identifiant)',
      value: 'PER2',
    });

    const colonnesNecessaire = colonnesAffichage(
      typeActeNecessaireMeta,
      typeActeNecessaireMeta.pages.recherche!.columns,
    );
    expect(colonnesNecessaire.find((colonne) => colonne.key === 'idtypemere')?.label).toBe(
      "Type d'acte mère (identifiant)",
    );
    expect(colonnesNecessaire.find((colonne) => colonne.key === 'idtyperequis')?.label).toBe(
      "Type d'acte requis (identifiant)",
    );
  });

  it('affiche les erreurs serveur par champ sur les sept formulaires', () => {
    for (const { meta, write, champErreur, messageErreur } of etape2Metas) {
      const fixture = TestBed.createComponent(ApjPageInsertComponent);
      fixture.componentRef.setInput('resource', meta);
      fixture.detectChanges();

      fixture.componentInstance.enregistrer(write);
      const requete = http.expectOne(
        (request) =>
          request.method === 'POST' && request.url === `/api/v1/apj/${meta.name}`,
      );
      expect(requete.request.body).toEqual(write);
      requete.flush(
        {
          status: 400,
          title: 'Requête invalide',
          errors: { [champErreur]: [messageErreur] },
        },
        { status: 400, statusText: 'Bad Request' },
      );
      fixture.detectChanges();

      expect(fixture.componentInstance.serverErrors[champErreur]).toEqual([messageErreur]);
      const formulaire = fixture.debugElement
        .query(By.directive(ApjFormulaireComponent))
        .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
      expect(formulaire.erreurs(champErreur)).toContain(messageErreur);
      expect(fixture.nativeElement.textContent).toContain(messageErreur);
      fixture.destroy();
    }
  });
});

describe('Étape 3 — saisie d’acte dynamique', () => {
  it('filtre les champs visibles et obligatoires selon la configuration du type', () => {
    const configurations = [
      { id: 'C1', idtypeacte: 'NAISSANCE', nomchamp: 'dateevenement' as const, obligatoire: 1 as const },
      { id: 'C2', idtypeacte: 'NAISSANCE', nomchamp: 'designation' as const, obligatoire: 0 as const },
    ];
    const type = {
      id: 'NAISSANCE',
      nom: 'Acte de naissance',
      operation: 'NAISSANCE' as const,
      prix: 5000,
      dureevaliditemois: null,
      personnesmin: 1,
      personnesmax: 1,
      ageminimum: null,
      ciblepossible: 0 as const,
    };

    const meta = construireMetaActeSaisie(acteMeta, configurations, type);
    const champsParent = meta.pages.insertMultiple!.parentForm.fields;
    expect(champsParent.map((champ) => champ.name)).toContain('dateevenement');
    expect(champsParent.map((champ) => champ.name)).toContain('designation');
    expect(champsParent.map((champ) => champ.name)).not.toContain('idlogement');
    expect(champsParent.find((champ) => champ.name === 'dateevenement')?.required).toBe(true);
    expect(champsParent.find((champ) => champ.name === 'designation')?.required).toBeUndefined();
    expect(champEstObligatoireConfigure(configurations, 'dateevenement')).toBe(true);

    const initiale = construireMetaActeInitiale(acteMeta);
    expect(
      initiale.pages.insertMultiple!.parentForm.fields.map((champ) => champ.name),
    ).toEqual(['idtypeacte', 'idcommune', 'iddemandeur', 'dateacte']);
  });

  it('adapte les personnes min/max et conserve une limite illimitée', () => {
    const mariage = {
      id: 'MARIAGE',
      nom: 'Mariage',
      operation: 'MARIAGE' as const,
      prix: 10000,
      dureevaliditemois: null,
      personnesmin: 2,
      personnesmax: 2,
      ageminimum: 18,
      ciblepossible: 0 as const,
    };
    const autre = { ...mariage, personnesmin: 1, personnesmax: null };

    expect(construireMetaActeSaisie(acteMeta, [], mariage).masterDetail?.minRows).toBe(2);
    expect(construireMetaActeSaisie(acteMeta, [], mariage).masterDetail?.maxRows).toBe(2);
    expect(limitePersonnes(autre)).toBeUndefined();
  });

  it('déclare les routes dédiées avant les routes génériques', () => {
    const toutes = routesPlates();
    const nouvelle = toutes.find((route) => route.path === 'apj/actes/nouvelle');
    const modifier = toutes.find((route) => route.path === 'apj/actes/:id/modifier');
    const generiqueModifier = toutes.find((route) => route.path === 'apj/:resource/:id/modifier');

    expect(nouvelle?.data).toMatchObject({
      apjResource: 'actes',
      apjCapability: 'create',
    });
    expect(modifier?.data).toMatchObject({
      apjResource: 'actes',
      apjCapability: 'update',
      apjRequiresId: true,
    });
    expect(toutes.indexOf(nouvelle!)).toBeLessThan(toutes.indexOf(generiqueModifier!));

    const typeActeNouvelle = toutes.find((route) => route.path === 'apj/types-actes/nouvelle');
    const typeActeModifier = toutes.find((route) => route.path === 'apj/types-actes/:id/modifier');
    expect(typeActeNouvelle?.data).toMatchObject({
      apjResource: 'types-actes',
      apjCapability: 'create',
    });
    expect(typeActeModifier?.data).toMatchObject({
      apjResource: 'types-actes',
      apjCapability: 'update',
      apjRequiresId: true,
    });
    expect(toutes.indexOf(typeActeNouvelle!)).toBeLessThan(toutes.indexOf(generiqueModifier!));
    expect(toutes.indexOf(typeActeModifier!)).toBeLessThan(toutes.indexOf(generiqueModifier!));
  });
});

describe('ActeSaisiePageComponent — configuration du type', () => {
  let http: HttpTestingController;

  const typeNaissance = {
    id: 'NAISSANCE',
    nom: 'Acte de naissance',
    operation: 'NAISSANCE' as const,
    prix: 5000,
    dureevaliditemois: null,
    personnesmin: 1,
    personnesmax: 1,
    ageminimum: null,
    ciblepossible: 0 as const,
  };
  const typeCertification = {
    ...typeNaissance,
    id: 'CERTIFICATION',
    nom: 'Certification',
    operation: 'CERTIFICATION' as const,
    personnesmin: 1,
    personnesmax: null,
  };
  const typeDeces = {
    ...typeNaissance,
    id: 'DECES',
    nom: 'Acte de décès',
    operation: 'DECES' as const,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ActeSaisiePageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}) } },
        },
        {
          provide: APJ_RESOURCE_REGISTRY,
          useValue: APJ_RESOURCES,
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const metadata = TestBed.inject(ApjMetaService);
    metadata.charger().subscribe();
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);
  });

  afterEach(() => http.verify());

  function creer(): ActeSaisiePageComponent {
    return TestBed.createComponent(ActeSaisiePageComponent).componentInstance;
  }

  it('charge tous les types sans filtre id, champs et nécessaires paginés, puis résout les libellés', () => {
    const component = creer();
    component.chargerConfiguration({ idtypeacte: 'NAISSANCE' });
    expect(component.chargement()).toBe(true);

    const typesRequete = http.expectOne(
      (request) =>
        request.url === '/api/v1/apj/types-actes' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '200',
    );
    expect(typesRequete.request.params.has('id')).toBe(false);
    const champsRequete = http.expectOne(
      (request) =>
        request.url === '/api/v1/apj/types-actes-champs' &&
        request.params.get('idtypeacte') === 'NAISSANCE' &&
        request.params.get('pageSize') === '200',
    );
    const necessairesRequete = http.expectOne(
      (request) =>
        request.url === '/api/v1/apj/types-actes-necessaires' &&
        request.params.get('idtypemere') === 'NAISSANCE' &&
        request.params.get('pageSize') === '200',
    );

    typesRequete.flush({
      rows: [typeNaissance, typeCertification],
      page: 1,
      pageSize: 200,
      total: 2,
    });
    champsRequete.flush({
      rows: [
        { id: 'C1', idtypeacte: 'NAISSANCE', nomchamp: 'dateevenement', obligatoire: 1 },
      ],
      page: 1,
      pageSize: 200,
      total: 1,
    });
    necessairesRequete.flush({
      rows: [{ id: 'N1', idtypemere: 'NAISSANCE', idtyperequis: 'CERTIFICATION' }],
      page: 1,
      pageSize: 200,
      total: 1,
    });

    expect(component.chargement()).toBe(false);
    expect(component.erreur()).toBe('');
    expect(component.typeSelectionne?.nom).toBe('Acte de naissance');
    expect(component.actesNecessaires).toEqual(['Certification']);
    const champs = component.meta.pages.insertMultiple!.parentForm.fields;
    expect(champs.find((champ) => champ.name === 'dateevenement')?.required).toBe(true);
    expect(champs.map((champ) => champ.name)).not.toContain('idlogement');
    expect(component.meta.fields.find((champ) => champ.name === 'idcommune')?.lookup?.initialLabelField)
      .toBe('communelib');

    component.chargerConfiguration({ idtypeacte: 'NAISSANCE' });
    http.expectNone('/api/v1/apj/types-actes');
  });

  it('affiche une erreur lisible, réinitialise la signature et ignore une configuration remplacée', () => {
    const component = creer();
    component.chargerConfiguration({ idtypeacte: 'NAISSANCE' });
    const typesNaissance = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes',
    );
    const champsNaissance = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-champs',
    );
    const necessairesNaissance = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-necessaires',
    );

    component.chargerConfiguration({ idtypeacte: 'DECES' });
    expect(typesNaissance.cancelled).toBe(true);
    expect(champsNaissance.cancelled).toBe(true);
    expect(necessairesNaissance.cancelled).toBe(true);

    const typesDeces = http.expectOne(
      (request) =>
        request.url === '/api/v1/apj/types-actes' &&
        request.params.get('page') === '1',
    );
    const champsDeces = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-champs',
    );
    const necessairesDeces = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-necessaires',
    );
    typesDeces.flush({ rows: [typeDeces], page: 1, pageSize: 200, total: 1 });
    necessairesDeces.flush({ rows: [], page: 1, pageSize: 200, total: 0 });
    champsDeces.flush(
      { status: 500, title: 'Erreur serveur', detail: 'Configuration indisponible.' },
      { status: 500, statusText: 'Internal Server Error' },
    );
    expect(component.erreur()).toContain('Configuration indisponible.');
    expect(component.chargement()).toBe(false);

    component.chargerConfiguration({ idtypeacte: 'DECES' });
    expect(component.chargement()).toBe(true);
    const typesReprise = http.expectOne(
      (request) =>
        request.url === '/api/v1/apj/types-actes' &&
        request.params.get('page') === '1',
    );
    const champsReprise = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-champs',
    );
    const necessairesReprise = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-necessaires',
    );
    typesReprise.flush({ rows: [typeDeces], page: 1, pageSize: 200, total: 1 });
    champsReprise.flush({ rows: [], page: 1, pageSize: 200, total: 0 });
    necessairesReprise.flush({ rows: [], page: 1, pageSize: 200, total: 0 });
    expect(component.typeSelectionne?.id).toBe('DECES');
    expect(component.meta.pages.insertMultiple!.parentForm.fields.map((champ) => champ.name))
      .not.toContain('dateevenement');

    component.chargerConfiguration({ idtypeacte: 'INCONNU' });
    const typesInconnu = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes',
    );
    const champsInconnu = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-champs',
    );
    const necessairesInconnu = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-necessaires',
    );
    typesInconnu.flush({ rows: [typeDeces], page: 1, pageSize: 200, total: 1 });
    champsInconnu.flush({ rows: [], page: 1, pageSize: 200, total: 0 });
    necessairesInconnu.flush({ rows: [], page: 1, pageSize: 200, total: 0 });
    expect(component.erreur()).toContain('Type d’acte introuvable : INCONNU.');
    expect(component.typeSelectionne).toBeNull();
    expect(component.meta.pages.insertMultiple!.parentForm.fields.map((champ) => champ.name))
      .toEqual(['idtypeacte', 'idcommune', 'iddemandeur', 'dateacte']);
    expect(component.chargement()).toBe(false);
  });

  it('conserve les libellés et active les lookups après le chargement du type', () => {
    const fixture = TestBed.createComponent(ActeSaisiePageComponent);
    fixture.detectChanges();
    const child = fixture.debugElement
      .query(By.directive(ApjPageInsertMultipleComponent))
      .componentInstance as ApjPageInsertMultipleComponent;

    expect(child.champsParent.map((champ) => champ.name)).toEqual([
      'idtypeacte',
      'idcommune',
      'iddemandeur',
      'dateacte',
    ]);

    child.changerOption(child.parentForm, 'idtypeacte', {
      value: 'NAISSANCE',
      label: 'Acte de naissance',
    });
    child.changerOption(child.parentForm, 'idcommune', {
      value: 'COM001',
      label: 'Commune initiale',
    });
    child.changerOption(child.details.at(0), 'idpersonne', {
      value: 'PER001',
      label: 'Rakoto Jean',
    });

    const typesRequete = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes',
    );
    const champsRequete = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-champs',
    );
    const necessairesRequete = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-necessaires',
    );
    typesRequete.flush({ rows: [typeNaissance], page: 1, pageSize: 200, total: 1 });
    champsRequete.flush({
      rows: [
        { id: 'C1', idtypeacte: 'NAISSANCE', nomchamp: 'dateevenement', obligatoire: 0 },
        { id: 'C2', idtypeacte: 'NAISSANCE', nomchamp: 'designation', obligatoire: 0 },
      ],
      page: 1,
      pageSize: 200,
      total: 2,
    });
    necessairesRequete.flush({ rows: [], page: 1, pageSize: 200, total: 0 });
    fixture.detectChanges();

    expect(child.champsParent.map((champ) => champ.name)).toEqual([
      'idtypeacte',
      'idcommune',
      'iddemandeur',
      'dateacte',
      'dateevenement',
      'designation',
    ]);
    expect(child.parentForm.controls['idcommune'].value).toBe('COM001');
    expect(child.libelleInitial(child.parentForm, 'idcommune', 'communelib'))
      .toBe('Commune initiale');
    expect(child.details.at(0).controls['idpersonne'].value).toBe('PER001');
    expect(child.libelleInitial(child.details.at(0), 'idpersonne')).toBe('Rakoto Jean');
    expect(child.parentForm.controls['designation'].value)
      .toBe('Acte de naissance de Rakoto Jean');

    const communeDebug = fixture.debugElement
      .queryAll(By.directive(ApjLookupComponent))
      .find((debug) =>
        (debug.componentInstance as ApjLookupComponent).label.startsWith('Commune'),
      );
    expect(communeDebug).toBeTruthy();
    const communeLookup = communeDebug!.componentInstance as ApjLookupComponent;
    expect(communeLookup.texte).toBe('Commune initiale');
    const input = communeDebug!.query(By.css('input')).nativeElement as HTMLInputElement;
    vi.useFakeTimers();
    try {
      input.value = 'Comm';
      input.dispatchEvent(new Event('input'));
      vi.advanceTimersByTime(300);
      const recherche = http.expectOne(
        (request) =>
          request.url === '/api/v1/apj/lookups/communes' &&
          request.params.get('q') === 'Comm',
      );
      recherche.flush({ items: [{ value: 'COM002', label: 'Commune trouvée' }] });
      fixture.detectChanges();
      expect(communeDebug!.queryAll(By.css('[role="option"]')).length).toBe(1);
    } finally {
      vi.useRealTimers();
    }
    fixture.destroy();
  });

  it('envoie les dates optionnelles vides sans les champs non configurés', () => {
    const fixture = TestBed.createComponent(ActeSaisiePageComponent);
    fixture.detectChanges();
    const child = fixture.debugElement
      .query(By.directive(ApjPageInsertMultipleComponent))
      .componentInstance as ApjPageInsertMultipleComponent;

    child.changerOption(child.parentForm, 'idtypeacte', {
      value: 'NAISSANCE',
      label: 'Acte de naissance',
    });
    const typesRequete = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes',
    );
    const champsRequete = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-champs',
    );
    const necessairesRequete = http.expectOne(
      (request) => request.url === '/api/v1/apj/types-actes-necessaires',
    );
    typesRequete.flush({ rows: [typeNaissance], page: 1, pageSize: 200, total: 1 });
    champsRequete.flush({
      rows: [
        { id: 'C1', idtypeacte: 'NAISSANCE', nomchamp: 'dateevenement', obligatoire: 0 },
        { id: 'C2', idtypeacte: 'NAISSANCE', nomchamp: 'designation', obligatoire: 0 },
      ],
      page: 1,
      pageSize: 200,
      total: 2,
    });
    necessairesRequete.flush({ rows: [], page: 1, pageSize: 200, total: 0 });
    fixture.detectChanges();

    child.changerOption(child.parentForm, 'idcommune', {
      value: 'COM001',
      label: 'Commune',
    });
    child.changerOption(child.parentForm, 'iddemandeur', {
      value: 'PER001',
      label: 'Rakoto Jean',
    });
    child.changer(child.parentForm, 'dateacte', '2026-12-25');
    child.changer(child.parentForm, 'dateevenement', '');
    child.changerOption(child.details.at(0), 'idpersonne', {
      value: 'PER002',
      label: 'Enfant Un',
    });
    child.enregistrer();

    const requete = http.expectOne('/api/v1/apj/actes/actions/save-with-details');
    expect(requete.request.method).toBe('POST');
    expect(requete.request.body).toEqual({
      parent: {
        idtypeacte: 'NAISSANCE',
        idcommune: 'COM001',
        iddemandeur: 'PER001',
        dateacte: '2026-12-25',
        dateevenement: '',
        designation: 'Acte de naissance de Enfant Un',
      },
      lignesAjoutees: [{ idpersonne: 'PER002' }],
      lignesModifiees: [],
      lignesSupprimees: [],
    });
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    requete.flush({ parent: { id: 'ACT001' }, details: [] });
    expect(navigate).toHaveBeenCalledWith(['/apj/actes', 'ACT001']);
    fixture.destroy();
  });
});

describe('Étape 4 — éditeur de polygone Commune et Fokontany', () => {
  let http: HttpTestingController;

  const anneau = [
    { longitude: 47.5, latitude: -18.9 },
    { longitude: 47.6, latitude: -18.9 },
    { longitude: 47.6, latitude: -18.8 },
    { longitude: 47.5, latitude: -18.9 },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: APJ_RESOURCE_REGISTRY,
          useValue: APJ_RESOURCES,
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    chargerMetadataTest(http, METADATA_BACKEND_FIXTURE);
  });

  afterEach(() => http.verify());

  it('omet points vide à la création d’une Commune, affiche toutes les communes et l’éditeur', () => {
    const fixture = TestBed.createComponent(ApjPageInsertComponent);
    fixture.componentRef.setInput('resource', communeMeta);
    fixture.detectChanges();

    const liste = http.expectOne(
      (request) =>
        request.method === 'GET' &&
        request.url === '/api/v1/apj/communes' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '200',
    );
    liste.flush({
      rows: [
        { id: 'COM1', nom: 'Commune 1', points: anneau },
        {
          id: 'COM2',
          nom: 'Commune 2',
          points: [
            { longitude: 47.7, latitude: -19 },
            { longitude: 47.8, latitude: -19 },
            { longitude: 47.8, latitude: -18.9 },
            { longitude: 47.7, latitude: -19 },
          ],
        },
      ],
      page: 1,
      pageSize: 200,
      total: 2,
    });
    fixture.detectChanges();

    const component = fixture.componentInstance as ApjPageInsertComponent<
      Record<string, unknown>
    >;
    const formulaire = fixture.debugElement
      .query(By.directive(ApjFormulaireComponent))
      .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
    const carte = fixture.debugElement
      .query(By.directive(ApjMapComponent))
      .componentInstance as ApjMapComponent;

    expect(component.editeurPolygone).toBe(true);
    expect(carte.polygonEditable).toBe(true);
    expect(carte.polygons.map((polygone) => polygone.id)).toEqual(['COM1', 'COM2']);
    expect(formulaire.form.controls['points'].value).toEqual([]);

    formulaire.changer('nom', 'Commune sans limite');
    formulaire.soumettre();
    const requete = http.expectOne(
      (request) =>
        request.method === 'POST' && request.url === '/api/v1/apj/communes',
    );
    expect(requete.request.body).toEqual({ nom: 'Commune sans limite' });
    requete.flush({ id: 'COM1', nom: 'Commune sans limite', points: [] });
    fixture.destroy();
  });

  it('envoie le polygone dessiné pour une Commune et un Fokontany', () => {
    const commune = TestBed.createComponent(ApjPageInsertComponent);
    commune.componentRef.setInput('resource', communeMeta);
    commune.detectChanges();
    http.expectOne(
      (request) =>
        request.method === 'GET' &&
        request.url === '/api/v1/apj/communes' &&
        request.params.get('pageSize') === '200',
    ).flush({ rows: [], page: 1, pageSize: 200, total: 0 });

    const formulaireCommune = commune.debugElement
      .query(By.directive(ApjFormulaireComponent))
      .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
    const carteCommune = commune.debugElement
      .query(By.directive(ApjMapComponent))
      .componentInstance as ApjMapComponent;
    formulaireCommune.changer('nom', 'Commune dessinée');
    carteCommune.polygonChange.emit(anneau);
    formulaireCommune.soumettre();
    const requeteCommune = http.expectOne(
      (request) =>
        request.method === 'POST' && request.url === '/api/v1/apj/communes',
    );
    expect(requeteCommune.request.body).toEqual({
      nom: 'Commune dessinée',
      points: anneau,
    });
    requeteCommune.flush({ id: 'COM2', nom: 'Commune dessinée', points: anneau });
    commune.destroy();

    const fokontany = TestBed.createComponent(ApjPageInsertComponent);
    fokontany.componentRef.setInput('resource', fokontanyMeta);
    fokontany.detectChanges();

    const formulaireFokontany = fokontany.debugElement
      .query(By.directive(ApjFormulaireComponent))
      .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
    const carteFokontany = fokontany.debugElement
      .query(By.directive(ApjMapComponent))
      .componentInstance as ApjMapComponent;
    formulaireFokontany.changer('idcommune', 'COM1');
    http
      .expectOne('/api/v1/apj/communes/COM1')
      .flush({ id: 'COM1', nom: 'Commune 1', points: anneau });
    fokontany.detectChanges();
    expect(carteFokontany.polygons).toHaveLength(1);
    expect(carteFokontany.polygons[0].id).toBe('COM1');
    expect(carteFokontany.fitPolygonsOnly).toBe(true);
    formulaireFokontany.changer('nom', 'Fokontany dessiné');
    carteFokontany.polygonChange.emit(anneau);
    formulaireFokontany.soumettre();
    const requeteFokontany = http.expectOne(
      (request) =>
        request.method === 'POST' && request.url === '/api/v1/apj/fokontany',
    );
    expect(requeteFokontany.request.body).toEqual({
      idcommune: 'COM1',
      nom: 'Fokontany dessiné',
      points: anneau,
    });
    requeteFokontany.flush({
      id: 'FOK1',
      idcommune: 'COM1',
      nom: 'Fokontany dessiné',
      points: anneau,
    });
    fokontany.destroy();
  });

  it('charge et cadre le fokontany choisi dans le formulaire Logement', () => {
    const fixture = TestBed.createComponent(ApjPageInsertComponent);
    fixture.componentRef.setInput('resource', logementMeta);
    fixture.detectChanges();

    const formulaire = fixture.debugElement
      .query(By.directive(ApjFormulaireComponent))
      .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
    formulaire.changer('idfokontany', 'FOK1');
    const requete = http.expectOne(
      (request) =>
        request.method === 'GET' && request.url === '/api/v1/apj/fokontany/FOK1',
    );
    requete.flush({
      id: 'FOK1',
      idcommune: 'COM1',
      nom: 'Fokontany 1',
      points: anneau,
    });
    fixture.detectChanges();

    const carte = fixture.debugElement
      .query(By.directive(ApjMapComponent))
      .componentInstance as ApjMapComponent;
    expect(carte.fitPolygonsOnly).toBe(true);
    expect(carte.polygons).toEqual([
      { id: 'FOK1', label: 'Fokontany 1', points: anneau },
    ]);
    fixture.destroy();
  });

  it('charge le fokontany délimité à l’ouverture en modification d’un logement', () => {
    const fixture = TestBed.createComponent(ApjPageInsertComponent);
    fixture.componentRef.setInput('resource', logementMeta);
    fixture.componentRef.setInput('id', 'LOG1');
    fixture.detectChanges();

    http.expectOne('/api/v1/apj/logements/LOG1').flush({
      id: 'LOG1',
      idfokontany: 'FOK1',
      fokontanylib: 'Fokontany 1',
      nom: 'Maison',
      longitude: 47.55,
      latitude: -18.85,
    });
    http.expectOne('/api/v1/apj/fokontany/FOK1').flush({
      id: 'FOK1',
      idcommune: 'COM1',
      nom: 'Fokontany 1',
      points: anneau,
    });
    fixture.detectChanges();

    const carte = fixture.debugElement
      .query(By.directive(ApjMapComponent))
      .componentInstance as ApjMapComponent;
    expect(carte.fitPolygonsOnly).toBe(true);
    expect(carte.polygons).toEqual([
      { id: 'FOK1', label: 'Fokontany 1', points: anneau },
    ]);
    fixture.destroy();
  });

  it('charge la commune délimitée à l’ouverture en modification d’un fokontany', () => {
    const pointsCommune = [
      { longitude: 47.4, latitude: -19 },
      { longitude: 47.7, latitude: -19 },
      { longitude: 47.7, latitude: -18.7 },
      { longitude: 47.4, latitude: -19 },
    ];
    const fixture = TestBed.createComponent(ApjPageInsertComponent);
    fixture.componentRef.setInput('resource', fokontanyMeta);
    fixture.componentRef.setInput('id', 'FOK1');
    fixture.detectChanges();

    http.expectOne('/api/v1/apj/fokontany/FOK1').flush({
      id: 'FOK1',
      idcommune: 'COM1',
      nom: 'Fokontany 1',
      points: anneau,
    });
    http.expectOne('/api/v1/apj/communes/COM1').flush({
      id: 'COM1',
      nom: 'Commune 1',
      points: pointsCommune,
    });
    fixture.detectChanges();

    const carte = fixture.debugElement
      .query(By.directive(ApjMapComponent))
      .componentInstance as ApjMapComponent;
    expect(carte.fitPolygonsOnly).toBe(true);
    expect(carte.polygons).toEqual([
      { id: 'COM1', label: 'Commune 1', points: pointsCommune },
    ]);
    fixture.destroy();
  });

  it('préremplit le polygone en modification et permet de l’effacer', () => {
    const fixture = TestBed.createComponent(ApjPageInsertComponent);
    fixture.componentRef.setInput('resource', communeMeta);
    fixture.componentRef.setInput('id', 'COM1');
    fixture.detectChanges();

    http
      .expectOne(
        (request) =>
          request.method === 'GET' &&
          request.url === '/api/v1/apj/communes' &&
          request.params.get('pageSize') === '200',
      )
      .flush({
        rows: [{ id: 'COM1', nom: 'Commune existante', points: anneau }],
        page: 1,
        pageSize: 200,
        total: 1,
      });
    http
      .expectOne('/api/v1/apj/communes/COM1')
      .flush({ id: 'COM1', nom: 'Commune existante', points: anneau });
    fixture.detectChanges();

    const component = fixture.componentInstance as ApjPageInsertComponent<
      Record<string, unknown>
    >;
    expect(component.pointsEditeur).toEqual(anneau);
    component.effacerPoints();
    fixture.detectChanges();

    const formulaire = fixture.debugElement
      .query(By.directive(ApjFormulaireComponent))
      .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
    formulaire.soumettre();
    const requete = http.expectOne(
      (request) =>
        request.method === 'PUT' &&
        request.url === '/api/v1/apj/communes/COM1',
    );
    expect(requete.request.body).toEqual({ nom: 'Commune existante', points: [] });
    requete.flush({ id: 'COM1', nom: 'Commune existante', points: [] });
    fixture.destroy();
  });
});

describe('Étape 4 — géographie et Leaflet', () => {
  it('accepte uniquement des coordonnées géographiques valides sans le sentinelle 0,0', () => {
    expect(pointGeoValide(47.5, -18.9)).toBe(true);
    expect(pointGeoValide(0, 0)).toBe(false);
    expect(pointGeoValide(181, 0)).toBe(false);
    expect(pointGeoValide(47.5, -91)).toBe(false);
  });

  it('déclare la route Carte dans la navigation dédiée', () => {
    expect(routesPlates().find((route) => route.path === 'carte')?.data).toBeUndefined();
    expect(MENU_GROUPES.flatMap((groupe) => groupe.items)
      .some((entry) => entry.href === '/carte')).toBe(true);
  });
});
