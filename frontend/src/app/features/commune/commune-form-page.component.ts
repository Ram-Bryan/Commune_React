import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ApjPageInsertComponent } from '../../core/apj';
import { CommuneDto } from './commune-api.models';
import { communeMeta } from './commune.meta';

@Component({
  selector: 'commune-form-page',
  standalone: true,
  imports: [ApjPageInsertComponent],
  template: `
    <apj-page-insert
      [resource]="resource"
      [id]="id()"
      (sauvegarde)="enregistrer($event)"
      (annuler)="annuler()"
    />
  `,
  styles: [
    `
      .api-note {
        max-width: 72rem;
        margin: 2rem auto;
        padding: 0 1.25rem;
        color: #64748b;
        font-size: 0.9rem;
      }
    `,
  ],
})
export class CommuneFormPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id'))), {
    initialValue: this.route.snapshot.paramMap.get('id'),
  });
  readonly resource = communeMeta;

  enregistrer(commune: CommuneDto): void {
    const id = typeof commune.id === 'string' && commune.id ? commune.id : this.id();
    void this.router.navigate(id ? ['/commune/communes', id] : ['/commune/communes']);
  }

  annuler(): void {
    void this.router.navigate(this.id() ? ['/commune/communes', this.id()] : ['/commune/communes']);
  }
}
