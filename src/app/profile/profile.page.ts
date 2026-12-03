import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonContent, IonIcon, IonSpinner } from '@ionic/angular';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { cameraOutline } from 'ionicons/icons';
import { AuthService } from '../auth/auth.service';
import { movies } from '../films/movie-catalog';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  standalone: true,
  imports: [FormsModule, RouterLink, IonContent, IonIcon, IonSpinner],
})
export class ProfilePage {
  readonly featuredFilm = movies[0];
  readonly cameraIcon = cameraOutline;
  uid = '';
  nom = '';
  prenom = '';
  age: number | null = null;
  email = '';
  photo = '';
  errorMessage = '';
  successMessage = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  // Appelée par Ionic à chaque affichage de la page : on recharge le profil
  async ionViewWillEnter() {
    this.errorMessage = '';
    this.successMessage = '';
    const user = await this.authService.getCurrentUser();
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }
    const profile = await this.authService.getProfile(user.uid);
    if (profile) {
      this.uid = user.uid;
      this.nom = profile.nom;
      this.prenom = profile.prenom;
      this.age = profile.age;
      this.email = profile.email;
      this.photo = profile.photo;
    }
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
      this.photo = image.dataUrl ?? this.photo;
      this.cdr.detectChanges();
    } catch {
      // prise de photo annulée
    }
  }

  async onSave() {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.nom || !this.prenom || !this.age) {
      this.errorMessage = "Veuillez remplir le nom, le prénom et l'âge.";
      return;
    }

    this.loading = true;
    try {
      await this.authService.updateProfile(this.uid, {
        nom: this.nom,
        prenom: this.prenom,
        age: this.age,
        photo: this.photo,
      });
      this.successMessage = 'Profil mis à jour.';
    } catch {
      this.errorMessage = "Erreur lors de l'enregistrement. Réessayez.";
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }
}
