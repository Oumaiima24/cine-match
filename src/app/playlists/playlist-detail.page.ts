import {
  ChangeDetectorRef,
  Component,
} from '@angular/core';

import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { PlaylistService, Playlist } from './playlist.service';
import { Movie, movies } from '../films/movie-catalog';
import { MovieService } from '../films/movie.service';

@Component({
  selector: 'app-playlist-detail-page',
  standalone: true,
  imports: [
    IonContent,
    IonIcon,
    RouterLink,
  ],
  templateUrl: './playlist-detail.page.html',
  styleUrl: './playlist-detail.page.scss',
})
export class PlaylistDetailPage {

  // Informations de la playlist
  playlist: Playlist | null = null;

  // Films présents dans la playlist
  playlistMovies: Movie[] = [];

  // Film actuellement mis en avant
  activeMovie: Movie | undefined = movies[0];

  // Films affichés dans l'éventail du Hero
  fanMovies: Movie[] = [];

  // Films utilisés pour les fonds d'ambiance
  backdropMovies: Movie[] = movies[0] ? [movies[0]] : [];

  // États de la page
  isLoading = true;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private playlistService: PlaylistService,
    private movieService: MovieService,
    private cdr: ChangeDetectorRef
  ) {}

  // Nombre de genres différents
  get genresCount(): number {
    return new Set(
      this.playlistMovies.flatMap((movie) => movie.genres)
    ).size;
  }

  // Période couverte par les films
  get yearRange(): string {
    const years = this.playlistMovies
      .map((movie) => Number(movie.year))
      .filter((year) => Number.isFinite(year));

    if (years.length === 0) {
      return '—';
    }

    const min = Math.min(...years);
    const max = Math.max(...years);

    return min === max
      ? `${min}`
      : `${min}–${max}`;
  }

  // Position centrale de l'éventail
  get fanCenter(): number {
    return this.fanMovies.length
      ? (this.fanMovies.length - 1) / 2
      : 1;
  }

  // Changer le film mis en avant
  setActive(movie: Movie): void {
    this.activeMovie = movie;
  }

  // Retirer un film de la playlist
  async removeMovie(movie: Movie): Promise<void> {
    if (!this.playlist) {
    return;
  }

  const confirmed = window.confirm(
    `Retirer "${movie.title}" de cette playlist ?`
  );

   if (!confirmed) {
    return;
  }

  try {
    await this.playlistService.removeMovieFromPlaylist(
      this.playlist.id,
      movie.id
    );

    // Mettre à jour les données locales
    this.playlist.movieIds = this.playlist.movieIds.filter(
      (id) => id !== movie.id
    );

    this.playlistMovies = this.playlistMovies.filter(
      (item) => item.id !== movie.id
    );

    // Mettre à jour l'éventail des affiches
    this.fanMovies = this.playlistMovies.slice(0, 5);

    // Mettre à jour les images d'arrière-plan
    this.backdropMovies = this.playlistMovies.length > 0
      ? this.playlistMovies
      : (movies[0] ? [movies[0]] : []);

    // Si le film retiré était sélectionné, sélectionner le premier restant
    if (this.activeMovie?.id === movie.id) {
      this.activeMovie = this.playlistMovies[0] ?? movies[0];
    }

    this.cdr.detectChanges();

  } catch (error) {
    console.error('[Playlist Detail] Erreur lors du retrait :', error);
    window.alert('Impossible de retirer ce film. Réessaie.');
  }
  }

  async ionViewWillEnter(): Promise<void> {
    const playlistId = this.route.snapshot.paramMap.get('id');

    if (!playlistId) {
      this.errorMessage = 'Identifiant de playlist introuvable.';
      this.isLoading = false;
      return;
    }

    await this.loadPlaylist(playlistId);
  }

  // Charger la playlist depuis Firebase
  async loadPlaylist(playlistId: string): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    this.cdr.detectChanges();

    try {
      const [playlist, catalog] = await Promise.all([
        this.playlistService.getPlaylistById(playlistId),
        this.movieService.getMovies(),
      ]);
      this.playlist = playlist;
      const moviesById = new Map(catalog.map(movie => [movie.id, movie]));

      // Retrouver les films dans le catalogue
      this.playlistMovies = this.playlist.movieIds
        .map((movieId) =>
          moviesById.get(movieId)
        )
        .filter((movie): movie is Movie => movie !== undefined);

      // Préparer l'éventail (5 affiches maximum)
      this.fanMovies = this.playlistMovies.slice(0, 5);

      // Préparer les images d'arrière-plan
      this.backdropMovies = this.playlistMovies.length > 0
        ? this.playlistMovies
        : (movies[0] ? [movies[0]] : []);

      // Premier film sélectionné par défaut
      this.activeMovie = this.playlistMovies[0] ?? movies[0];

    } catch (error) {
      console.error('[Playlist Detail] Erreur :', error);

      this.errorMessage =
        'Impossible de charger cette playlist. Elle est peut-être introuvable.';

    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}