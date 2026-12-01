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
})
export class CatalogPage {
  private movies: Movie[] = [];
  private loadingInProgress = false;
  featuredMovies: Movie[] = [];
  cardOffsets: number[] = [];
  genres: string[] = [];
  selectedFeatureIndex = 0;
  searchText = '';
  selectedGenre: string | null = null;
  visibleMovies: Movie[] = [];
  loading = true;
  loadError = false;

  constructor(private movieService: MovieService, private changeDetector: ChangeDetectorRef) {}

  get featured(): Movie | undefined {
    return this.featuredMovies[this.selectedFeatureIndex];
  }

  getFeaturedIndex(offset: number): number {
    const count = this.featuredMovies.length;
    return (this.selectedFeatureIndex + offset + count) % count;
  }

  selectFeatured(index: number): void {
    this.selectedFeatureIndex = index;
  }

  ionViewWillEnter(): void {
    void this.loadMovies();
  }

  async loadMovies(): Promise<void> {
    if (this.loadingInProgress) return;
    this.loadingInProgress = true;
    this.loading = true;
    this.loadError = false;

    try {
      const previousFeatureId = this.featured?.id;
      this.movies = await this.movieService.getMovies();
      this.featuredMovies = this.movies.slice(0, 5);
      const firstOffset = -Math.floor((this.featuredMovies.length - 1) / 2);
      this.cardOffsets = this.featuredMovies.map((_, index) => firstOffset + index);
      this.selectedFeatureIndex = Math.max(0, this.featuredMovies.findIndex((movie) => movie.id === previousFeatureId));
      this.genres = [...new Set(this.movies.flatMap((movie) => movie.genres))].sort((a, b) => a.localeCompare(b, 'fr'));

      if (this.selectedGenre && !this.genres.includes(this.selectedGenre)) {
        this.selectedGenre = null;
      }
      this.filterMovies();
    } catch {
      this.loadError = true;
    } finally {
      this.loadingInProgress = false;
      this.loading = false;
      this.changeDetector.markForCheck();
    }
  }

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
    const words = normalizeText(this.searchText.trim()).split(/\s+/);
    const genre = this.selectedGenre;

    this.visibleMovies = this.movies.filter((movie) => {
      const matchesGenre = genre === null || movie.genres.includes(genre);
      const movieText = normalizeText([movie.title, movie.year, ...movie.cast, ...movie.genres].join(' '));
      const matchesSearch = words.every((word) => movieText.includes(word));

      return matchesGenre && matchesSearch;
    });
  }
}
