
import { Inject, Injectable, InjectionToken } from '@angular/core';
import { Auth } from 'firebase/auth';

import {
  Firestore,
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';

import { auth, db } from '../firebase';

// Structure d'une playlist
export interface Playlist {
  id: string;
  userId: string;
  name: string;
  movieIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

// Dépendances Firebase injectées
interface PlaylistDependencies {
  auth: Auth;
  db: Firestore;
  addDoc: typeof addDoc;
  collection: typeof collection;
  doc: typeof doc;
  getDocs: typeof getDocs;
  query: typeof query;
  runTransaction: typeof runTransaction;
  serverTimestamp: typeof serverTimestamp;
  where: typeof where;
}

// InjectionToken pour faciliter les tests unitaires
export const PLAYLIST_FIREBASE =
  new InjectionToken<PlaylistDependencies>('PLAYLIST_FIREBASE', {
    providedIn: 'root',
    factory: () => ({
      auth,
      db,
      addDoc,
      collection,
      doc,
      getDocs,
      query,
      runTransaction,
      serverTimestamp,
      where,
    }),
  });

@Injectable({
  providedIn: 'root',
})
export class PlaylistService {

  constructor(
    @Inject(PLAYLIST_FIREBASE)
    private firebase: PlaylistDependencies
  ) {}

  // Vérifier l'utilisateur connecté
  private getCurrentUserId(): string {
    const user = this.firebase.auth.currentUser;

    if (!user) {
      throw new Error('NOT_AUTHENTICATED');
    }

    return user.uid;
  }

  // Valider un identifiant
  private validatePlaylistId(playlistId: string): void {
    if (!playlistId || !playlistId.trim()) {
      throw new Error('INVALID_PLAYLIST_ID');
    }
  }

  // Récupérer les playlists de l'utilisateur connecté
  async getPlaylists(): Promise<Playlist[]> {
    const userId = this.getCurrentUserId();

    const playlistsRef = this.firebase.collection(
      this.firebase.db,
      'playlists'
    );

    const playlistsQuery = this.firebase.query(
      playlistsRef,
      this.firebase.where('userId', '==', userId)
    );

    const snapshot = await this.firebase.getDocs(playlistsQuery);

    return snapshot.docs.map((playlistDoc) => {
      const data = playlistDoc.data();

      return {
        id: playlistDoc.id,
        userId: data['userId'] as string,
        name: data['name'] as string,
        movieIds: Array.isArray(data['movieIds'])
          ? data['movieIds'] as string[]
          : [],
        createdAt: data['createdAt'],
        updatedAt: data['updatedAt'],
      };
    });
  }

  // Récupérer une playlist par son identifiant
  // Seules les playlists de l'utilisateur connecté sont accessibles
  async getPlaylistById(playlistId: string): Promise<Playlist> {
    this.validatePlaylistId(playlistId);

    const playlists = await this.getPlaylists();

    const playlist = playlists.find(
      (item) => item.id === playlistId
    );

    if (!playlist) {
      throw new Error('PLAYLIST_NOT_FOUND');
    }

    return playlist;
  }

  // Créer une nouvelle playlist
  async createPlaylist(name: string): Promise<string> {
    const userId = this.getCurrentUserId();
    const trimmedName = name.trim();

    if (!trimmedName) {
      throw new Error('INVALID_PLAYLIST_NAME');
    }

    if (trimmedName.length > 50) {
      throw new Error('PLAYLIST_NAME_TOO_LONG');
    }

    const playlistsRef = this.firebase.collection(
      this.firebase.db,
      'playlists'
    );

    const newPlaylist = await this.firebase.addDoc(playlistsRef, {
      userId,
      name: trimmedName,
      movieIds: [],
      createdAt: this.firebase.serverTimestamp(),
      updatedAt: this.firebase.serverTimestamp(),
    });

    return newPlaylist.id;
  }

  // Modifier le nom d'une playlist
  async renamePlaylist(
    playlistId: string,
    newName: string
  ): Promise<void> {
    this.validatePlaylistId(playlistId);

    const userId = this.getCurrentUserId();
    const trimmedName = newName.trim();

    if (!trimmedName) {
      throw new Error('INVALID_PLAYLIST_NAME');
    }

    if (trimmedName.length > 50) {
      throw new Error('PLAYLIST_NAME_TOO_LONG');
    }

    const playlistRef = this.firebase.doc(
      this.firebase.db,
      'playlists',
      playlistId
    );

    await this.firebase.runTransaction(
      this.firebase.db,
      async (transaction) => {
        const snapshot = await transaction.get(playlistRef);

        if (!snapshot.exists()) {
          throw new Error('PLAYLIST_NOT_FOUND');
        }

        const data = snapshot.data();

        if (data['userId'] !== userId) {
          throw new Error('UNAUTHORIZED_PLAYLIST');
        }

        transaction.update(playlistRef, {
          name: trimmedName,
          updatedAt: this.firebase.serverTimestamp(),
        });
      }
    );
  }

  // Supprimer une playlist
  async deletePlaylist(playlistId: string): Promise<void> {
    this.validatePlaylistId(playlistId);

    const userId = this.getCurrentUserId();

    const playlistRef = this.firebase.doc(
      this.firebase.db,
      'playlists',
      playlistId
    );

    await this.firebase.runTransaction(
      this.firebase.db,
      async (transaction) => {
        const snapshot = await transaction.get(playlistRef);

        if (!snapshot.exists()) {
          throw new Error('PLAYLIST_NOT_FOUND');
        }

        const data = snapshot.data();

        if (data['userId'] !== userId) {
          throw new Error('UNAUTHORIZED_PLAYLIST');
        }

        transaction.delete(playlistRef);
      }
    );
  }

  // Ajouter un film à une playlist
  async addMovieToPlaylist(
    playlistId: string,
    movieId: string
  ): Promise<void> {
    this.validatePlaylistId(playlistId);

    const userId = this.getCurrentUserId();

    if (!movieId || !movieId.trim()) {
      throw new Error('INVALID_MOVIE_ID');
    }

    const playlistRef = this.firebase.doc(
      this.firebase.db,
      'playlists',
      playlistId
    );

    await this.firebase.runTransaction(
      this.firebase.db,
      async (transaction) => {
        const snapshot = await transaction.get(playlistRef);

        if (!snapshot.exists()) {
          throw new Error('PLAYLIST_NOT_FOUND');
        }

        const data = snapshot.data();

        if (data['userId'] !== userId) {
          throw new Error('UNAUTHORIZED_PLAYLIST');
        }

        const currentIds: string[] = Array.isArray(data['movieIds'])
          ? data['movieIds'] as string[]
          : [];

        // Éviter les doublons
        if (currentIds.includes(movieId)) {
          return;
        }

        transaction.update(playlistRef, {
          movieIds: [...currentIds, movieId],
          updatedAt: this.firebase.serverTimestamp(),
        });
      }
    );
  }

  // Retirer un film d'une playlist
  async removeMovieFromPlaylist(
    playlistId: string,
    movieId: string
  ): Promise<void> {
    this.validatePlaylistId(playlistId);

    const userId = this.getCurrentUserId();

    if (!movieId || !movieId.trim()) {
      throw new Error('INVALID_MOVIE_ID');
    }

    const playlistRef = this.firebase.doc(
      this.firebase.db,
      'playlists',
      playlistId
    );

    await this.firebase.runTransaction(
      this.firebase.db,
      async (transaction) => {
        const snapshot = await transaction.get(playlistRef);

        if (!snapshot.exists()) {
          throw new Error('PLAYLIST_NOT_FOUND');
        }

        const data = snapshot.data();

        if (data['userId'] !== userId) {
          throw new Error('UNAUTHORIZED_PLAYLIST');
        }

        const currentIds: string[] = Array.isArray(data['movieIds'])
          ? data['movieIds'] as string[]
          : [];

        transaction.update(playlistRef, {
          movieIds: currentIds.filter((id) => id !== movieId),
          updatedAt: this.firebase.serverTimestamp(),
        });
      }
    );
  }
}



