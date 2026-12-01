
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

// Dépendances Firebase utilisées par le service
interface FavoritesDependencies {
  auth: Auth;
  db: Firestore;
  doc: typeof doc;
  getDoc: typeof getDoc;
  runTransaction: typeof runTransaction;
  serverTimestamp: typeof serverTimestamp;
}

// Valeurs Firebase réelles utilisées dans l'application
export const FAVORITES_FIREBASE = new InjectionToken<FavoritesDependencies>(
  'FAVORITES_FIREBASE',
  {
    providedIn: 'root',
    factory: () => ({
      auth,
      db,
      doc,
      getDoc,
      runTransaction,
      serverTimestamp,
    }),
  }
);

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
    const user = this.firebase.auth.currentUser;

    if (!user) {
      throw new Error('NOT_AUTHENTICATED');
    }

    const favoriteRef = this.firebase.doc(
      this.firebase.db,
      'favorites',
      user.uid
    );

    const snapshot = await this.firebase.getDoc(favoriteRef);

    if (!snapshot.exists()) {
      return [];
    }

    return (snapshot.data()['movieIds'] ?? []) as string[];
  }

  // Vérifier si un film est déjà dans les favoris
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

  // Retirer un film des favoris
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

