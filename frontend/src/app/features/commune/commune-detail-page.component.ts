import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ApjPageConsulteComponent } from '../../core/apj';
import { communeMeta } from './commune.meta';

@Component({
  selector: 'commune-detail-page',
  standalone: true,
  imports: [ApjPageConsulteComponent, RouterLink],
  template: `
    <apj-page-consulte [resource]="resource" [id]="id()" />
    <p class="api-note"><a routerLink="/commune/communes">Retour à la liste</a></p>
  `,
  styles: [
    `
      .api-note {
        max-width: 72rem;
        margin: 0 auto 2rem;
        padding: 0 1.25rem;
        color: #64748b;
        font-size: 0.9rem;
      }
      .api-error {
        color: #991b1b;
      }
      .api-note a {
        color: #1d4ed8;
      }
    `,
  ],
})
export class CommuneDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('id') ?? '',
  });
  readonly resource = communeMeta;
}
