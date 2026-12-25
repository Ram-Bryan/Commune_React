import { Component } from '@angular/core';
import { ApjPageRechercheComponent } from '../../core/apj';
import { fokontanyMeta } from './fokontany.meta';

@Component({
  selector: 'commune-fokontany-page',
  standalone: true,
  imports: [ApjPageRechercheComponent],
  template: ` <apj-page-recherche [resource]="resource" cleLigne="id" /> `,
})
export class FokontanyPageComponent {
  readonly resource = fokontanyMeta;
}
