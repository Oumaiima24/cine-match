
import { ChangeDetectorRef, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { addIcons } from 'ionicons';
import {
  filmOutline,
  heart,
  heartOutline,
  arrowForwardOutline,
  arrowBackOutline,
  searchOutline,
  listOutline,
} from 'ionicons/icons';

import type { Movie } from './movie-catalog';
import { MovieService } from './movie.service';

import {
  PlaylistService,
  type Playlist,
} from '../playlists/playlist.service';

import { FavoritesService } from '../favorites/favorites.service';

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

  // Films chargés depuis Firestore
  private movies: Movie[] = [];
  private loadingInProgress = false;

  // Films mis en avant dans le carrousel
  featuredMovies: Movie[] = [];
  private previousFeatureIndex = 0;
  private touchStart: Touch | undefined;
  featureDirection = 1;

  // Genres disponibles
  genres: string[] = [];

  // États du catalogue
  selectedFeatureIndex = 0;
  searchText = '';
  selectedGenre: string | null = null;
  visibleMovies: Movie[] = [];
  loading = true;
  loadError = false;

  // Gestion des favoris
  favoriteIds = new Set<string>();
  favoriteLoading = new Set<string>();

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
    private movieService: MovieService,
    private playlistService: PlaylistService,
    private favoritesService: FavoritesService,
    private changeDetector: ChangeDetectorRef
  ) {
    addIcons({
      filmOutline,
      heart,
      heartOutline,
      arrowForwardOutline,
      arrowBackOutline,
      searchOutline,
      listOutline,
    });
  }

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

  getCardOffset(index: number, selected = this.selectedFeatureIndex): number {
    const count = this.featuredMovies.length;
    const leftSlots = Math.floor((count - 1) / 2);
    return (index - selected + leftSlots + count) % count - leftSlots;
  }

  wrapsAround(index: number): boolean {
    return Math.abs(this.getCardOffset(index) - this.getCardOffset(index, this.previousFeatureIndex))
      > Math.floor(this.featuredMovies.length / 2);
  }

  selectFeatured(index: number): void {
    if (index === this.selectedFeatureIndex || !this.featuredMovies[index]) return;
    this.featureDirection = Math.sign(this.getCardOffset(index));
    this.previousFeatureIndex = this.selectedFeatureIndex;
    this.selectedFeatureIndex = index;
  }

  activateSideCard(event: Event, index: number): void {
    if (index === this.selectedFeatureIndex) return;
    event.preventDefault();
    this.selectFeatured(index);
  }

  startSwipe(event: TouchEvent): void {
    this.touchStart = event.touches.length === 1 ? event.touches[0] : undefined;
  }

  endSwipe(event: TouchEvent): void {
    const start = this.touchStart;
    this.touchStart = undefined;
    if (!start || this.featuredMovies.length < 2) return;

    const end = Array.from(event.changedTouches).find(touch => touch.identifier === start.identifier);
    if (!end) return;
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.3) return;

    if (event.cancelable) event.preventDefault();
    this.selectFeatured(this.getFeaturedIndex(dx < 0 ? 1 : -1));
  }

  // =====================================
  // CHARGEMENT DU CATALOGUE
  // =====================================

  async ionViewWillEnter(): Promise<void> {
    await Promise.all([
      this.loadMovies(),
      this.loadFavorites(),
    ]);

    this.changeDetector.markForCheck();
  }

  async loadMovies(): Promise<void> {
    if (this.loadingInProgress) return;

    this.loadingInProgress = true;
    this.loading = true;
    this.loadError = false;

    try {
      const previousFeatureId = this.featured?.id;

      this.movies = await this.movieService.getMovies();

      // Préparer le carrousel
      this.featuredMovies = this.movies.slice(0, 5);

      const previousIndex = this.featuredMovies.findIndex(
        movie => movie.id === previousFeatureId
      );

      this.selectedFeatureIndex = Math.max(0, previousIndex);
      this.previousFeatureIndex = this.selectedFeatureIndex;

      // Générer les genres
      this.genres = [
        ...new Set(
          this.movies.flatMap(movie => movie.genres)
        ),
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

  // =====================================
  // GESTION DES FAVORIS
  // =====================================

  async loadFavorites(): Promise<void> {
    try {
      const ids = await this.favoritesService.getFavoriteIds();

      this.favoriteIds = new Set(ids);

    } catch (error) {
      console.error(
        '[Catalog] Erreur lors du chargement des favoris :',
        error
      );

      this.favoriteIds = new Set<string>();

    } finally {
      this.changeDetector.markForCheck();
    }
  }

  // Vérifier si un film est favori
  isFavorite(movieId: string): boolean {
    return this.favoriteIds.has(movieId);
  }

  // Ajouter ou retirer un favori
  async toggleFavorite(
    movie: Movie,
    event: MouseEvent
  ): Promise<void> {

    event.preventDefault();
    event.stopPropagation();

    if (this.favoriteLoading.has(movie.id)) {
      return;
    }

    const wasFavorite = this.favoriteIds.has(movie.id);

    this.favoriteLoading.add(movie.id);
    this.changeDetector.markForCheck();

    try {
      if (wasFavorite) {
        await this.favoritesService.removeFavorite(movie.id);
        this.favoriteIds.delete(movie.id);

      } else {
        await this.favoritesService.addFavorite(movie.id);
        this.favoriteIds.add(movie.id);
      }

    } catch (error) {
      console.error(
        '[Catalog] Erreur lors de la modification des favoris :',
        error
      );

    } finally {
      this.favoriteLoading.delete(movie.id);
      this.changeDetector.markForCheck();
    }
  }

  // =====================================
  // RECHERCHE ET FILTRES
  // =====================================

  search(text: string): void {
    this.searchText = text;
    this.filterMovies();
  }

  selectGenre(genre: string | null): void {
    this.selectedGenre = genre;
    this.filterMovies();
  }

  resetFilters(): void {
    this.searchText = '';
    this.selectedGenre = null;
    this.visibleMovies = this.movies;
  }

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
          ...movie.genres,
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
        this.selectedMovieForPlaylist.id,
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
