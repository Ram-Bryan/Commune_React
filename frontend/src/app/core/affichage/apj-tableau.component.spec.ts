import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApjTableauComponent } from './apj-tableau.component';

describe('ApjTableauComponent', () => {
  it('n’affiche le message vide qu’une fois le chargement terminé', () => {
    TestBed.configureTestingModule({
      imports: [ApjTableauComponent],
      providers: [provideRouter([])],
    });

    const fixture = TestBed.createComponent(ApjTableauComponent);
    fixture.componentRef.setInput('page', { rows: [], page: 1, pageSize: 25, total: 0 });
    fixture.componentRef.setInput('colonnes', [{ key: 'id', label: 'Identifiant' }]);
    fixture.componentRef.setInput('chargement', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Aucun résultat.');

    fixture.componentRef.setInput('chargement', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aucun résultat.');
  });
});
