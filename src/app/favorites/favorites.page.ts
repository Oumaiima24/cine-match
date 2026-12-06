
import {
  ChangeDetectorRef,
  Component,
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { FavoritesService } from './favorites.service';
import { Movie, movies } from '../films/movie-catalog';
import { MovieService } from '../films/movie.service';

@Component({
  selector: 'app-favorites-page',
  standalone: true,
  imports: [
    IonContent,
    IonIcon,
    RouterLink,
  ],
  templateUrl: './favorites.page.html',
  styleUrl: './favorites.page.scss',
})
export class FavoritesPage {

  // Liste des films favoris
  favoriteMovies: Movie[] = [];

  // Film utilisé comme arrière-plan
  featuredFilm: Movie = movies[0];

  // États de la page
  isLoading = true;
  errorMessage = '';

  constructor(
    private favoritesService: FavoritesService,
    private movieService: MovieService,
    private cdr: ChangeDetectorRef
  ) {}

  // Initialisation de la page
  async ionViewWillEnter(): Promise<void> {
    await this.loadFavorites();
  }

  // Charger les films favoris depuis Firebase
  async loadFavorites(): Promise<void> {

    this.isLoading = true;
    this.errorMessage = '';

    this.cdr.detectChanges();

    try {
      const [favoriteIds, catalog] = await Promise.all([
        this.favoritesService.getFavoriteIds(),
        this.movieService.getMovies(),
      ]);
      this.favoriteMovies = catalog.filter(movie => favoriteIds.includes(movie.id));

    } catch (error) {

      console.error(
        '[Favorites Page] Erreur de chargement :',
        error
      );

      this.errorMessage =
        'Impossible de charger tes favoris. Réessaie.';

    } finally {

      this.isLoading = false;

      // Actualiser l'interface
      this.cdr.detectChanges();

      console.log(
        '[Favorites Page] Chargement terminé :',
        this.isLoading
      );
    }
  }

  // Retirer un film de la liste des favoris
  async removeFavorite(movieId: string): Promise<void> {

    try {
      await this.favoritesService.removeFavorite(movieId);

      // Mettre à jour la liste affichée
      this.favoriteMovies = this.favoriteMovies.filter(
        movie => movie.id !== movieId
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




