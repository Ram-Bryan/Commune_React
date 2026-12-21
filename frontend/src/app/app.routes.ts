import { Routes } from '@angular/router';
import { CommunesPageComponent } from './features/commune/communes-page.component';
import { CommuneFormPageComponent } from './features/commune/commune-form-page.component';
import { CommuneDetailPageComponent } from './features/commune/commune-detail-page.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'commune/communes' },
  { path: 'commune/communes', component: CommunesPageComponent },
  { path: 'commune/communes/nouvelle', component: CommuneFormPageComponent },
  { path: 'commune/communes/:id/modifier', component: CommuneFormPageComponent },
  { path: 'commune/communes/:id', component: CommuneDetailPageComponent },
  { path: '**', redirectTo: 'commune/communes' },
];
