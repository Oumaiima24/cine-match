import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonSpinner,
} from '@ionic/angular';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    IonSpinner,
  ],
})
export class LoginPage {
  email = '';
  password = '';
  errorMessage = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  // Appelée par Ionic à chaque fois que la page s'affiche : on vide les champs
  ionViewWillEnter() {
    this.email = '';
    this.password = '';
    this.errorMessage = '';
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
        this.errorMessage = "Votre compte a été désactivé par l'administrateur.";
      } else {
        this.errorMessage = 'E-mail ou mot de passe incorrect.';
      }
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }
}