import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { TypeActePageComponent } from './type-acte-page.component';
import { ApjFormulaireComponent } from '../../core/apj/components';
import { ResourceMeta } from '../../core/apj/models';
import { APJ_RESOURCE_REGISTRY, ApjMetaService, ApjResourceService } from '../../core/apj/services';
import { APJ_RESOURCES } from '../../app.config';
import { METADATA_BACKEND_FIXTURE } from '../../core/apj/apj-metadata.fixture';

const TYPE_NAISSANCE = {
  id: 'NAISSANCE',
  nom: 'Acte de naissance',
  operation: 'NAISSANCE',
  prix: 5000,
  dureevaliditemois: null,
  personnesmin: 1,
  personnesmax: 1,
  ageminimum: null,
  ciblepossible: 0,
};

const TYPE_CERTIFICATION = {
  id: 'CERTIFICATION',
  nom: 'Certification',
  operation: 'CERTIFICATION',
  prix: 2000,
  dureevaliditemois: null,
  personnesmin: 1,
  personnesmax: null,
  ageminimum: null,
  ciblepossible: 0,
};

function configurer(id?: string): void {
  TestBed.configureTestingModule({
    imports: [TypeActePageComponent],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            paramMap: convertToParamMap(id ? { id } : {}),
          },
        },
      },
      { provide: APJ_RESOURCE_REGISTRY, useValue: APJ_RESOURCES },
    ],
  });
}

function chargerMetadata(http: HttpTestingController): void {
  const metadata = TestBed.inject(ApjMetaService);
  metadata.charger().subscribe();
  http
    .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
    .flush(METADATA_BACKEND_FIXTURE);
}

function repondreTypes(http: HttpTestingController, rows: readonly object[]): void {
  http
    .expectOne(
      (request) =>
        request.method === 'GET' &&
        request.url === '/api/v1/apj/types-actes' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '200',
    )
    .flush({ rows, page: 1, pageSize: 200, total: rows.length });
}

describe('ApjResourceService — action métier avec corps', () => {
  let http: HttpTestingController;
  let service: ApjResourceService;
  const ressource = {
    name: 'types-actes',
    endpoint: '/apj/types-actes',
  } as ResourceMeta;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ApjResourceService);
  });

  afterEach(() => http.verify());

  it('appelle l’action de collection en création et d’élément en modification', () => {
    let creation: unknown;
    service
      .executerAction<Record<string, unknown>>(ressource, 'enregistrer', { parent: {} })
      .subscribe((reponse) => (creation = reponse));
    const requeteCreation = http.expectOne('/api/v1/apj/types-actes/actions/enregistrer');
    expect(requeteCreation.request.method).toBe('POST');
    expect(requeteCreation.request.body).toEqual({ parent: {} });
    requeteCreation.flush({ parent: { id: 'TEST' } });
    expect(creation).toEqual({ parent: { id: 'TEST' } });

    let modification: unknown;
    service
      .executerAction(ressource, 'enregistrer', { parent: {} }, 'TYA/1')
      .subscribe((reponse) => (modification = reponse));
    const requeteModification = http.expectOne(
      '/api/v1/apj/types-actes/TYA%2F1/actions/enregistrer',
    );
    expect(requeteModification.request.method).toBe('POST');
    requeteModification.flush({ parent: { id: 'TYA/1' } });
    expect(modification).toEqual({ parent: { id: 'TYA/1' } });
  });

  it('convertit une erreur d’action en ApiProblem', () => {
    let problem: unknown;
    service
      .executerAction(ressource, 'enregistrer', {})
      .subscribe({ error: (erreur) => (problem = erreur) });
    const requete = http.expectOne('/api/v1/apj/types-actes/actions/enregistrer');
    requete.flush(
      {
        status: 400,
        title: 'Validation échouée',
        errors: { 'parent.nom': ['Nom invalide.'] },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(problem).toEqual({
      status: 400,
      title: 'Validation échouée',
      detail: undefined,
      errors: { 'parent.nom': ['Nom invalide.'] },
    });
  });
});

describe('TypeActePageComponent — création', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    configurer();
    http = TestBed.inject(HttpTestingController);
    chargerMetadata(http);
  });

  afterEach(() => http.verify());

  it('charge les types, configure les champs et actes nécessaires puis crée via l’action', () => {
    const fixture = TestBed.createComponent(TypeActePageComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.chargement()).toBe(true);

    repondreTypes(http, [TYPE_NAISSANCE, TYPE_CERTIFICATION]);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component.chargement()).toBe(false);
    expect(component.pret()).toBe(true);
    expect(component.optionsNecessaires().map((type) => type.id)).toEqual([
      'NAISSANCE',
      'CERTIFICATION',
    ]);
    expect(component.optionsChamps().map((option) => option.value)).toEqual([
      'dateevenement',
      'idlogement',
      'idacteprecedent',
      'idactecible',
      'designation',
    ]);

    const formulaire = fixture.debugElement
      .query(By.directive(ApjFormulaireComponent))
      .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
    expect(formulaire.form.controls['personnesmin'].value).toBe(1);
    formulaire.changer('id', 'TEST');
    formulaire.changer('nom', 'Type de test');
    formulaire.changer('operation', 'NAISSANCE');
    formulaire.changer('prix', 1500);

    component.ajouterChamp();
    component.modifierNomChamp(0, 'designation');
    component.modifierObligatoireChamp(0, 1);
    component.ajouterChamp();
    component.modifierNomChamp(1, 'dateevenement');
    component.ajouterNecessaire();
    component.modifierNecessaire(0, 'CERTIFICATION');
    fixture.detectChanges();

    const router = TestBed.inject(Router);
    const navigation = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    component.soumettre();

    const requete = http.expectOne(
      (request) =>
        request.method === 'POST' &&
        request.url === '/api/v1/apj/types-actes/actions/enregistrer',
    );
    expect(requete.request.body).toMatchObject({
      parent: {
        id: 'TEST',
        nom: 'Type de test',
        operation: 'NAISSANCE',
        prix: 1500,
        personnesmin: 1,
      },
      champs: [
        { nomchamp: 'designation', obligatoire: 1 },
        { nomchamp: 'dateevenement', obligatoire: 0 },
      ],
      necessaires: [{ idtyperequis: 'CERTIFICATION' }],
    });
    requete.flush({
      parent: { ...TYPE_NAISSANCE, id: 'TEST', nom: 'Type de test' },
      champs: [
        { id: 'C1', idtypeacte: 'TEST', nomchamp: 'designation', obligatoire: 1 },
        { id: 'C2', idtypeacte: 'TEST', nomchamp: 'dateevenement', obligatoire: 0 },
      ],
      necessaires: [
        { id: 'N1', idtypemere: 'TEST', idtyperequis: 'CERTIFICATION' },
      ],
    });
    expect(navigation).toHaveBeenCalledWith(['/apj/types-actes', 'TEST']);
    fixture.destroy();
  });

  it('bloque l’envoi si une ligne enfant est incomplète ou dupliquée', () => {
    const fixture = TestBed.createComponent(TypeActePageComponent);
    fixture.detectChanges();
    repondreTypes(http, [TYPE_NAISSANCE, TYPE_CERTIFICATION]);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.ajouterChamp();
    component.modifierNomChamp(0, 'designation');
    component.ajouterChamp();
    component.modifierNomChamp(1, 'designation');
    component.ajouterNecessaire();
    const formulaire = fixture.debugElement
      .query(By.directive(ApjFormulaireComponent))
      .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
    formulaire.changer('id', 'TEST');
    formulaire.changer('nom', 'Type de test');
    formulaire.changer('operation', 'NAISSANCE');
    component.soumettre();

    http.expectNone('/api/v1/apj/types-actes/actions/enregistrer');
    expect(component.lignesChamps()[0].erreurs).toContain(
      'Ce champ est déjà configuré pour ce type d’acte.',
    );
    expect(component.lignesChamps()[1].erreurs).toContain(
      'Ce champ est déjà configuré pour ce type d’acte.',
    );
    expect(component.lignesNecessaires()[0].erreurs).toContain(
      'Choisissez un type d’acte requis.',
    );
    fixture.destroy();
  });
});

describe('TypeActePageComponent — modification et erreurs serveur', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    configurer('NAISSANCE');
    http = TestBed.inject(HttpTestingController);
    chargerMetadata(http);
  });

  afterEach(() => http.verify());

  function chargerModification(): {
    fixture: ComponentFixture<TypeActePageComponent>;
    component: TypeActePageComponent;
  } {
    const fixture = TestBed.createComponent(TypeActePageComponent);
    fixture.detectChanges();
    http
      .expectOne((request) => request.url === '/api/v1/apj/types-actes/NAISSANCE')
      .flush(TYPE_NAISSANCE);
    http
      .expectOne(
        (request) =>
          request.url === '/api/v1/apj/types-actes-champs' &&
          request.params.get('idtypeacte') === 'NAISSANCE',
      )
      .flush({
        rows: [
          { id: 'C1', idtypeacte: 'NAISSANCE', nomchamp: 'designation', obligatoire: 1 },
        ],
        page: 1,
        pageSize: 200,
        total: 1,
      });
    http
      .expectOne(
        (request) =>
          request.url === '/api/v1/apj/types-actes-necessaires' &&
          request.params.get('idtypemere') === 'NAISSANCE',
      )
      .flush({
        rows: [{ id: 'N1', idtypemere: 'NAISSANCE', idtyperequis: 'CERTIFICATION' }],
        page: 1,
        pageSize: 200,
        total: 1,
      });
    repondreTypes(http, [TYPE_NAISSANCE, TYPE_CERTIFICATION]);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance };
  }

  it('charge le parent et les collections, puis remplace les enfants en modification', () => {
    const { fixture, component } = chargerModification();
    expect(component.pret()).toBe(true);
    expect(component.champsParent().find((champ) => champ.name === 'id')).toMatchObject({
      readonly: true,
      submit: false,
    });
    expect(component.lignesChamps().map((ligne) => ligne.nomchamp)).toEqual(['designation']);
    expect(component.lignesNecessaires().map((ligne) => ligne.idtyperequis)).toEqual([
      'CERTIFICATION',
    ]);

    component.supprimerChamp(0);
    component.ajouterChamp();
    component.modifierNomChamp(0, 'idactecible');
    component.modifierObligatoireChamp(0, 1);
    component.supprimerNecessaire(0);
    component.ajouterNecessaire();
    component.modifierNecessaire(0, 'CERTIFICATION');
    component.ajouterNecessaire();
    component.modifierNecessaire(1, 'DECES');
    fixture.detectChanges();

    const formulaire = fixture.debugElement
      .query(By.directive(ApjFormulaireComponent))
      .componentInstance as ApjFormulaireComponent<Record<string, unknown>>;
    expect(formulaire.form.controls['id'].disabled).toBe(true);
    formulaire.changer('nom', 'Naissance modifiée');
    fixture.detectChanges();

    const router = TestBed.inject(Router);
    const navigation = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    component.soumettre();

    const requete = http.expectOne(
      (request) =>
        request.method === 'POST' &&
        request.url === '/api/v1/apj/types-actes/NAISSANCE/actions/enregistrer',
    );
    expect(requete.request.body.parent).not.toHaveProperty('id');
    expect(requete.request.body.parent).toMatchObject({
      nom: 'Naissance modifiée',
      operation: 'NAISSANCE',
    });
    expect(requete.request.body.champs).toEqual([
      { nomchamp: 'idactecible', obligatoire: 1 },
    ]);
    expect(requete.request.body.necessaires).toEqual([
      { idtyperequis: 'CERTIFICATION' },
      { idtyperequis: 'DECES' },
    ]);
    requete.flush({
      parent: { ...TYPE_NAISSANCE, nom: 'Naissance modifiée' },
      champs: [
        { id: 'C3', idtypeacte: 'NAISSANCE', nomchamp: 'idactecible', obligatoire: 1 },
      ],
      necessaires: [
        { id: 'N2', idtypemere: 'NAISSANCE', idtyperequis: 'CERTIFICATION' },
        { id: 'N3', idtypemere: 'NAISSANCE', idtyperequis: 'DECES' },
      ],
    });
    expect(navigation).toHaveBeenCalledWith(['/apj/types-actes', 'NAISSANCE']);
    fixture.destroy();
  });

  it('répartit les erreurs serveur indexées vers le parent, les lignes et le global', () => {
    const { fixture, component } = chargerModification();
    component.soumettre();
    const requete = http.expectOne(
      (request) =>
        request.method === 'POST' &&
        request.url === '/api/v1/apj/types-actes/NAISSANCE/actions/enregistrer',
    );
    requete.flush(
      {
        status: 400,
        title: 'Validation échouée',
        detail: 'Des champs sont invalides.',
        errors: {
          'parent.nom': ['Nom refusé par le serveur.'],
          'champs[0].nomchamp': ['Champ déjà configuré.'],
          'necessaires[0].idtyperequis': ['Dépendance cyclique.'],
          inconnu: ['Erreur inconnue.'],
        },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(component.erreursParent()).toEqual({
      nom: ['Nom refusé par le serveur.'],
    });
    expect(component.lignesChamps()[0].erreurs).toEqual(['Champ déjà configuré.']);
    expect(component.lignesNecessaires()[0].erreurs).toEqual(['Dépendance cyclique.']);
    expect(component.erreursGlobales()).toEqual(['Erreur inconnue.']);
    const texte = fixture.debugElement.nativeElement.textContent as string;
    expect(texte).toContain('Nom refusé par le serveur.');
    expect(texte).toContain('Champ déjà configuré.');
    expect(texte).toContain('Dépendance cyclique.');
    expect(texte).toContain('Erreur inconnue.');
    fixture.destroy();
  });
});
