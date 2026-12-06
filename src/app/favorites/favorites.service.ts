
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
import { movies } from '../films/movie-catalog';

interface FavoritesDependencies {
  auth: Auth;
  db: Firestore;
  doc: typeof doc;
  getDoc: typeof getDoc;
  runTransaction: typeof runTransaction;
  serverTimestamp: typeof serverTimestamp;
}

export const FAVORITES_FIREBASE =
  new InjectionToken<FavoritesDependencies>(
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


  // ==========================================
  // 1. NETTOYER LES IDENTIFIANTS DES FILMS
  // ==========================================

  private cleanMovieIds(ids: unknown): string[] {

    if (!Array.isArray(ids)) {
      return [];
    }

    const validIds = new Set(
      movies.map(movie => movie.id)
    );

    return [
      ...new Set(
        ids.filter(
          (id): id is string =>
            typeof id === 'string' &&
            validIds.has(id)
        )
      ),
    ];
  }


  // ==========================================
  // 2. VÉRIFIER LE COMPTE CONNECTÉ
  // ==========================================

  private async getActiveUserUid(): Promise<string> {

    const user = this.firebase.auth.currentUser;

    if (!user) {
      throw new Error('NOT_AUTHENTICATED');
    }

    const userRef = this.firebase.doc(
      this.firebase.db,
      'users',
      user.uid
    );

    const userSnapshot = await this.firebase.getDoc(
      userRef
    );

    if (!userSnapshot.exists()) {
      throw new Error('USER_PROFILE_NOT_FOUND');
    }

    const userData = userSnapshot.data();

    if (
      userData['active'] !== true ||
      userData['role'] !== 'user'
    ) {
      throw new Error('ACCOUNT_DISABLED');
    }

    return user.uid;
  }


  // ==========================================
  // 3. SYNCHRONISER LES FAVORIS
  // ==========================================

  private async synchronizeFavorites(
    movieIds: string[]
  ): Promise<void> {

    const user = this.firebase.auth.currentUser;

    if (!user) {
      throw new Error('NOT_AUTHENTICATED');
    }

    const uid = user.uid;

    const userRef = this.firebase.doc(
      this.firebase.db,
      'users',
      uid
    );

    const favoriteRef = this.firebase.doc(
      this.firebase.db,
      'favorites',
      uid
    );

    const matchingRef = this.firebase.doc(
      this.firebase.db,
      'matchingFavorites',
      uid
    );

    await this.firebase.runTransaction(
      this.firebase.db,
      async (transaction) => {

        // Lire les documents avant toute écriture
        const [
          userSnapshot,
          matchingSnapshot
        ] = await Promise.all([
          transaction.get(userRef),
          transaction.get(matchingRef),
        ]);

        // Vérifier le profil privé
        if (!userSnapshot.exists()) {
          throw new Error('USER_PROFILE_NOT_FOUND');
        }

        const userData = userSnapshot.data();

        if (
          userData['active'] !== true ||
          userData['role'] !== 'user'
        ) {
          throw new Error('ACCOUNT_DISABLED');
        }

        // Ne jamais réactiver un document Matching désactivé
        if (
          matchingSnapshot.exists() &&
          matchingSnapshot.data()['active'] !== true
        ) {
          throw new Error('MATCHING_ACCOUNT_DISABLED');
        }

        const updatedAt =
          this.firebase.serverTimestamp();

        // Favoris personnels
        transaction.set(favoriteRef, {
          userId: uid,
          movieIds,
          updatedAt,
        });

        // Favoris destinés au Matching
        transaction.set(matchingRef, {
          uid,
          userId: uid,
          movieIds,
          active: true,
          updatedAt,
        });
      }
    );

    console.log(
      '[Favorites] Synchronisation terminée :',
      movieIds
    );
  }


  // ==========================================
  // 4. RÉCUPÉRER LES FAVORIS
  // ==========================================

  async getFavoriteIds(): Promise<string[]> {

    const uid = await this.getActiveUserUid();

    const favoriteRef = this.firebase.doc(
      this.firebase.db,
      'favorites',
      uid
    );

    const snapshot = await this.firebase.getDoc(
      favoriteRef
    );

    if (!snapshot.exists()) {
      return [];
    }

    const currentIds = snapshot.data()['movieIds'];

    const validIds = this.cleanMovieIds(currentIds);

    // Nettoyer les anciens identifiants invalides
    if (
      JSON.stringify(currentIds) !==
      JSON.stringify(validIds)
    ) {
      await this.synchronizeFavorites(validIds);
    }

    return validIds;
  }


  // ==========================================
  // 5. VÉRIFIER SI UN FILM EST FAVORI
  // ==========================================

  async isFavorite(
    movieId: string
  ): Promise<boolean> {

    const favoriteIds = await this.getFavoriteIds();

    return favoriteIds.includes(movieId);
  }


  // ==========================================
  // 6. AJOUTER UN FAVORI
  // ==========================================

  async addFavorite(
    movieId: string
  ): Promise<void> {

    // Vérifier que le film existe dans le catalogue
    if (!movies.some(movie => movie.id === movieId)) {
      throw new Error('INVALID_MOVIE_ID');
    }

    const currentIds = await this.getFavoriteIds();

    const updatedIds = this.cleanMovieIds([
      ...currentIds,
      movieId,
    ]);

    await this.synchronizeFavorites(updatedIds);
  }


  // ==========================================
  // 7. RETIRER UN FAVORI
  // ==========================================

  async removeFavorite(
    movieId: string
  ): Promise<void> {

    const currentIds = await this.getFavoriteIds();

    const updatedIds = currentIds.filter(
      id => id !== movieId
    );

    await this.synchronizeFavorites(updatedIds);
  }

}
