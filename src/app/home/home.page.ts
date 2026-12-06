
import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import {
  IonContent,
  IonIcon,
} from '@ionic/angular';

import { addIcons } from 'ionicons';

import {
  filmOutline,
  heartOutline,
  arrowForwardOutline,
  arrowBackOutline,
  peopleOutline,
  sparklesOutline,
} from 'ionicons/icons';

import { AuthService } from '../auth/auth.service';
import { Movie, movies } from '../films/movie-catalog';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  imports: [IonContent, IonIcon, RouterLink],
})
export class HomePage {

  // Film utilisé dans la présentation principale
  featuredFilm: Movie = movies[0];

  constructor(
    private authService: AuthService,
    private router: Router
  ) {

    // Enregistrer les icônes Ionic utilisées sur la page
    addIcons({
      filmOutline,
      heartOutline,
      arrowForwardOutline,
      arrowBackOutline,
      peopleOutline,
      sparklesOutline,
    });
  }

  // Retirer le focus avant de quitter la page
  blurLink(event: MouseEvent): void {
    const element = event.currentTarget;

    if (element instanceof HTMLElement) {
      element.blur();
    }
  }

  // Accéder au profil
  goToProfile(event: MouseEvent): void {
    this.blurLink(event);
    this.router.navigate(['/profile']);
  }

  // Déconnexion de l'utilisateur
  async onLogout(event: MouseEvent): Promise<void> {
    this.blurLink(event);

    try {
      await this.authService.logout();
      await this.router.navigate(['/login']);
    } catch (error) {
      console.error(
        '[Home Page] Erreur lors de la déconnexion :',
        error
      );
    }
  }
}
