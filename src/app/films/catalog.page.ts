
import { ChangeDetectorRef, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { Movie, movies } from './movie-catalog';

import {
  PlaylistService,
  type Playlist
} from '../playlists/playlist.service';

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

@Component({
  host: { class: 'films-page' },
  imports: [IonContent, IonIcon, RouterLink],
  templateUrl: './catalog.page.html',
  styleUrl: './films.scss',
})
export class CatalogPage {

  // Films du catalogue
  movies: Movie[] = [];

  // Films mis en avant dans le carrousel
  featuredMovies: Movie[] = [];
  cardOffsets: number[] = [];

  // Genres disponibles
  genres: string[] = [];

  // États du catalogue
  selectedFeatureIndex = 0;
  searchText = '';
  selectedGenre: string | null = null;
  visibleMovies: Movie[] = [];

  loading = true;
  loadError = false;
  private loadingInProgress = false;

  // États de la fenêtre des playlists
  playlistModalOpen = false;
  selectedMovieForPlaylist: Movie | null = null;
  playlists: Playlist[] = [];
  selectedPlaylistId: string | null = null;

  loadingPlaylists = false;
  addingToPlaylist = false;

  playlistMessage = '';
  playlistError = false;

  constructor(
    private playlistService: PlaylistService,
    private changeDetector: ChangeDetectorRef
  ) {}

  // Film actuellement mis en avant
  get featured(): Movie | undefined {
    return this.featuredMovies[this.selectedFeatureIndex];
  }

  // Retirer le focus du lien avant navigation
  blurLink(event: MouseEvent): void {
    const link = event.currentTarget;

    if (link instanceof HTMLElement) {
      link.blur();
    }
  }

  // Calculer l'index du film dans le carrousel
  getFeaturedIndex(offset: number): number {
    const count = this.featuredMovies.length;

    if (count === 0) {
      return 0;
    }

    return (
      this.selectedFeatureIndex + offset + count
    ) % count;
  }

  // Sélectionner un film à mettre en avant
  selectFeatured(index: number): void {
    this.selectedFeatureIndex = index;
  }

  // Charger les films à chaque entrée dans la page
  ionViewWillEnter(): void {
    void this.loadMovies();
  }

  // Charger les films depuis le catalogue local
  async loadMovies(): Promise<void> {
    if (this.loadingInProgress) return;

    this.loadingInProgress = true;
    this.loading = true;
    this.loadError = false;

    try {
      const previousFeatureId = this.featured?.id;

      // Utiliser le catalogue local movie-catalog.ts
      this.movies = [...movies];

      // Préparer le carrousel
      this.featuredMovies = this.movies.slice(0, 5);

      const firstOffset = -Math.floor(
        (this.featuredMovies.length - 1) / 2
      );

      this.cardOffsets = this.featuredMovies.map(
        (_, index) => firstOffset + index
      );

      const previousIndex = this.featuredMovies.findIndex(
        movie => movie.id === previousFeatureId
      );

      this.selectedFeatureIndex = Math.max(0, previousIndex);

      // Générer les genres
      this.genres = [
        ...new Set(
          this.movies.flatMap(movie => movie.genres)
        )
      ].sort((a, b) => a.localeCompare(b, 'fr'));

      if (
        this.selectedGenre &&
        !this.genres.includes(this.selectedGenre)
      ) {
        this.selectedGenre = null;
      }

      this.filterMovies();

    } catch (error) {
      console.error(
        'Erreur lors du chargement du catalogue :',
        error
      );

      this.loadError = true;

    } finally {
      this.loadingInProgress = false;
      this.loading = false;
      this.changeDetector.markForCheck();
    }
  }

  // Rechercher un film
  search(text: string): void {
    this.searchText = text;
    this.filterMovies();
  }

  // Filtrer par genre
  selectGenre(genre: string | null): void {
    this.selectedGenre = genre;
    this.filterMovies();
  }

  // Réinitialiser les filtres
  resetFilters(): void {
    this.searchText = '';
    this.selectedGenre = null;
    this.filterMovies();
  }

  // Appliquer les filtres
  private filterMovies(): void {
    const words = normalizeText(
      this.searchText.trim()
    ).split(/\s+/);

    const genre = this.selectedGenre;

    this.visibleMovies = this.movies.filter(movie => {
      const matchesGenre =
        genre === null || movie.genres.includes(genre);

      const movieText = normalizeText(
        [
          movie.title,
          movie.year,
          ...movie.cast,
          ...movie.genres
        ].join(' ')
      );

      const matchesSearch = words.every(word =>
        movieText.includes(word)
      );

      return matchesGenre && matchesSearch;
    });
  }

  // =====================================
  // GESTION DE LA FENÊTRE PLAYLIST
  // =====================================

  // Ouvrir la fenêtre
  async openPlaylistModal(movie: Movie): Promise<void> {
    if (this.playlistModalOpen) return;

    this.selectedMovieForPlaylist = movie;
    this.playlistModalOpen = true;

    this.selectedPlaylistId = null;
    this.playlists = [];

    this.playlistMessage = '';
    this.playlistError = false;
    this.loadingPlaylists = true;

    this.changeDetector.detectChanges();

    try {
      this.playlists =
        await this.playlistService.getPlaylists();

    } catch (error) {
      console.error(
        'Erreur lors du chargement des playlists :',
        error
      );

      this.playlistMessage =
        'Impossible de charger tes playlists.';

      this.playlistError = true;

    } finally {
      this.loadingPlaylists = false;
      this.changeDetector.markForCheck();
    }
  }

  // Sélectionner une playlist
  selectPlaylist(playlistId: string): void {
    if (
      this.addingToPlaylist ||
      this.playlistMessage
    ) {
      return;
    }

    this.selectedPlaylistId = playlistId;
  }

  // Ajouter le film à la playlist choisie
  async confirmAddToPlaylist(): Promise<void> {
    if (
      !this.selectedMovieForPlaylist ||
      !this.selectedPlaylistId ||
      this.addingToPlaylist
    ) {
      return;
    }

    const selectedPlaylist = this.playlists.find(
      playlist => playlist.id === this.selectedPlaylistId
    );

    if (!selectedPlaylist) {
      this.playlistMessage =
        'Cette playlist est introuvable.';

      this.playlistError = true;
      return;
    }

    if (
      selectedPlaylist.movieIds.includes(
        this.selectedMovieForPlaylist.id
      )
    ) {
      this.playlistMessage =
        'Ce film est déjà présent dans cette playlist.';

      this.playlistError = true;
      return;
    }

    this.addingToPlaylist = true;
    this.playlistMessage = '';
    this.playlistError = false;

    try {
      await this.playlistService.addMovieToPlaylist(
        this.selectedPlaylistId,
        this.selectedMovieForPlaylist.id
      );

      this.playlistMessage =
        'Film ajouté à ta playlist avec succès !';

      selectedPlaylist.movieIds = [
        ...selectedPlaylist.movieIds,
        this.selectedMovieForPlaylist.id
      ];

    } catch (error) {
      console.error(
        'Erreur lors de l’ajout du film :',
        error
      );

      this.playlistMessage =
        'Impossible d’ajouter ce film. Réessaie.';

      this.playlistError = true;

    } finally {
      this.addingToPlaylist = false;
      this.changeDetector.markForCheck();
    }
  }

  // Fermer la fenêtre
  closePlaylistModal(): void {
    if (this.addingToPlaylist) return;

    this.playlistModalOpen = false;
    this.selectedMovieForPlaylist = null;
    this.selectedPlaylistId = null;

    this.playlistMessage = '';
    this.playlistError = false;
    this.playlists = [];
  }
}
