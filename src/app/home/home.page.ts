import { ChangeDetectorRef, Component } from '@angular/core';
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
  isAdmin = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private changeDetector: ChangeDetectorRef,
  ) {}

  async ionViewWillEnter() {
    this.isAdmin = false;
    try {
      const user = await this.authService.getCurrentUser();
      this.isAdmin = user ? await this.authService.isActiveAdmin(user.uid) : false;
    } catch {
      this.isAdmin = false;
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async onLogout() {
    await this.authService.logout();
    this.router.navigate(['/login']);
  }
}
