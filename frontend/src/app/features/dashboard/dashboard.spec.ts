import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { DashboardPageComponent } from './dashboard-page.component';
import { DashboardResponse } from './dashboard.models';
import { DashboardService } from './dashboard.service';

const resultatDashboard: DashboardResponse = {
  libelle: 'Recettes',
  du: '2026-12-01',
  au: '2026-12-28',
  totalActes: 3,
  totalMontant: 15000,
  montantMoyen: 5000,
  nbVentes: 4,
  totalVentes: 80000,
  nbAchats: 2,
  totalAchats: 45000,
  nbLignesStock: 12,
  valeurStock: 230000,
  parJour: [{ jour: '2026-12-10', nb: 3, montant: 15000 }],
  parType: [{ idtypeacte: 'NAISSANCE', libelle: 'Naissance', nb: 3, montant: 15000 }],
  parCommune: [{
    idcommune: 'COM1',
    communelib: 'Commune 1',
    libelle: 'Commune 1',
    nb: 3,
    montant: 15000,
  }],
};

describe('DashboardService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('appelle le dashboard avec les dates ISO et l’ordre des communes', () => {
    let resultat: DashboardResponse | undefined;
    TestBed.inject(DashboardService)
      .charger('2026-12-01', '2026-12-28', 'ASC')
      .subscribe((value) => (resultat = value));

    const request = http.expectOne((req) =>
      req.method === 'GET'
      && req.url === '/api/v1/apj/dashboard'
      && req.params.get('du') === '2026-12-01'
      && req.params.get('au') === '2026-12-28'
      && req.params.get('ordre') === 'ASC',
    );
    request.flush(resultatDashboard);
    expect(resultat).toEqual(resultatDashboard);
  });

  it('convertit les erreurs HTTP de validation en ApiProblem', () => {
    let problem: unknown;
    TestBed.inject(DashboardService)
      .charger('2026-12-01', '2026-12-28', 'DESC')
      .subscribe({ error: (error: unknown) => (problem = error) });

    http.expectOne((req) =>
      req.url === '/api/v1/apj/dashboard'
      && req.params.get('du') === '2026-12-01'
      && req.params.get('au') === '2026-12-28'
      && req.params.get('ordre') === 'DESC',
    ).flush(
      {
        status: 400,
        title: 'Requête invalide',
        errors: { au: ['La date de fin est antérieure à la date de début.'] },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(problem).toMatchObject({
      status: 400,
      title: 'Requête invalide',
      errors: { au: ['La date de fin est antérieure à la date de début.'] },
    });
  });

  it('rejette une période invalide avec des erreurs par champ sans appeler l’API', () => {
    let problem: unknown;
    TestBed.inject(DashboardService)
      .charger('2026-02-30', '2026-02-31', 'INVALID' as 'DESC')
      .subscribe({ error: (error: unknown) => (problem = error) });

    expect(problem).toMatchObject({
      status: 400,
      errors: {
        du: expect.any(Array),
        au: expect.any(Array),
        ordre: expect.any(Array),
      },
    });
    http.expectNone('/api/v1/apj/dashboard');
  });
});

describe('DashboardPageComponent', () => {
  it('affiche le chargement puis les totaux et les trois ventilations', () => {
    const response = new Subject<DashboardResponse>();
    const service = { charger: vi.fn(() => response.asObservable()) };
    TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [{ provide: DashboardService, useValue: service }],
    });

    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button[type="submit"]')?.disabled).toBe(true);

    response.next(resultatDashboard);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('15 000 Ar');
    expect(text).toContain('80 000 Ar');
    expect(text).toContain('45 000 Ar');
    expect(text).toContain('230 000 Ar');
    expect(text).toContain('Nombre de ventes');
    expect(text).toContain('Nombre d’achats');
    expect(text).toContain('Lignes de stock');
    expect(text).toContain('Valeur du stock');
    expect(text).toContain('hors période');
    expect(text).toContain('Recettes par jour');
    expect(text).toContain('Recettes par type d’acte');
    expect(text).toContain('Classement des communes');
    expect(text).toContain('Commune 1');
    expect(fixture.nativeElement.querySelectorAll('.chart-column')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('[role="img"]')?.getAttribute('aria-label'))
      .toContain('Valeurs détaillées dans le tableau suivant');
    fixture.destroy();
  });

  it('limite le graphique aux sept derniers jours dans l’ordre chronologique', () => {
    TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [{ provide: DashboardService, useValue: { charger: () => of(resultatDashboard) } }],
    });
    const fixture = TestBed.createComponent(DashboardPageComponent);
    const jours = Array.from({ length: 9 }, (_, index) => ({
      jour: `2026-12-${String(index + 1).padStart(2, '0')}`,
      nb: 1,
      montant: index + 1,
    })).reverse();
    expect(fixture.componentInstance.derniersJours(jours).map((jour) => jour.jour)).toEqual([
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
    ]);
    fixture.destroy();
  });

  it('affiche un état vide quand la période ne contient aucun acte', () => {
    const empty: DashboardResponse = {
      ...resultatDashboard,
      totalActes: 0,
      totalMontant: 0,
      montantMoyen: 0,
      parJour: [],
      parType: [],
      parCommune: [],
    };
    TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [{ provide: DashboardService, useValue: { charger: () => of(empty) } }],
    });
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Aucun acte enregistré');
    fixture.destroy();
  });
});
