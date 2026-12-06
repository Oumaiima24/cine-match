
import {
  Component,
  OnInit,
  ChangeDetectorRef,
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonAvatar,
  IonChip,
  IonButton,
  IonSpinner,
  IonIcon,
} from '@ionic/angular';

import {
  MatchingService,
  MatchingResult,
} from './matching.service';

@Component({
  selector: 'app-matching',
  standalone: true,

  imports: [
    RouterLink,
    IonContent,
    IonHeader,
    IonToolbar,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonAvatar,
    IonChip,
    IonButton,
    IonSpinner,
    IonIcon,
  ],

  templateUrl: './matching.page.html',
  styleUrl: './matching.page.scss',
})
export class MatchingPage implements OnInit {

  // Résultats de compatibilité
  matches: MatchingResult[] = [];

  // États de la page
  loading = false;
  errorMessage = '';

  constructor(
    private matchingService: MatchingService,
    private cdr: ChangeDetectorRef
  ) {}

  // Charger les matchs à l'ouverture de la page
  ngOnInit(): void {
    void this.loadMatches();
  }

  // Récupérer les utilisateurs compatibles
  async loadMatches(): Promise<void> {

    // Éviter plusieurs chargements simultanés
    if (this.loading) return;

    this.loading = true;
    this.errorMessage = '';

    this.cdr.detectChanges();

    try {

      this.matches = await this.matchingService.getMatches();

      console.log(
        '[Matching] Résultats :',
        this.matches
      );

    } catch (error) {

      console.error(
        '[Matching] Erreur :',
        error
      );

      this.errorMessage =
        'Impossible de charger les suggestions. Vérifie ta connexion et réessaie.';

    } finally {

      this.loading = false;
      this.cdr.detectChanges();

    }
  }

  // Générer les initiales si l'utilisateur n'a pas de photo
  getInitials(nom: string, prenom: string): string {

    return `${prenom?.charAt(0) ?? ''}${nom?.charAt(0) ?? ''}`
      .toUpperCase();

  }
}
