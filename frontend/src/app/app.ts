import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommuneLoadingBarComponent } from './core/affichage/commune-loading-bar.component';
import { AppearanceService } from './core/appearance/appearance.service';
import { GlobalLoadingService } from './core/api/global-loading.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommuneLoadingBarComponent],
  templateUrl: './app.html',
})
export class App {
  readonly apparence = inject(AppearanceService);
  readonly chargement = inject(GlobalLoadingService);
}
