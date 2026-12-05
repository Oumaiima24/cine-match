
import {
  ChangeDetectorRef,
  Component,
  OnInit,
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { PlaylistService, Playlist } from './playlist.service';

@Component({
  selector: 'app-playlists-page',
  standalone: true,
  imports: [
    IonContent,
    IonIcon,
    RouterLink,
    FormsModule,
  ],
  templateUrl: './playlists.page.html',
  styleUrl: './playlists.page.scss',
})
export class PlaylistsPage implements OnInit {

  // Playlists de l'utilisateur connecté
  playlists: Playlist[] = [];

  // États de la page
  isLoading = true;
  isCreating = false;
  showCreateForm = false;

  // Formulaire de création
  playlistName = '';

  // Messages
  errorMessage = '';
  successMessage = '';

  constructor(
    private playlistService: PlaylistService,
    private cdr: ChangeDetectorRef
  ) {}

  // Initialisation de la page
  async ngOnInit(): Promise<void> {
    await this.loadPlaylists();
  }

  // Charger les playlists depuis Firestore
  async loadPlaylists(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    this.cdr.detectChanges();

    try {
      this.playlists = await this.playlistService.getPlaylists();

      console.log(
        '[Playlists Page] Playlists chargées :',
        this.playlists
      );

    } catch (error) {
      console.error(
        '[Playlists Page] Erreur de chargement :',
        error
      );

      this.playlists = [];
      this.errorMessage =
        'Impossible de charger tes playlists. Réessaie.';

    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  // Afficher le formulaire de création
  openCreateForm(): void {
    if (this.isCreating) return;

    this.playlistName = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.showCreateForm = true;
  }

  // Fermer le formulaire
  closeCreateForm(): void {
    if (this.isCreating) return;

    this.showCreateForm = false;
    this.playlistName = '';
    this.errorMessage = '';
  }

  // Créer une playlist dans Firestore
  async createPlaylist(): Promise<void> {
    if (this.isCreating) return;

    const name = this.playlistName.trim();

    if (!name) {
      this.errorMessage =
        'Veuillez saisir un nom pour votre playlist.';
      return;
    }

    this.isCreating = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.cdr.detectChanges();

    try {
      await this.playlistService.createPlaylist(name);

      this.playlistName = '';
      this.showCreateForm = false;

      await this.loadPlaylists();

      this.successMessage =
        'Ta playlist a été créée avec succès !';

      console.log(
        '[Playlists Page] Playlist créée :',
        name
      );

    } catch (error) {
      console.error(
        '[Playlists Page] Erreur de création :',
        error
      );

      this.errorMessage =
        'Impossible de créer la playlist. Réessaie.';

    } finally {
      this.isCreating = false;
      this.cdr.detectChanges();
    }
  }
}

