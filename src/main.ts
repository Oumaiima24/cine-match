
import { bootstrapApplication } from '@angular/platform-browser';

import {
  RouteReuseStrategy,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
  PreloadAllModules,
} from '@angular/router';

import {
  IonicRouteStrategy,
  provideIonicAngular,
} from '@ionic/angular';

import { defineCustomElements } from '@ionic/pwa-elements/loader';

import { addIcons } from 'ionicons';

import {
  arrowBackOutline,
  arrowForwardOutline,
  filmOutline,
  searchOutline,
  heart,
  heartOutline,
  heartDislikeOutline,
  alertCircleOutline,
  sparklesOutline,
} from 'ionicons/icons';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';

// Initialisation des composants PWA Ionic
defineCustomElements(window);

// Enregistrement des icônes utilisées dans l'application
addIcons({
  arrowBackOutline,
  arrowForwardOutline,
  filmOutline,
  searchOutline,
  heart,
  heartOutline,
  heartDislikeOutline,
  alertCircleOutline,
  sparklesOutline,
});

// Démarrage de l'application Angular
bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular(),
    provideRouter(
      routes,
      withPreloading(PreloadAllModules),
      withComponentInputBinding()
    ),
  ],
});


