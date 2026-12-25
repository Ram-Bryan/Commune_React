import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ApjPageConsulteComponent } from '../../core/apj';
import { fokontanyMeta } from './fokontany.meta';

@Component({
  selector: 'commune-fokontany-detail-page',
  standalone: true,
  imports: [ApjPageConsulteComponent],
  template: ` <apj-page-consulte [resource]="resource" [id]="id()" /> `,
})
export class FokontanyDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('id') ?? '',
  });
  readonly resource = fokontanyMeta;
}
