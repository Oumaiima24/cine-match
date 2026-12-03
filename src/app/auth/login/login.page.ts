import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { movies } from '../../films/movie-catalog';
import { AuthService } from '../auth.service';

const disabledMessage = "Votre compte a été désactivé par l'administrateur.";

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  standalone: true,
  imports: [FormsModule, RouterLink, IonContent, IonIcon, IonSpinner],
})
export class LoginPage {
  readonly featuredFilm = movies[0];
  email = '';
  password = '';
  errorMessage = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute
  ) {}

  // Appelée par Ionic à chaque fois que la page s'affiche : on vide les champs
  ionViewWillEnter() {
    this.email = '';
    this.password = '';
    this.errorMessage = this.route.snapshot.queryParamMap.get('compte') === 'desactive' ? disabledMessage : '';
    this.cdr.detectChanges();
  }

  async onLogin() {
    this.errorMessage = '';

    if (!this.email || !this.password) {
      this.errorMessage = 'Veuillez saisir votre e-mail et votre mot de passe.';
      return;
    }

    this.loading = true;
    try {
      await this.authService.login(this.email, this.password);
      this.router.navigate(['/home']);
    } catch (e: any) {
      console.log('Erreur login :', e);
      if (e.message === 'ACCOUNT_DISABLED') {
        this.errorMessage = disabledMessage;
      } else {
        this.errorMessage = 'E-mail ou mot de passe incorrect.';
      }
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }
}
