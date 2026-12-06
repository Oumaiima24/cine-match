import { ChangeDetectorRef, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import { MovieService } from '../films/movie.service';

function emptyForm() {
  return {
    title: '', year: null as number | null, minutes: null as number | null,
    director: '', genres: '', cast: '', synopsis: '', poster: '',
  };
}

function readList(text: string): string[] {
  return [...new Set(text.split(',').map((item) => item.trim()).filter(Boolean))];
}

function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

@Component({
  imports: [FormsModule, RouterLink, IonContent, IonIcon],
  templateUrl: './add-movie.page.html',
})
export class AddMoviePage {
  form = emptyForm();
  saving = false;
  loading = false;
  movieId: string | null = null;
  loadError = '';
  errorMessage = '';

  constructor(
    private movies: MovieService,
    private router: Router,
    private route: ActivatedRoute,
    private changeDetector: ChangeDetectorRef,
  ) {}

  async ionViewWillEnter(): Promise<void> {
    this.movieId = this.route.snapshot.paramMap.get('id');
    this.form = emptyForm();
    this.errorMessage = '';
    this.loadError = '';
    if (!this.movieId) return;

    this.loading = true;
    try {
      const movie = await this.movies.getMovie(this.movieId);
      if (!movie) {
        this.loadError = 'Ce film est introuvable.';
        return;
      }
      this.form = { ...movie, genres: movie.genres.join(', '), cast: movie.cast.join(', ') };
    } catch {
      this.loadError = 'Impossible de charger le film. Réessaie.';
    } finally {
      this.loading = false;
      this.changeDetector.markForCheck();
    }
  }

  async save(): Promise<void> {
    if (this.saving || this.loading || this.loadError) return;

    const { year, minutes } = this.form;
    const title = this.form.title.trim();
    const director = this.form.director.trim();
    const synopsis = this.form.synopsis.trim();
    const poster = this.form.poster.trim();
    const genres = readList(this.form.genres);
    const cast = readList(this.form.cast);

    this.errorMessage = '';
    if (!title || !director || !synopsis || !genres.length || !cast.length) {
      this.errorMessage = 'Renseigne le titre, la réalisation, le synopsis, les genres et les acteurs.';
      return;
    }
    if (year === null || !Number.isInteger(year) || year < 1888 || year > 2100) {
      this.errorMessage = 'Saisis une année entière entre 1888 et 2100.';
      return;
    }
    if (minutes === null || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      this.errorMessage = 'Saisis une durée entière entre 1 et 1 440 minutes.';
      return;
    }
    if (genres.length > 12 || cast.length > 30) {
      this.errorMessage = 'Indique au maximum 12 genres et 30 acteurs.';
      return;
    }
    if (poster && !isHttpsUrl(poster)) {
      this.errorMessage = 'Utilise une adresse HTTPS pour l’affiche.';
      return;
    }

    this.saving = true;
    const movie = { title, year, minutes, director, genres, cast, synopsis, poster };
    let movieId = this.movieId;
    try {
      if (movieId) {
        await this.movies.updateMovie(movieId, movie);
      } else {
        movieId = await this.movies.addMovie(movie);
      }
    } catch {
      this.errorMessage = 'Le film n’a pas été enregistré. Vérifie ta connexion et tes droits administrateur.';
      return;
    } finally {
      this.saving = false;
      this.changeDetector.markForCheck();
    }

    this.form = emptyForm();
    await this.router.navigate(['/films', movieId]);
  }
}
