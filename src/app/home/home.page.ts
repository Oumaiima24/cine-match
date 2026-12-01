import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import { AuthService } from '../auth/auth.service';
import { movies } from '../films/movie-catalog';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  imports: [IonContent, IonIcon, RouterLink],
})
export class HomePage {
  readonly featuredFilm = movies[0];

  constructor(private authService: AuthService, private router: Router) {}

  async onLogout() {
    await this.authService.logout();
    this.router.navigate(['/login']);
  }
}
