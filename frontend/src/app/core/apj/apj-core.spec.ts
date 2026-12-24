import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApjActionBarComponent } from './components/apj-action-bar.component';
import { ApjFormulaireComponent } from './components/apj-formulaire.component';
import { ApjPageRechercheComponent } from './components/apj-page-recherche.component';
import { ActionMeta, ChampVue, ResourceMeta } from './models';
import { ApjActionService, ApjResourceService } from './services';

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

const champsFormulaire: readonly ChampVue[] = [
  { name: 'id', visible: false, submit: false },
  { name: 'nom', required: true },
  { name: 'population' },
  { name: 'dateCreation' },
  { name: 'active' },
];

describe('APJ core', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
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
});
