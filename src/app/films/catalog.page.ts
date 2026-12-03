
import { ChangeDetectorRef, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import type { Movie } from './movie-catalog';
import { MovieService } from './movie.service';

function normalizeText(text: string): string {
  // « Timothée » et « timothee » donnent le même résultat.
  return text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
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
  cardOffsets: number[] = [];

  // Liste des genres disponibles
  genres: string[] = [];

  // États du catalogue
  selectedFeatureIndex = 0;
  searchText = '';
  selectedGenre: string | null = null;
  visibleMovies: Movie[] = [];
  loading = true;
  loadError = false;

  constructor(
    private movieService: MovieService,
    private changeDetector: ChangeDetectorRef
  ) {}

  // Film actuellement mis en avant
  get featured(): Movie | undefined {
    return this.featuredMovies[this.selectedFeatureIndex];
  }

  // Retirer le focus du lien avant la navigation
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

    return (this.selectedFeatureIndex + offset + count) % count;
  }

  // Sélectionner un film à mettre en avant
  selectFeatured(index: number): void {
    this.selectedFeatureIndex = index;
  }

  // Charger les films depuis Firestore à chaque entrée dans la page
  ionViewWillEnter(): void {
    void this.loadMovies();
  }

  async loadMovies(): Promise<void> {
    if (this.loadingInProgress) return;

    this.loadingInProgress = true;
    this.loading = true;
    this.loadError = false;

    try {
      // Garder le film sélectionné si le catalogue est actualisé
      const previousFeatureId = this.featured?.id;

      this.movies = await this.movieService.getMovies();

      // Préparer les films du carrousel
      this.featuredMovies = this.movies.slice(0, 5);

      const firstOffset = -Math.floor(
        (this.featuredMovies.length - 1) / 2
      );

      this.cardOffsets = this.featuredMovies.map(
        (_, index) => firstOffset + index
      );

      const previousIndex = this.featuredMovies.findIndex(
        (movie) => movie.id === previousFeatureId
      );

      this.selectedFeatureIndex = Math.max(0, previousIndex);

      // Générer la liste des genres disponibles
      this.genres = [
        ...new Set(this.movies.flatMap((movie) => movie.genres))
      ].sort((a, b) => a.localeCompare(b, 'fr'));

      // Réinitialiser le genre s'il n'existe plus
      if (this.selectedGenre && !this.genres.includes(this.selectedGenre)) {
        this.selectedGenre = null;
      }

      // Actualiser les films visibles
      this.filterMovies();

    } catch (error) {
      console.error('Erreur lors du chargement du catalogue :', error);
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

  // Réinitialiser les filtres et la recherche
  resetFilters(): void {
    this.searchText = '';
    this.selectedGenre = null;
    this.visibleMovies = this.movies;
  }

  // Appliquer les filtres et la recherche
  private filterMovies(): void {
    const words = normalizeText(this.searchText.trim()).split(/\s+/);
    const genre = this.selectedGenre;

    this.visibleMovies = this.movies.filter((movie) => {
      const matchesGenre =
        genre === null || movie.genres.includes(genre);

      const movieText = normalizeText(
        [movie.title, movie.year, ...movie.cast, ...movie.genres].join(' ')
      );

      const matchesSearch = words.every((word) =>
        movieText.includes(word)
      );

      return matchesGenre && matchesSearch;
    });
  }
}


