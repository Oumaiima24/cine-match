
import {
  ChangeDetectorRef,
  Component,
  Input,
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { Movie, movies } from './movie-catalog';
import { FavoritesService } from '../favorites/favorites.service';

@Component({
  host: { class: 'films-page' },
  imports: [IonContent, IonIcon, RouterLink],
  templateUrl: './movie.page.html',
  styleUrl: './films.scss',
})
export class MoviePage {
  movie: Movie | undefined;

  isFavorite = false;
  isFavoriteLoading = false;
  isUpdatingFavorite = false;
  favoriteMessage = '';

  private currentMovieId = '';

  constructor(
    private favoritesService: FavoritesService,
    private cdr: ChangeDetectorRef
  ) {}

  @Input() set id(movieId: string) {
    this.movie = movies.find((film) => film.id === movieId);
    this.currentMovieId = movieId;

    this.isFavorite = false;
    this.favoriteMessage = '';

    if (this.movie) {
      void this.loadFavoriteState(movieId);
    }
  }

  async loadFavoriteState(movieId: string): Promise<void> {
    this.isFavoriteLoading = true;
    this.cdr.detectChanges();

    try {
      const favoriteIds = await this.favoritesService.getFavoriteIds();

      if (this.currentMovieId === movieId) {
        this.isFavorite = favoriteIds.includes(movieId);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des favoris :', error);
    } finally {
      if (this.currentMovieId === movieId) {
        this.isFavoriteLoading = false;
        this.cdr.detectChanges();
      }
    }
  }

  async toggleFavorite(): Promise<void> {
    const movieId = this.movie?.id;

    if (
      !movieId ||
      this.isUpdatingFavorite ||
      this.isFavoriteLoading
    ) {
      return;
    }

    this.isUpdatingFavorite = true;
    this.favoriteMessage = '';
    this.cdr.detectChanges();

    try {
      if (this.isFavorite) {
        await this.favoritesService.removeFavorite(movieId);
        this.isFavorite = false;
        this.favoriteMessage = 'Film retiré de tes favoris.';
      } else {
        await this.favoritesService.addFavorite(movieId);
        this.isFavorite = true;
        this.favoriteMessage = 'Film ajouté à tes favoris !';
      }
    } catch (error) {
      console.error('Erreur lors de la mise à jour des favoris :', error);

      this.favoriteMessage =
        error instanceof Error && error.message === 'NOT_AUTHENTICATED'
          ? 'Connecte-toi pour gérer tes favoris.'
          : 'Une erreur est survenue. Réessaie.';
    } finally {
      this.isUpdatingFavorite = false;
      this.cdr.detectChanges();
    }
  }
}

