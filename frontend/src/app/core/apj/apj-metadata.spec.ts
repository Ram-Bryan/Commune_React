import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { Observable, of } from 'rxjs';
import { APJ_RESOURCES } from '../../app.config';
import { AuthService, AuthUser } from '../api/auth.service';
import { METADATA_BACKEND_FIXTURE } from './apj-metadata.fixture';
import { apjMetadataGuard } from './apj-metadata.guard';
import {
  apjProtectedGuard,
  apjProtectedResourceGuard,
} from './apj-protected.guard';
import { apjResourceGuard } from './apj-resource.guard';
import { ApjRouteErrorComponent } from './components/apj-route-error.component';
import {
  champsDuMeta,
  colonnesAffichage,
  ficheAffichage,
} from './components/apj-field-mapping';
import {
  ChampBackendDto,
  MetadataBackendDto,
  ResourceBackendDto,
  ResourceMeta,
  ResourceSurcharge,
} from './models';
import {
  APJ_RESOURCE_REGISTRY,
  ApjLookupService,
  ApjMetaService,
  fusionnerMetadata,
  humaniserLibelle,
} from './services';

type ChampBackendMutable = ChampBackendDto & {
  lookup: string | null;
  choices: (string | number)[] | null;
};
type RessourceBackendMutable = Omit<ResourceBackendDto, 'fields'> & {
  fields: ChampBackendMutable[];
};

function cloneFixture(): {
  resources: Record<string, RessourceBackendMutable>;
  lookups: MetadataBackendDto['lookups'];
} {
  return JSON.parse(JSON.stringify(METADATA_BACKEND_FIXTURE)) as {
    resources: Record<string, RessourceBackendMutable>;
    lookups: MetadataBackendDto['lookups'];
  };
}

function champBackend(
  name: string,
  extras: Partial<ChampBackendDto> = {},
): ChampBackendDto {
  return {
    name,
    type: 'string',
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

function metadataDemo(): MetadataBackendDto {
  return {
    resources: {
      demo: {
        name: 'demo',
        endpoint: '/apj/demo',
        exposed: true,
        capabilities: { list: true, read: true, create: true, update: true, delete: true },
        fields: [
          champBackend('id', { writable: false, sortable: true }),
          champBackend('code', { required: true, maxLength: 10, filter: 'text' }),
          champBackend('date_naissance', { maxLength: 20 }),
          champBackend('nomComplet'),
        ],
        actions: [{ name: 'publier', type: 'custom' }],
        masterDetail: null,
        relations: [],
      },
    },
    lookups: {},
  };
}

function ressourceFusionnee(
  fusion: ReturnType<typeof fusionnerMetadata>,
  nom: string,
): ResourceMeta<Record<string, unknown>> {
  const resource = fusion.ressources.get(nom);
  if (!resource) throw new Error(`Ressource absente de la fusion : ${nom}`);
  return resource as unknown as ResourceMeta<Record<string, unknown>>;
}

function utilisateur(id: string, loginuser: string): AuthUser {
  return {
    id,
    loginuser,
    superutilisateur: false,
    roles: [],
    csrfToken: `csrf-${id}`,
  };
}

function configurerHttp(surcharges: readonly ResourceSurcharge<never>[] = APJ_RESOURCES as unknown as readonly ResourceSurcharge<never>[]): HttpTestingController {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      { provide: APJ_RESOURCE_REGISTRY, useValue: surcharges },
    ],
  });
  return TestBed.inject(HttpTestingController);
}

describe('APJ métadonnées backend', () => {
  let http: HttpTestingController;

  afterEach(() => http?.verify());

  it('charge GET /api/v1/apj/metadata une seule fois et partage la requête concurrente', () => {
    http = configurerHttp();
    const metadata = TestBed.inject(ApjMetaService);
    let premier = 0;
    let second = 0;

    metadata.charger().subscribe(() => (premier += 1));
    metadata.charger().subscribe(() => (second += 1));

    expect(metadata.chargementEnCours()).toBe(true);
    const requete = http.expectOne(
      (request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata',
    );
    requete.flush(METADATA_BACKEND_FIXTURE);

    expect(premier).toBe(1);
    expect(second).toBe(1);
    expect(metadata.estChargee()).toBe(true);
    expect(metadata.chargementEnCours()).toBe(false);
    expect(metadata.erreur()).toBeNull();
    expect(metadata.trouver('communes')).toBeDefined();
    expect(metadata.trouverLookup('communes')).toMatchObject({
      resource: 'communes',
      valueField: 'id',
      labelField: 'nom',
      searchFields: ['nom'],
    });

    let troisieme = 0;
    metadata.charger().subscribe(() => (troisieme += 1));
    expect(troisieme).toBe(1);
    http.expectNone('/api/v1/apj/metadata');
  });

  it('expose les champs, contraintes, choix, lookups, geoPoints, actions et relations', () => {
    http = configurerHttp();
    const metadata = TestBed.inject(ApjMetaService);
    metadata.charger().subscribe();
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);

    expect(metadata.ressourcesListables().map((ressource) => ressource.name).sort()).toEqual([
      'actes',
      'communes',
      'fokontany',
      'logements',
      'mariages',
      'personnes',
      'residences',
      'sexes',
      'types-actes',
      'types-actes-champs',
      'types-actes-necessaires',
    ]);

    const actePersonne = metadata.obtenir('acte-personne');
    expect(actePersonne.exposed).toBe(false);
    expect(actePersonne.capabilities).toEqual({
      list: false,
      read: false,
      create: false,
      update: false,
      delete: false,
    });
    const idPersonne = actePersonne.fields.find((champ) => champ.name === 'idpersonne');
    expect(idPersonne?.required).toBe(true);
    expect(idPersonne?.lookup).toMatchObject({
      resource: 'personnes',
      valueField: 'id',
      labelField: 'nomcomplet',
      searchFields: ['nomcomplet'],
    });

    const communes = metadata.obtenir('communes');
    expect(communes).toMatchObject({
      endpoint: '/apj/communes',
      exposed: true,
      capabilities: { list: true, read: true, create: true, update: true, delete: true },
    });
    const nom = communes.fields.find((champ) => champ.name === 'nom');
    expect(nom).toMatchObject({
      type: 'text',
      readable: true,
      writable: true,
      required: true,
      maxLength: 255,
      sortable: true,
      filter: 'text',
      virtual: false,
    });
    const pointsCommune = communes.fields.find((champ) => champ.name === 'points');
    expect(pointsCommune).toMatchObject({
      type: 'geoPoints',
      virtual: true,
      readable: true,
      writable: true,
    });
    expect(communes.fields.at(-1)?.name).toBe('points');
    expect(
      metadata.obtenir('fokontany').fields.find((champ) => champ.name === 'points')?.writable,
    ).toBe(true);

    const logements = metadata.obtenir('logements');
    const pointsLogement = logements.fields.find((champ) => champ.name === 'points');
    expect(pointsLogement).toMatchObject({
      type: 'geoPoints',
      virtual: true,
      readable: true,
      writable: false,
    });
    expect(logements.pages.insert?.form.fields.map((champ) => champ.name)).not.toContain(
      'points',
    );
    expect(logements.pages.consulte?.fields.map((champ) => champ.name)).toContain('points');
    expect(logements.relations).toEqual([
      {
        name: 'occupants',
        fields: ['idpersonne', 'nom', 'prenom', 'personne'],
        linkField: 'idlogement',
      },
    ]);
    expect(Object.keys(logements.relations![0]).sort()).toEqual([
      'fields',
      'linkField',
      'name',
    ]);

    const actes = metadata.obtenir('actes');
    expect(actes.actions).toEqual([
      { name: 'valider', type: 'valider' },
      { name: 'annuler', type: 'annuler' },
    ]);
    expect(actes.masterDetail).toEqual({
      detailResource: 'acte-personne',
      parentLinkField: 'idacte',
      minRows: 1,
    });
    expect(
      (actes.pages.consulte?.actions ?? []).map((action) => [
        action.id,
        action.label,
        action.type,
        action.method,
        action.endpoint,
      ]),
    ).toEqual([
      ['valider', 'Valider', 'valider', 'POST', '/apj/actes/{id}/actions/valider'],
      ['annuler', 'Annuler', 'annuler', 'POST', '/apj/actes/{id}/actions/annuler'],
      ['supprimer', 'Supprimer', 'supprimer', 'DELETE', '/apj/actes/{id}'],
    ]);

    const typeActe = metadata.obtenir('types-actes');
    expect(typeActe.label).toBe("Type d'acte");
    const code = typeActe.fields.find((champ) => champ.name === 'id');
    expect(code).toMatchObject({
      required: true,
      creationOnly: true,
      maxLength: 30,
    });
    expect(
      typeActe.pages.insert?.editForm?.fields.find((champ) => champ.name === 'id'),
    ).toEqual(expect.objectContaining({ readonly: true, submit: false }));
    const operation = typeActe.fields.find((champ) => champ.name === 'operation');
    expect(operation?.type).toBe('select');
    expect(operation?.choices).toEqual([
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
    expect(operation?.options).toHaveLength(10);
    expect(operation?.options).toContainEqual({
      value: 'CIN',
      label: 'Carte d’identité nationale',
    });
    expect(operation?.options).toContainEqual({ value: 'AUTRE', label: 'Autre' });

    const nomChamp = metadata
      .obtenir('types-actes-champs')
      .fields.find((champ) => champ.name === 'nomchamp');
    expect(nomChamp?.type).toBe('select');
    expect(nomChamp?.choices).toEqual([
      'dateevenement',
      'idlogement',
      'idacteprecedent',
      'idactecible',
      'designation',
    ]);
    expect(nomChamp?.options).toContainEqual({
      value: 'designation',
      label: 'Désignation',
    });
  });

  it('déduit une mise en page générique et des libellés humanisés sans surcharge', () => {
    const fusion = fusionnerMetadata(METADATA_BACKEND_FIXTURE, []);
    const communes = ressourceFusionnee(fusion, 'communes');
    expect(communes.label).toBe('Communes');
    expect(communes.fields.find((champ) => champ.name === 'nom')?.label).toBe('Nom');
    expect(communes.fields.find((champ) => champ.name === 'points')?.label).toBe('Points');
    expect(communes.pages.recherche?.columns.map((colonne) => colonne.key)).toEqual([
      'id',
      'nom',
    ]);
    expect(communes.pages.recherche?.criteria?.map((critere) => critere.name)).toEqual([
      'nom',
    ]);
    expect(communes.pages.consulte?.fields.map((champ) => champ.name)).toEqual([
      'id',
      'nom',
      'points',
    ]);
    expect(communes.pages.insert?.form.fields.map((champ) => champ.name)).toEqual([
      'nom',
      'points',
    ]);
    expect(communes.pages.recherche?.links).toEqual([
      expect.objectContaining({ label: 'Consulter' }),
      expect.objectContaining({ label: 'Modifier' }),
    ]);
    expect(
      communes.pages.consulte?.actions?.map((action) => [action.id, action.label]),
    ).toEqual([['supprimer', 'Supprimer']]);

    const demo = ressourceFusionnee(fusionnerMetadata(metadataDemo(), []), 'demo');
    expect(demo.label).toBe('Demo');
    expect(demo.fields.find((champ) => champ.name === 'date_naissance')?.label).toBe(
      'Date Naissance',
    );
    expect(demo.fields.find((champ) => champ.name === 'nomComplet')?.label).toBe(
      'Nom Complet',
    );
    expect(
      demo.pages.consulte?.actions?.map((action) => [
        action.id,
        action.label,
        action.type,
        action.method,
      ]),
    ).toEqual([
      ['publier', 'Publier', 'custom', 'POST'],
      ['supprimer', 'Supprimer', 'supprimer', 'DELETE'],
    ]);
    expect(humaniserLibelle('id_type-acte')).toBe('Id Type Acte');
  });

  it('applique la priorité des libellés page > ressource > fallback humanisé', () => {
    const surcharge: ResourceSurcharge = {
      name: 'demo',
      label: 'Démo surchargée',
      fields: [{ name: 'code', label: 'Code ressource' }],
      pages: {
        insert: {
          form: {
            fields: [
              { name: 'code', label: 'Code page' },
              { name: 'date_naissance' },
            ],
          },
        },
        consulte: {
          title: 'Démo',
          fields: [
            { name: 'code', label: 'Code fiche' },
            { name: 'code' },
            { name: 'date_naissance', label: 'Naissance page' },
            { name: 'nomComplet' },
          ],
        },
      },
    };
    const fusion = fusionnerMetadata(
      metadataDemo(),
      [surcharge as unknown as ResourceSurcharge<never>],
    );
    const demo = ressourceFusionnee(fusion, 'demo');
    expect(demo.label).toBe('Démo surchargée');
    expect(demo.fields.find((champ) => champ.name === 'code')?.label).toBe(
      'Code ressource',
    );
    expect(demo.fields.find((champ) => champ.name === 'date_naissance')?.label).toBe(
      'Date Naissance',
    );
    expect(demo.fields.find((champ) => champ.name === 'nomComplet')?.label).toBe(
      'Nom Complet',
    );

    const champsFormulaire = champsDuMeta(demo, demo.pages.insert!.form.fields);
    expect(champsFormulaire.find((champ) => champ.name === 'code')?.label).toBe(
      'Code page',
    );
    expect(champsFormulaire.find((champ) => champ.name === 'date_naissance')?.label).toBe(
      'Date Naissance',
    );

    const fiche = ficheAffichage(
      demo,
      {
        id: 'D1',
        code: 'X',
        date_naissance: '2000-01-01',
        nomComplet: 'Jean',
      },
      [
        { name: 'code', label: 'Code fiche' },
        { name: 'code' },
        { name: 'date_naissance', label: 'Naissance page' },
        { name: 'nomComplet' },
      ],
    );
    expect(fiche).toEqual([
      { label: 'Code fiche', value: 'X' },
      { label: 'Code ressource', value: 'X' },
      { label: 'Naissance page', value: '2000-01-01' },
      { label: 'Nom Complet', value: 'Jean' },
    ]);

    const colonnes = colonnesAffichage(demo, [
      { key: 'code', label: 'Code colonne' },
      { key: 'code' },
      { key: 'nomComplet' },
    ]);
    expect(colonnes.map((colonne) => colonne.label)).toEqual([
      'Code colonne',
      'Code ressource',
      'Nom Complet',
    ]);
  });

  it('fusionne surcharges : choix, lookups, validations autorisées, format et génération', () => {
    const fusion = fusionnerMetadata(
      METADATA_BACKEND_FIXTURE,
      APJ_RESOURCES as unknown as readonly ResourceSurcharge<never>[],
    );

    const typeActe = ressourceFusionnee(fusion, 'types-actes');
    const operation = typeActe.fields.find((champ) => champ.name === 'operation')!;
    expect(operation.label).toBe('Opération métier');
    expect(operation.options).toHaveLength(10);
    expect(operation.format?.('CIN')).toBe('Carte d’identité nationale');
    expect(operation.format?.('INCONNU')).toBe('INCONNU');
    const prix = typeActe.fields.find((champ) => champ.name === 'prix')!;
    expect(prix.validations).toEqual([
      { type: 'min', valeur: 0, message: 'Le tarif ne peut pas être négatif.' },
    ]);
    expect(prix.required).toBe(false);
    expect(typeActe.fields.find((champ) => champ.name === 'nom')?.required).toBe(true);
    expect(typeActe.fields.find((champ) => champ.name === 'nom')?.maxLength).toBe(255);

    const acte = ressourceFusionnee(fusion, 'actes');
    expect(acte.fields.find((champ) => champ.name === 'idcommune')?.lookup).toEqual({
      name: 'communes',
      resource: 'communes',
      valueField: 'id',
      labelField: 'nom',
      searchFields: ['nom'],
      minChars: 2,
      limit: 20,
      initialLabelField: 'communelib',
    });
    expect(
      acte.fields
        .find((champ) => champ.name === 'designation')
        ?.generation?.calculer({
          valeurs: {},
          libelles: { idtypeacte: 'Naissance', iddemandeur: 'Rakoto' },
          lignes: [],
        }),
    ).toBe('Naissance de Rakoto');
    expect(acte.pages.insertMultiple?.detailFields.map((champ) => champ.name)).toEqual([
      'id',
      'idacte',
      'idpersonne',
    ]);

    const commune = ressourceFusionnee(fusion, 'communes');
    const points = commune.fields.find((champ) => champ.name === 'points')!;
    expect(points.label).toBe('Points géographiques');
    expect(points.format?.([{ latitude: -17.8, longitude: 48.5 }])).toBe(
      '-17.8, 48.5',
    );
    expect(points.format?.([])).toBeNull();

    const logement = ressourceFusionnee(fusion, 'logements');
    expect(logement.fields.find((champ) => champ.name === 'longitude')?.validations).toEqual([
      {
        type: 'min',
        valeur: -180,
        message: 'La longitude doit être supérieure ou égale à -180.',
      },
      {
        type: 'max',
        valeur: 180,
        message: 'La longitude doit être inférieure ou égale à 180.',
      },
    ]);
    expect(
      logement.fields.find((champ) => champ.name === 'points')?.format?.([
        { latitude: 1, longitude: 2 },
      ]),
    ).toBe('1, 2');

    const surchargePerso: ResourceSurcharge = {
      name: 'types-actes-champs',
      fields: [
        {
          name: 'nomchamp',
          choiceLabels: { designation: 'Désignation perso' },
        },
        {
          name: 'idtypeacte',
          lookup: {
            minChars: 3,
            limit: 7,
            debounceMs: 100,
            initialLabelField: 'id',
            contextFields: { idvente: 'idvente' },
            copyValues: { produit: 'idproduit' },
          },
          validations: [
            { type: 'required', message: 'Ignoré car backend.' },
            { type: 'maxLength', valeur: 5, message: 'Ignoré car backend.' },
            { type: 'min', valeur: 0, message: 'Minimum conservé.' },
          ],
        },
      ],
    };
    const fusionPerso = fusionnerMetadata(
      METADATA_BACKEND_FIXTURE,
      [surchargePerso as unknown as ResourceSurcharge<never>],
    );
    const champConfig = ressourceFusionnee(fusionPerso, 'types-actes-champs');
    const nomChamp = champConfig.fields.find((champ) => champ.name === 'nomchamp')!;
    expect(nomChamp.label).toBe('Nomchamp');
    expect(nomChamp.options?.find((option) => option.value === 'designation')).toEqual({
      value: 'designation',
      label: 'Désignation perso',
    });
    expect(nomChamp.options?.find((option) => option.value === 'idlogement')).toEqual({
      value: 'idlogement',
      label: 'idlogement',
    });
    const idTypeActe = champConfig.fields.find((champ) => champ.name === 'idtypeacte')!;
    expect(idTypeActe.lookup).toEqual({
      name: 'types-actes',
      resource: 'types-actes',
      valueField: 'id',
      labelField: 'nom',
      searchFields: ['nom'],
      minChars: 3,
      limit: 7,
      debounceMs: 100,
      initialLabelField: 'id',
      contextFields: { idvente: 'idvente' },
      copyValues: { produit: 'idproduit' },
    });
    expect(idTypeActe.required).toBe(true);
    expect(idTypeActe.maxLength).toBe(30);
    expect(idTypeActe.validations).toEqual([
      { type: 'min', valeur: 0, message: 'Minimum conservé.' },
    ]);
  });

  it('applique les capacités et actions tailored du backend', () => {
    const copie = cloneFixture();
    copie.resources['logements'].capabilities.delete = false;
    copie.resources['communes'].capabilities.create = false;
    copie.resources['actes'].actions = [];
    copie.resources['actes'].capabilities.delete = false;
    const fusion = fusionnerMetadata(
      copie,
      APJ_RESOURCES as unknown as readonly ResourceSurcharge<never>[],
    );

    const logement = ressourceFusionnee(fusion, 'logements');
    expect(logement.capabilities).toEqual({
      list: true,
      read: true,
      create: true,
      update: true,
      delete: false,
    });
    expect(logement.pages.consulte?.actions).toEqual([]);
    expect(logement.pages.recherche?.createHref).toBe('/apj/logements/nouvelle');

    const commune = ressourceFusionnee(fusion, 'communes');
    expect(commune.capabilities?.create).toBe(false);
    expect(commune.pages.recherche?.columns.length).toBeGreaterThan(0);

    const acte = ressourceFusionnee(fusion, 'actes');
    expect(acte.actions).toEqual([]);
    expect(acte.pages.consulte?.actions).toEqual([]);
    expect(acte.masterDetail?.detailResource).toBe('acte-personne');
  });

  it('refuse des métadonnées invalides sans fallback silencieux', () => {
    expect(() => fusionnerMetadata({}, [])).toThrow(
      'Métadonnées APJ invalides : resources et lookups sont attendus.',
    );

    const mauvaisType = cloneFixture();
    const indexNom = mauvaisType.resources['communes'].fields.findIndex(
      (champ) => champ.name === 'nom',
    );
    mauvaisType.resources['communes'].fields[indexNom].type = 'blob' as ChampBackendDto['type'];
    expect(() => fusionnerMetadata(mauvaisType, [])).toThrow(
      `Métadonnées APJ invalides : resources.communes.fields[${indexNom}].type inconnu (blob).`,
    );

    const mauvaisFiltre = cloneFixture();
    const indexCommune = mauvaisFiltre.resources['communes'].fields.findIndex(
      (champ) => champ.name === 'nom',
    );
    mauvaisFiltre.resources['communes'].fields[indexCommune].filter = 'mauvais' as never;
    expect(() => fusionnerMetadata(mauvaisFiltre, [])).toThrow(
      `Métadonnées APJ invalides : resources.communes.fields[${indexCommune}].filter inconnu (mauvais).`,
    );

    const lookupInconnu = cloneFixture();
    const indexCommuneInconnue = lookupInconnu.resources['communes'].fields.findIndex(
      (champ) => champ.name === 'nom',
    );
    lookupInconnu.resources['communes'].fields[indexCommuneInconnue].lookup = 'inconnu';
    expect(() => fusionnerMetadata(lookupInconnu, [])).toThrow(
      'Métadonnées APJ invalides : lookup inconnu "inconnu" pour communes.nom.',
    );

    const surcharge: ResourceSurcharge<never> = { name: 'communes' };
    expect(() => fusionnerMetadata(METADATA_BACKEND_FIXTURE, [surcharge, surcharge])).toThrow(
      'Surcharge APJ dupliquée : communes',
    );
  });

  it('signale une erreur de chargement sans peupler le cache puis réussit après réessai', () => {
    http = configurerHttp();
    const metadata = TestBed.inject(ApjMetaService);
    let erreur: unknown;
    metadata.charger().subscribe({ error: (value) => (erreur = value) });
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(
        { status: 503, title: 'Service indisponible', detail: 'Registre indisponible.' },
        { status: 503, statusText: 'Service Unavailable' },
      );

    expect(erreur).toBeTruthy();
    expect(metadata.erreur()).toBe('Service indisponible — Registre indisponible.');
    expect(metadata.estChargee()).toBe(false);
    expect(metadata.trouver('communes')).toBeUndefined();
    expect(metadata.ressourcesListables()).toEqual([]);

    let charge = false;
    metadata.reessayer().subscribe(() => (charge = true));
    expect(metadata.erreur()).toBeNull();
    expect(metadata.chargementEnCours()).toBe(true);
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);

    expect(charge).toBe(true);
    expect(metadata.estChargee()).toBe(true);
    expect(metadata.erreur()).toBeNull();
    expect(metadata.trouver('communes')).toBeDefined();
  });

  it('refuse une réponse invalide et expose l’erreur sans peupler le cache', () => {
    http = configurerHttp();
    const metadata = TestBed.inject(ApjMetaService);
    let erreur: unknown;
    metadata.charger().subscribe({ error: (value) => (erreur = value) });
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush({ resources: {}, lookups: null });

    expect(erreur).toBeTruthy();
    expect(metadata.erreur()).toContain('Métadonnées APJ invalides');
    expect(metadata.estChargee()).toBe(false);
    expect(metadata.trouver('communes')).toBeUndefined();
  });

  it('ignore une réponse arrivée après réinitialisation du cache', () => {
    http = configurerHttp();
    const metadata = TestBed.inject(ApjMetaService);
    metadata.charger().subscribe();
    const ancienne = http.expectOne(
      (request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata',
    );
    metadata.reinitialiser();
    ancienne.flush(METADATA_BACKEND_FIXTURE);

    expect(metadata.estChargee()).toBe(false);
    expect(metadata.trouver('communes')).toBeUndefined();

    metadata.charger().subscribe();
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);
    expect(metadata.estChargee()).toBe(true);
  });
});

describe('APJ garde métadonnées et écran d’erreur', () => {
  let http: HttpTestingController;

  afterEach(() => http?.verify());

  it('redirige vers l’écran d’erreur quand le chargement échoue puis autorise après réessai', () => {
    http = configurerHttp();
    const router = TestBed.inject(Router);
    const executer = () =>
      TestBed.runInInjectionContext(() =>
        apjMetadataGuard(
          {} as ActivatedRouteSnapshot,
          { url: '/dashboard' } as RouterStateSnapshot,
        ),
      ) as Observable<boolean | UrlTree>;

    let resultat: boolean | UrlTree | undefined;
    executer().subscribe((value) => (resultat = value));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(
        { status: 500, title: 'Erreur serveur', detail: 'Metadata KO.' },
        { status: 500, statusText: 'Internal Server Error' },
      );

    expect(resultat).toBeInstanceOf(UrlTree);
    const url = router.serializeUrl(resultat as UrlTree);
    expect(url).toContain('/apj/erreur');
    expect(url).toContain('cause=metadata-indisponible');
    expect(url).toContain('returnUrl=%2Fdashboard');

    let resultat2: boolean | UrlTree | undefined;
    executer().subscribe((value) => (resultat2 = value));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);
    expect(resultat2).toBe(true);

    let resultat3: boolean | UrlTree | undefined;
    executer().subscribe((value) => (resultat3 = value));
    expect(resultat3).toBe(true);
    http.expectNone('/api/v1/apj/metadata');
  });

  it('affiche l’erreur, réessaie via le bouton « Réessayer » et revient à l’URL de retour', () => {
    const queryParams = convertToParamMap({
      cause: 'metadata-indisponible',
      returnUrl: '/dashboard',
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: of(queryParams),
            snapshot: { queryParamMap: queryParams },
          },
        },
        { provide: APJ_RESOURCE_REGISTRY, useValue: APJ_RESOURCES },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const metadata = TestBed.inject(ApjMetaService);
    metadata.charger().subscribe({ error: () => undefined });
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(
        { status: 503, title: 'Service indisponible', detail: 'Registre indisponible.' },
        { status: 503, statusText: 'Service Unavailable' },
      );

    const fixture = TestBed.createComponent(ApjRouteErrorComponent);
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;
    expect(racine.textContent).toContain('Page APJ indisponible');
    expect(racine.textContent).toContain(
      'Les métadonnées APJ n’ont pas pu être chargées',
    );
    expect(racine.querySelector('.detail')?.textContent).toContain(
      'Service indisponible — Registre indisponible.',
    );
    const bouton = racine.querySelector('button') as HTMLButtonElement;
    expect(bouton.textContent).toContain('Réessayer');
    expect(bouton.disabled).toBe(false);

    const router = TestBed.inject(Router);
    const navigation = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    bouton.click();
    fixture.detectChanges();
    expect(bouton.textContent).toContain('Chargement…');
    expect(bouton.disabled).toBe(true);

    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);
    fixture.detectChanges();
    expect(navigation).toHaveBeenCalledWith('/dashboard');
    expect(metadata.estChargee()).toBe(true);
    expect(racine.querySelector('.detail')).toBeNull();
    fixture.destroy();
  });

  it('refuse les capacités absentes ou désactivées avec le garde de ressource', () => {
    http = configurerHttp();
    const metadata = TestBed.inject(ApjMetaService);
    const copie = cloneFixture();
    copie.resources['logements'].capabilities.delete = false;
    copie.resources['communes'].capabilities.create = false;
    metadata.charger().subscribe();
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(copie);

    const router = TestBed.inject(Router);
    const guard = (resource: string, capability: string, id?: string) =>
      TestBed.runInInjectionContext(() =>
        apjResourceGuard(
          {
            data: {
              apjResource: resource,
              apjCapability: capability,
              apjRequiresId: id !== undefined,
            },
            paramMap: convertToParamMap({
              resource,
              ...(id !== undefined ? { id } : {}),
            }),
          } as unknown as ActivatedRouteSnapshot,
          { url: '/' } as RouterStateSnapshot,
        ),
      );

    expect(guard('logements', 'list')).toBe(true);
    expect(guard('logements', 'read', 'LOG001')).toBe(true);
    expect(guard('logements', 'create')).toBe(true);
    expect(guard('logements', 'update', 'LOG001')).toBe(true);
    const suppression = guard('logements', 'delete', 'LOG001');
    expect(suppression).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(suppression as UrlTree)).toContain('cause=action-interdite');
    expect(router.serializeUrl(suppression as UrlTree)).toContain('action=delete');

    const creation = guard('communes', 'create');
    expect(creation).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(creation as UrlTree)).toContain('action=create');

    for (const capability of ['list', 'read', 'create', 'update', 'delete']) {
      const refus = guard(
        'acte-personne',
        capability,
        capability === 'read' || capability === 'update' || capability === 'delete'
          ? 'AP001'
          : undefined,
      );
      expect(refus).toBeInstanceOf(UrlTree);
      expect(router.serializeUrl(refus as UrlTree)).toContain('cause=action-interdite');
    }
  });

  it('ne charge pas les métadonnées avant authentification puis une seule fois après session', () => {
    http = configurerHttp();
    const router = TestBed.inject(Router);
    const executer = (stateUrl = '/dashboard') =>
      TestBed.runInInjectionContext(() =>
        apjProtectedGuard(
          {} as ActivatedRouteSnapshot,
          { url: stateUrl } as RouterStateSnapshot,
        ),
      ) as Observable<boolean | UrlTree>;

    let resultat: boolean | UrlTree | undefined;
    executer().subscribe((value) => (resultat = value));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/auth/me')
      .flush(
        { status: 401, title: 'Non authentifié', detail: 'Session absente.' },
        { status: 401, statusText: 'Unauthorized' },
      );
    expect(resultat).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(resultat as UrlTree)).toContain('/login');
    http.expectNone('/api/v1/apj/metadata');

    let resultat2: boolean | UrlTree | undefined;
    executer('/apj/communes').subscribe((value) => (resultat2 = value));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/auth/me')
      .flush(utilisateur('1', 'admin'));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);
    expect(resultat2).toBe(true);

    let resultat3: boolean | UrlTree | undefined;
    executer('/carte').subscribe((value) => (resultat3 = value));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/auth/me')
      .flush(utilisateur('1', 'admin'));
    expect(resultat3).toBe(true);
    http.expectNone('/api/v1/apj/metadata');
  });

  it('redirige vers l’écran metadata après authentification si le chargement échoue', () => {
    http = configurerHttp();
    const router = TestBed.inject(Router);
    let resultat: boolean | UrlTree | undefined;
    (
      TestBed.runInInjectionContext(() =>
        apjProtectedGuard(
          {} as ActivatedRouteSnapshot,
          { url: '/dashboard' } as RouterStateSnapshot,
        ),
      ) as Observable<boolean | UrlTree>
    ).subscribe((value) => (resultat = value));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/auth/me')
      .flush(utilisateur('1', 'admin'));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(
        { status: 503, title: 'Service indisponible', detail: 'Registre indisponible.' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    expect(resultat).toBeInstanceOf(UrlTree);
    const url = router.serializeUrl(resultat as UrlTree);
    expect(url).toContain('/apj/erreur');
    expect(url).toContain('cause=metadata-indisponible');
    expect(url).toContain('returnUrl=%2Fdashboard');
  });

  it('séquence authentification, métadonnées puis capacité sur une route APJ', () => {
    http = configurerHttp();
    const router = TestBed.inject(Router);
    const copie = cloneFixture();
    copie.resources['logements'].capabilities.delete = false;
    const route = {
      data: { apjResource: 'logements', apjCapability: 'delete', apjRequiresId: true },
      paramMap: convertToParamMap({ resource: 'logements', id: 'LOG001' }),
    } as unknown as ActivatedRouteSnapshot;
    const executer = () =>
      TestBed.runInInjectionContext(() =>
        apjProtectedResourceGuard(
          route,
          { url: '/apj/logements/LOG001/modifier' } as RouterStateSnapshot,
        ),
      ) as Observable<boolean | UrlTree>;

    let resultat: boolean | UrlTree | undefined;
    executer().subscribe((value) => (resultat = value));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/auth/me')
      .flush(
        { status: 401, title: 'Non authentifié', detail: 'Session absente.' },
        { status: 401, statusText: 'Unauthorized' },
      );
    expect(resultat).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(resultat as UrlTree)).toContain('/login');
    http.expectNone('/api/v1/apj/metadata');

    let resultat2: boolean | UrlTree | undefined;
    executer().subscribe((value) => (resultat2 = value));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/auth/me')
      .flush(utilisateur('1', 'admin'));
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(copie);
    expect(resultat2).toBeInstanceOf(UrlTree);
    const url = router.serializeUrl(resultat2 as UrlTree);
    expect(url).toContain('cause=action-interdite');
    expect(url).toContain('action=delete');
  });
});

describe('APJ caches et authentification', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    http = configurerHttp();
  });

  afterEach(() => http.verify());

  function rechercherCommune(
    lookups: ApjLookupService,
    label: string,
  ): unknown {
    let items: unknown;
    const terme = label.slice(0, 2);
    vi.useFakeTimers();
    try {
      lookups
        .rechercher(
          {
            resource: 'communes',
            valueField: 'id',
            labelField: 'nom',
            searchFields: ['nom'],
            minChars: 2,
            debounceMs: 0,
          },
          terme,
        )
        .subscribe((value) => (items = value));
      vi.advanceTimersByTime(1);
      http
        .expectOne(`/api/v1/apj/lookups/communes?q=${terme}&limit=20`)
        .flush({ items: [{ value: 'C1', label }] });
    } finally {
      vi.useRealTimers();
    }
    return items;
  }

  it('vide les caches de métadonnées et de lookups à la connexion, la déconnexion et au changement d’identité', () => {
    const auth = TestBed.inject(AuthService);
    const metadata = TestBed.inject(ApjMetaService);
    const lookups = TestBed.inject(ApjLookupService);

    const chargerMetadata = () => {
      metadata.charger().subscribe();
      http
        .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
        .flush(METADATA_BACKEND_FIXTURE);
    };

    chargerMetadata();
    expect(rechercherCommune(lookups, 'Ancien')).toEqual([
      { value: 'C1', label: 'Ancien' },
    ]);

    auth.connecter('admin', 'test').subscribe();
    http.expectOne('/api/v1/auth/login').flush(utilisateur('1', 'admin'));
    expect(metadata.estChargee()).toBe(false);
    expect(metadata.trouver('communes')).toBeUndefined();
    expect(rechercherCommune(lookups, 'Nouveau')).toEqual([
      { value: 'C1', label: 'Nouveau' },
    ]);

    chargerMetadata();
    expect(rechercherCommune(lookups, 'Encore')).toEqual([
      { value: 'C1', label: 'Encore' },
    ]);
    auth.deconnecter().subscribe();
    http.expectOne('/api/v1/auth/logout').flush(null);
    expect(auth.utilisateur()).toBeNull();
    expect(metadata.estChargee()).toBe(false);
    expect(metadata.trouver('communes')).toBeUndefined();
    expect(rechercherCommune(lookups, 'Après déconnexion')).toEqual([
      { value: 'C1', label: 'Après déconnexion' },
    ]);

    auth.connecter('admin', 'test').subscribe();
    http.expectOne('/api/v1/auth/login').flush(utilisateur('1', 'admin'));
    chargerMetadata();
    auth.verifierSession().subscribe();
    http.expectOne('/api/v1/auth/me').flush(utilisateur('1', 'admin'));
    expect(metadata.estChargee()).toBe(true);

    auth.verifierSession().subscribe();
    http.expectOne('/api/v1/auth/me').flush(utilisateur('2', 'autre'));
    expect(metadata.estChargee()).toBe(false);
    expect(metadata.trouver('communes')).toBeUndefined();
  });
});
