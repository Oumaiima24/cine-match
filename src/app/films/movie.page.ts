import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import { Movie, movies } from './movie-catalog';

@Component({
  host: { class: 'films-page' },
  imports: [IonContent, IonIcon, RouterLink],
  templateUrl: './movie.page.html',
  styleUrl: './films.scss',
})
export class MoviePage {
  movie: Movie | undefined;

  // Angular transmet l’identifiant de la route /films/:id à cette propriété.
  @Input() set id(movieId: string) {
    this.movie = movies.find((film) => film.id === movieId);
  }
}
