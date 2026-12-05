
import {
  ChangeDetectorRef,
  Component,
  OnInit,
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import {
  PlaylistService,
  type Playlist,
} from './playlist.service';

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
  isUpdating = false;
  deletingPlaylistId: string | null = null;

  showCreateForm = false;

  // Formulaire de création
  playlistName = '';

  // Formulaire de modification
  editingPlaylistId: string | null = null;
  editingPlaylistName = '';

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

  // Fermer le formulaire de création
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

  // Ouvrir le formulaire de modification
  startEdit(playlist: Playlist): void {
    if (this.isUpdating || this.deletingPlaylistId) return;

    this.editingPlaylistId = playlist.id;
    this.editingPlaylistName = playlist.name;

    this.errorMessage = '';
    this.successMessage = '';

    this.cdr.detectChanges();
  }

  // Annuler la modification
  cancelEdit(): void {
    if (this.isUpdating) return;

    this.editingPlaylistId = null;
    this.editingPlaylistName = '';
    this.errorMessage = '';

    this.cdr.detectChanges();
  }

  // Enregistrer le nouveau nom dans Firestore
  async updatePlaylist(): Promise<void> {
    if (!this.editingPlaylistId || this.isUpdating) return;

    const playlistId = this.editingPlaylistId;
    const newName = this.editingPlaylistName.trim();

    if (!newName) {
      this.errorMessage =
        'Veuillez saisir un nom pour la playlist.';
      return;
    }

    const currentPlaylist = this.playlists.find(
      playlist => playlist.id === playlistId
    );

    if (!currentPlaylist) {
      this.errorMessage = 'Cette playlist est introuvable.';
      return;
    }

    if (newName === currentPlaylist.name) {
      this.cancelEdit();
      return;
    }

    this.isUpdating = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.cdr.detectChanges();

    try {
      await this.playlistService.renamePlaylist(
        playlistId,
        newName
      );

      this.editingPlaylistId = null;
      this.editingPlaylistName = '';

      await this.loadPlaylists();

      this.successMessage =
        'Playlist modifiée avec succès !';

      console.log(
        '[Playlists Page] Playlist modifiée :',
        newName
      );

    } catch (error) {
      console.error(
        '[Playlists Page] Erreur de modification :',
        error
      );

      this.errorMessage =
        'Impossible de modifier cette playlist. Réessaie.';

    } finally {
      this.isUpdating = false;
      this.cdr.detectChanges();
    }
  }

  // Supprimer une playlist
  async deletePlaylist(playlist: Playlist): Promise<void> {
    if (this.deletingPlaylistId || this.isUpdating) return;

    const confirmed = window.confirm(
      `Es-tu sûr(e) de vouloir supprimer la playlist "${playlist.name}" ?`
    );

    if (!confirmed) return;

    this.deletingPlaylistId = playlist.id;
    this.errorMessage = '';
    this.successMessage = '';

    this.cdr.detectChanges();

    try {
      await this.playlistService.deletePlaylist(playlist.id);

      if (this.editingPlaylistId === playlist.id) {
        this.editingPlaylistId = null;
        this.editingPlaylistName = '';
      }

      await this.loadPlaylists();

      this.successMessage =
        `La playlist "${playlist.name}" a été supprimée.`;

      console.log(
        '[Playlists Page] Playlist supprimée :',
        playlist.name
      );

    } catch (error) {
      console.error(
        '[Playlists Page] Erreur de suppression :',
        error
      );

      this.errorMessage =
        'Impossible de supprimer cette playlist. Réessaie.';

    } finally {
      this.deletingPlaylistId = null;
      this.cdr.detectChanges();
    }
  }
}


