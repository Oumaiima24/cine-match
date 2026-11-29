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
  IonAvatar,
  IonSpinner,
} from '@ionic/angular';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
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
    IonAvatar,
    IonSpinner,
  ],
})
export class RegisterPage {
  nom = '';
  prenom = '';
  age: number | null = null;
  email = '';
  password = '';
  photo = '';
  errorMessage = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  // Appelée par Ionic à chaque affichage de la page : on vide le formulaire
  ionViewWillEnter() {
    this.nom = '';
    this.prenom = '';
    this.age = null;
    this.email = '';
    this.password = '';
    this.photo = '';
    this.errorMessage = '';
    this.cdr.detectChanges();
  }

  async takePhoto() {
    try {
      const image = await Camera.getPhoto({
        quality: 50,
        width: 300,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt,
        promptLabelHeader: 'Photo de profil',
        promptLabelPhoto: 'Depuis la galerie',
        promptLabelPicture: 'Prendre une photo',
      });
      this.photo = image.dataUrl ?? '';
      this.cdr.detectChanges();
    } catch {
      // l'utilisateur a annulé la prise de photo
    }
  }

  async onRegister() {
    this.errorMessage = '';

    if (!this.nom || !this.prenom || !this.age || !this.email || !this.password) {
      this.errorMessage = 'Veuillez remplir tous les champs.';
      return;
    }
    if (this.password.length < 6) {
      this.errorMessage = 'Le mot de passe doit contenir au moins 6 caractères.';
      return;
    }
    if (!this.photo) {
      this.errorMessage = 'Veuillez prendre une photo de profil.';
      return;
    }

    this.loading = true;
    try {
      await this.authService.register(
        this.email,
        this.password,
        this.nom,
        this.prenom,
        this.age,
        this.photo
      );
      this.router.navigate(['/home']);
    } catch (e: any) {
      if (e.code === 'auth/email-already-in-use') {
        this.errorMessage = 'Cet e-mail est déjà utilisé.';
      } else if (e.code === 'auth/invalid-email') {
        this.errorMessage = 'E-mail invalide.';
      } else {
        this.errorMessage = "Erreur lors de l'inscription. Réessayez.";
      }
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }
}