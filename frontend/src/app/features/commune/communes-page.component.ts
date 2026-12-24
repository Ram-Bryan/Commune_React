import { Component } from '@angular/core';
import { ApjPageRechercheComponent } from '../../core/apj';
import { communeMeta } from './commune.meta';

@Component({
  selector: 'commune-communes-page',
  standalone: true,
  imports: [ApjPageRechercheComponent],
  template: ` <apj-page-recherche [resource]="resource" cleLigne="id" /> `,
})
export class CommunesPageComponent {
  readonly resource = communeMeta;
}
