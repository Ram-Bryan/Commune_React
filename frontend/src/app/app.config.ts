import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withViewTransitions } from '@angular/router';

import { csrfInterceptor } from './core/api/csrf.interceptor';
import { globalLoadingInterceptor } from './core/api/global-loading.interceptor';
import { APJ_RESOURCE_REGISTRY } from './core/apj/services';
import { routes } from './app.routes';
import { acteSurcharge } from './features/commune/acte.meta';
import { actePersonneSurcharge } from './features/commune/acte-personne.meta';
import { communeSurcharge } from './features/commune/commune.meta';
import { fokontanySurcharge } from './features/commune/fokontany.meta';
import { logementSurcharge } from './features/commune/logement.meta';
import { mariageSurcharge } from './features/commune/mariage.meta';
import { personneSurcharge } from './features/commune/personne.meta';
import { residenceSurcharge } from './features/commune/residence.meta';
import { sexeSurcharge } from './features/commune/sexe.meta';
import { typeActeChampSurcharge } from './features/commune/type-acte-champ.meta';
import { typeActeNecessaireSurcharge } from './features/commune/type-acte-necessaire.meta';
import { typeActeSurcharge } from './features/commune/type-acte.meta';
import {
  bonCommandeFournisseurLigneSurcharge,
  bonCommandeFournisseurSurcharge,
} from './features/achat/bon-commande-fournisseur.meta';
import {
  bonLivraisonFournisseurLigneSurcharge,
  bonLivraisonFournisseurSurcharge,
} from './features/achat/bon-livraison-fournisseur.meta';
import {
  demandeAchatLigneSurcharge,
  demandeAchatSurcharge,
} from './features/achat/demande-achat.meta';
import {
  factureFournisseurLigneSurcharge,
  factureFournisseurSurcharge,
} from './features/achat/facture-fournisseur.meta';
import { clientSurcharge } from './features/referentiel/client.meta';
import { fournisseurSurcharge } from './features/referentiel/fournisseur.meta';
import { magasinSurcharge } from './features/referentiel/magasin.meta';
import { produitSurcharge } from './features/referentiel/produit.meta';
import { referentielsAchatVenteSurcharges } from './features/referentiel/referentiels-achat-vente.meta';
import { etatStockSurcharges } from './features/stock/etat-stock.meta';
import {
  mvtStockLigneSurcharge,
  mvtStockSurcharge,
} from './features/stock/mvt-stock.meta';
import {
  stockEngageLigneSurcharge,
  stockEngageSurcharge,
} from './features/stock/stock-engage.meta';
import {
  transfertStockLigneSurcharge,
  transfertStockSurcharge,
} from './features/stock/transfert-stock.meta';
import {
  bonCommandeClientLigneSurcharge,
  bonCommandeClientSurcharge,
} from './features/vente/bon-commande-client.meta';
import {
  bonLivraisonClientLigneSurcharge,
  bonLivraisonClientSurcharge,
} from './features/vente/bon-livraison-client.meta';
import {
  venteLigneSurcharge,
  venteSurcharge,
} from './features/vente/vente.meta';

/**
 * Surcharges de présentation des ressources.
 * Le contrat technique (endpoints, champs, types, contraintes) vient du backend.
 * Les groupes du menu sont définis séparément dans `app-menu.ts`.
 */
export const APJ_RESOURCES = [
  communeSurcharge,
  fokontanySurcharge,
  logementSurcharge,
  acteSurcharge,
  actePersonneSurcharge,
  personneSurcharge,
  residenceSurcharge,
  mariageSurcharge,
  sexeSurcharge,
  typeActeSurcharge,
  typeActeChampSurcharge,
  typeActeNecessaireSurcharge,
  demandeAchatSurcharge,
  demandeAchatLigneSurcharge,
  bonCommandeFournisseurSurcharge,
  bonCommandeFournisseurLigneSurcharge,
  bonLivraisonFournisseurSurcharge,
  bonLivraisonFournisseurLigneSurcharge,
  factureFournisseurSurcharge,
  factureFournisseurLigneSurcharge,
  bonCommandeClientSurcharge,
  bonCommandeClientLigneSurcharge,
  venteSurcharge,
  venteLigneSurcharge,
  bonLivraisonClientSurcharge,
  bonLivraisonClientLigneSurcharge,
  mvtStockSurcharge,
  mvtStockLigneSurcharge,
  transfertStockSurcharge,
  transfertStockLigneSurcharge,
  stockEngageSurcharge,
  stockEngageLigneSurcharge,
  produitSurcharge,
  magasinSurcharge,
  clientSurcharge,
  fournisseurSurcharge,
  ...referentielsAchatVenteSurcharges,
  ...etatStockSurcharges,
] as const;

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withViewTransitions({ skipInitialTransition: true })),
    provideHttpClient(withInterceptors([globalLoadingInterceptor, csrfInterceptor])),
    {
      provide: APJ_RESOURCE_REGISTRY,
      useValue: APJ_RESOURCES,
    },
  ],
};
