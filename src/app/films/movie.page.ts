
import {
  ChangeDetectorRef,
  Component,
  Input,
} from '@angular/core';

import { Router, RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import type { Movie } from './movie-catalog';
import { MovieService } from './movie.service';
import { FavoritesService } from '../favorites/favorites.service';
import { AuthService } from '../auth/auth.service';

@Component({
  host: { class: 'films-page' },
  imports: [IonContent, IonIcon, RouterLink],
  templateUrl: './movie.page.html',
  styleUrl: './films.scss',
})
export class MoviePage {
  movie: Movie | undefined;

  loading = true;
  loadError = false;
  isAdmin = false;
  deleting = false;
  deleteError = '';

  isFavorite = false;
  isFavoriteLoading = false;
  isUpdatingFavorite = false;
  favoriteMessage = '';

  private movieId = '';
  private requestNumber = 0;

  constructor(
    private movieService: MovieService,
    private favoritesService: FavoritesService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  // L’identifiant de la route correspond à celui du document Firestore.
  @Input() set id(movieId: string) {
    this.movieId = movieId;

    // Réinitialiser les états lors du changement de film
    this.movie = undefined;
    this.isFavorite = false;
    this.favoriteMessage = '';
    this.isFavoriteLoading = false;
  }

  ionViewWillEnter(): void {
    void this.loadMovie();
  }

  // Charger les informations du film depuis Firestore
  async loadMovie(): Promise<void> {
    const request = ++this.requestNumber;
    const movieId = this.movieId;

    this.loading = true;
    this.loadError = false;
    this.isAdmin = false;
    this.deleteError = '';

    try {
      const [movie, isAdmin] = await Promise.all([
        this.movieService.getMovie(movieId),
        this.checkAdmin().catch(() => false),
      ]);

      // Éviter d'afficher un ancien film si la route a changé
      if (request !== this.requestNumber) return;

      this.movie = movie;
      this.isAdmin = isAdmin;

      if (movie) {
        await this.loadFavoriteState(movieId, request);
      }

    } catch (error) {
      console.error('Erreur lors du chargement du film :', error);

      if (request === this.requestNumber) {
        this.loadError = true;
      }

    } finally {
      if (request === this.requestNumber) {
        this.loading = false;
        this.cdr.detectChanges();
      }
    }
  }

  private async checkAdmin(): Promise<boolean> {
    const user = await this.authService.getCurrentUser();
    return !!user && this.authService.isActiveAdmin(user.uid);
  }

  async deleteMovie(): Promise<void> {
    const movie = this.movie;
    if (!movie || !this.isAdmin || this.deleting) return;
    if (!window.confirm(`Supprimer définitivement « ${movie.title} » du catalogue ?`)) return;

    this.deleting = true;
    this.deleteError = '';
    try {
      if (!(await this.checkAdmin())) {
        this.isAdmin = false;
        this.deleteError = 'La suppression est réservée aux administrateurs actifs.';
        return;
      }
      await this.movieService.deleteMovie(movie.id);
      if (this.movie?.id === movie.id) {
        this.movie = undefined;
        await this.router.navigate(['/films'], { replaceUrl: true });
      }
    } catch {
      this.deleteError = 'Impossible de supprimer ce film. Vérifie ta connexion et tes droits administrateur.';
    } finally {
      this.deleting = false;
      this.cdr.markForCheck();
    }
  }

  // Vérifier si le film appartient aux favoris
  async loadFavoriteState(
    movieId: string,
    request: number
  ): Promise<void> {
    this.isFavoriteLoading = true;
    this.cdr.detectChanges();

    try {
      const favoriteIds = await this.favoritesService.getFavoriteIds();

      if (request === this.requestNumber && this.movieId === movieId) {
        this.isFavorite = favoriteIds.includes(movieId);
      }

    } catch (error) {
      console.error('Erreur lors du chargement des favoris :', error);

    } finally {
      if (request === this.requestNumber && this.movieId === movieId) {
        this.isFavoriteLoading = false;
        this.cdr.detectChanges();
      }
    }
  }

  // Ajouter ou retirer le film des favoris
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


