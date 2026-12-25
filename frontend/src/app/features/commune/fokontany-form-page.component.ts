import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ApjPageInsertComponent } from '../../core/apj';
import { FokontanyDto } from './commune-api.models';
import { fokontanyMeta } from './fokontany.meta';

@Component({
  selector: 'commune-fokontany-form-page',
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
})
export class FokontanyFormPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id'))), {
    initialValue: this.route.snapshot.paramMap.get('id'),
  });
  readonly resource = fokontanyMeta;

  enregistrer(fokontany: FokontanyDto): void {
    const id = typeof fokontany.id === 'string' && fokontany.id ? fokontany.id : this.id();
    void this.router.navigate(id ? ['/commune/fokontany', id] : ['/commune/fokontany']);
  }

  annuler(): void {
    void this.router.navigate(
      this.id() ? ['/commune/fokontany', this.id()] : ['/commune/fokontany'],
    );
  }
}
