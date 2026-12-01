import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import type { Movie } from './movie-catalog';
import { MovieService } from './movie.service';

@Component({
  host: { class: 'films-page' },
  imports: [IonContent, IonIcon, RouterLink],
  templateUrl: './movie.page.html',
})
export class MoviePage {
  movie: Movie | undefined;
  loading = true;
  loadError = false;
  private movieId = '';
  private requestNumber = 0;

  constructor(private movieService: MovieService, private changeDetector: ChangeDetectorRef) {}

  // L’identifiant de la route correspond à celui du document Firestore.
  @Input() set id(movieId: string) {
    this.movieId = movieId;
    void this.loadMovie();
  }

  async loadMovie(): Promise<void> {
    const request = ++this.requestNumber;
    this.loading = true;
    this.loadError = false;
    this.movie = undefined;

    try {
      const movie = await this.movieService.getMovie(this.movieId);
      if (request === this.requestNumber) this.movie = movie;
    } catch {
      if (request === this.requestNumber) this.loadError = true;
    } finally {
      if (request === this.requestNumber) {
        this.loading = false;
        this.changeDetector.markForCheck();
      }
    }
  }
}
