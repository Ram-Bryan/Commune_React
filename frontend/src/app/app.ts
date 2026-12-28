import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommuneLoadingBarComponent } from './core/affichage/commune-loading-bar.component';
import { GlobalLoadingService } from './core/api/global-loading.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommuneLoadingBarComponent],
  templateUrl: './app.html',
})
export class App {
  readonly chargement = inject(GlobalLoadingService);
}
