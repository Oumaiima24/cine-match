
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
  standalone: true,
  imports: [
    IonContent,
    IonIcon,
    RouterLink,
  ],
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
      console.log('========== FAVORITES DEBUG ==========');

      // Vérifier les IDs présents dans le catalogue
      console.log(
        'CATALOGUE - IDs disponibles :',
        movies.map(movie => movie.id)
      );

      // Récupérer les favoris depuis Firebase
      const favoriteIds =
        await this.favoritesService.getFavoriteIds();

      console.log(
        'FAVORITES DEBUG - IDs reçus :',
        favoriteIds
      );

      // Vérifier les IDs qui ne correspondent à aucun film
      const unknownIds = favoriteIds.filter(
        id => !movies.some(movie => movie.id === id)
      );

      console.log(
        'FAVORITES DEBUG - IDs inconnus :',
        unknownIds
      );

      // Associer les IDs aux films du catalogue
      const foundMovies = movies.filter(movie =>
        favoriteIds.includes(movie.id)
      );

      this.favoriteMovies = [...foundMovies];

      console.log(
        'FAVORITES DEBUG - Films trouvés :',
        this.favoriteMovies.map(movie => ({
          id: movie.id,
          title: movie.title,
        }))
      );

      console.log(
        'FAVORITES DEBUG - Nombre de films :',
        this.favoriteMovies.length
      );

      console.log('========== FIN DEBUG ==========');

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




