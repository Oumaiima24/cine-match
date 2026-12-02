
import {
  ChangeDetectorRef,
  Component,
  OnInit,
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { FavoritesService } from './favorites.service';
import { Movie, movies } from '../films/movie-catalog';

@Component({
  selector: 'app-favorites-page',
  imports: [IonContent, IonIcon, RouterLink],
  templateUrl: './favorites.page.html',
  styleUrl: './favorites.page.scss',
})
export class FavoritesPage implements OnInit {

  // Liste des films favoris
  favoriteMovies: Movie[] = [];

  // Film utilisé comme arrière-plan
  featuredFilm: Movie = movies[0];

  // États de la page
  isLoading = true;
  errorMessage = '';

  constructor(
    private favoritesService: FavoritesService,
    private cdr: ChangeDetectorRef
  ) {}

  // Initialisation de la page
  async ngOnInit(): Promise<void> {
    await this.loadFavorites();
  }

  // Charger les films favoris depuis Firebase
  async loadFavorites(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    this.cdr.detectChanges();

    try {
      const favoriteIds =
        await this.favoritesService.getFavoriteIds();

      this.favoriteMovies = movies.filter((movie) =>
        favoriteIds.includes(movie.id)
      );

      console.log(
        '[Favorites Page] Films affichés :',
        this.favoriteMovies
      );

    } catch (error) {
      console.error(
        '[Favorites Page] Erreur de chargement :',
        error
      );

      this.errorMessage =
        'Impossible de charger tes favoris. Réessaie.';

    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();

      console.log(
        '[Favorites Page] isLoading =',
        this.isLoading
      );
    }
  }

  // Retirer un film de la liste des favoris
  async removeFavorite(movieId: string): Promise<void> {
    try {
      await this.favoritesService.removeFavorite(movieId);

      this.favoriteMovies = this.favoriteMovies.filter(
        (movie) => movie.id !== movieId
      );

      this.cdr.detectChanges();

      console.log(
        '[Favorites Page] Film supprimé :',
        movieId
      );

    } catch (error) {
      console.error(
        '[Favorites Page] Erreur de suppression :',
        error
      );

      this.errorMessage =
        'Impossible de retirer ce film des favoris.';

      this.cdr.detectChanges();
    }
  }
}



