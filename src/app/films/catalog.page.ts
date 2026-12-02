
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import { movies } from './movie-catalog';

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

  // Films mis en avant dans le carrousel
  readonly featuredMovies = movies.slice(0, 5);
  readonly cardOffsets = [-2, -1, 0, 1, 2];

  // Liste des genres disponibles
  readonly genres = [
    ...new Set(movies.flatMap((movie) => movie.genres))
  ].sort((a, b) => a.localeCompare(b, 'fr'));

  // États du catalogue
  selectedFeatureIndex = 0;
  searchText = '';
  selectedGenre: string | null = null;
  visibleMovies = movies;

  // Film actuellement mis en avant
  get featured() {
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
    return (this.selectedFeatureIndex + offset + count) % count;
  }

  // Sélectionner un film à mettre en avant
  selectFeatured(index: number): void {
    this.selectedFeatureIndex = index;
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
    this.visibleMovies = movies;
  }

  // Appliquer les filtres et la recherche
  private filterMovies(): void {
    const words = normalizeText(this.searchText.trim()).split(/\s+/);
    const genre = this.selectedGenre;

    this.visibleMovies = movies.filter((movie) => {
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

