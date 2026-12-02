
import { Inject, Injectable, InjectionToken } from '@angular/core';
import { Auth } from 'firebase/auth';
import {
  Firestore,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';

import { auth, db } from '../firebase';

interface FavoritesDependencies {
  auth: Auth;
  db: Firestore;
  doc: typeof doc;
  getDoc: typeof getDoc;
  runTransaction: typeof runTransaction;
  serverTimestamp: typeof serverTimestamp;
}

export const FAVORITES_FIREBASE =
  new InjectionToken<FavoritesDependencies>('FAVORITES_FIREBASE', {
    providedIn: 'root',
    factory: () => ({
      auth,
      db,
      doc,
      getDoc,
      runTransaction,
      serverTimestamp,
    }),
  });

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
  constructor(
    @Inject(FAVORITES_FIREBASE)
    private firebase: FavoritesDependencies
  ) {}

  // Récupérer les favoris de l'utilisateur connecté
  async getFavoriteIds(): Promise<string[]> {
    console.log('[Favorites] Début du chargement');

    const user = this.firebase.auth.currentUser;

    console.log(
      '[Favorites] Utilisateur connecté :',
      user?.uid ?? 'Aucun'
    );

    if (!user) {
      throw new Error('NOT_AUTHENTICATED');
    }

    const favoriteRef = this.firebase.doc(
      this.firebase.db,
      'favorites',
      user.uid
    );

    console.log('[Favorites] Lecture Firestore en cours...');

    const snapshot = await this.firebase.getDoc(favoriteRef);

    console.log('[Favorites] Réponse Firestore reçue');

    if (!snapshot.exists()) {
      console.log('[Favorites] Aucun document trouvé');
      return [];
    }

    const ids = (snapshot.data()['movieIds'] ?? []) as string[];

    console.log('[Favorites] Films récupérés :', ids);

    return ids;
  }

  // Vérifier si un film est favori
  async isFavorite(movieId: string): Promise<boolean> {
    const favoriteIds = await this.getFavoriteIds();
    return favoriteIds.includes(movieId);
  }

  // Ajouter un film aux favoris
  async addFavorite(movieId: string): Promise<void> {
    const user = this.firebase.auth.currentUser;

    if (!user) {
      throw new Error('NOT_AUTHENTICATED');
    }

    const favoriteRef = this.firebase.doc(
      this.firebase.db,
      'favorites',
      user.uid
    );

    await this.firebase.runTransaction(
      this.firebase.db,
      async (transaction) => {
        const snapshot = await transaction.get(favoriteRef);

        const currentIds: string[] = snapshot.exists()
          ? (snapshot.data()['movieIds'] ?? []) as string[]
          : [];

        if (currentIds.includes(movieId)) {
          return;
        }

        transaction.set(favoriteRef, {
          userId: user.uid,
          movieIds: [...currentIds, movieId],
          updatedAt: this.firebase.serverTimestamp(),
        });
      }
    );
  }

  // Supprimer un film des favoris
  async removeFavorite(movieId: string): Promise<void> {
    const user = this.firebase.auth.currentUser;

    if (!user) {
      throw new Error('NOT_AUTHENTICATED');
    }

    const favoriteRef = this.firebase.doc(
      this.firebase.db,
      'favorites',
      user.uid
    );

    await this.firebase.runTransaction(
      this.firebase.db,
      async (transaction) => {
        const snapshot = await transaction.get(favoriteRef);

        if (!snapshot.exists()) {
          return;
        }

        const currentIds: string[] =
          (snapshot.data()['movieIds'] ?? []) as string[];

        transaction.set(favoriteRef, {
          userId: user.uid,
          movieIds: currentIds.filter((id) => id !== movieId),
          updatedAt: this.firebase.serverTimestamp(),
        });
      }
    );
  }
}


