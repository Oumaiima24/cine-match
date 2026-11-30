import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import { featuredBackdrop, movies } from './movie-catalog';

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
  readonly featured = movies[0];
  readonly backdrop = featuredBackdrop;
  readonly genres = [...new Set(movies.flatMap((movie) => movie.genres))].sort((a, b) => a.localeCompare(b, 'fr'));
  searchText = '';
  selectedGenre: string | null = null;
  visibleMovies = movies;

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
    this.visibleMovies = movies;
  }

  private filterMovies(): void {
    const words = normalizeText(this.searchText.trim()).split(/\s+/);
    const genre = this.selectedGenre;

    this.visibleMovies = movies.filter((movie) => {
      const matchesGenre = genre === null || movie.genres.includes(genre);
      const movieText = normalizeText([movie.title, movie.year, ...movie.cast, ...movie.genres].join(' '));
      const matchesSearch = words.every((word) => movieText.includes(word));

      return matchesGenre && matchesSearch;
    });
  }
}
