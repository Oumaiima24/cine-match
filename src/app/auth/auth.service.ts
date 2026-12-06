
import { Injectable } from '@angular/core';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';

import {
  doc,
  getDoc,
  getDocFromServer,
  onSnapshot,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';

import { auth, db } from '../firebase';

export interface UserProfile {
  uid: string;
  nom: string;
  prenom: string;
  age: number;
  email: string;
  photo: string;
  role: 'user' | 'admin';
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {

  // ==========================================
  // 1. INSCRIPTION
  // ==========================================

  async register(
    email: string,
    password: string,
    nom: string,
    prenom: string,
    age: number,
    photo: string
  ): Promise<void> {

    const cred = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const uid = cred.user.uid;

    const profile: UserProfile = {
      uid,
      nom,
      prenom,
      age,
      email,
      photo,
      role: 'user',
      active: true,
    };

    const batch = writeBatch(db);

    // Profil privé
    batch.set(doc(db, 'users', uid), profile);

    // Profil utilisé par le Matching
    batch.set(doc(db, 'matchingProfiles', uid), {
      uid,
      nom,
      prenom,
      photo,
      active: true,
      role: 'user',
    });

    // Favoris utilisés par le Matching
    batch.set(doc(db, 'matchingFavorites', uid), {
      uid,
      userId: uid,
      movieIds: [],
      active: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  }

  // ==========================================
  // 2. CONNEXION
  // ==========================================

  async login(
    email: string,
    password: string
  ): Promise<void> {

    const cred = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const uid = cred.user.uid;

    // Vérifier si le compte est désactivé
    try {

      if (await this.isDisabled(uid)) {
        await signOut(auth);
        throw new Error('ACCOUNT_DISABLED');
      }

    } catch (error) {

      // Ne pas déconnecter une deuxième fois
      if (
        error instanceof Error &&
        error.message === 'ACCOUNT_DISABLED'
      ) {
        throw error;
      }

      // En cas d'erreur de vérification,
      // fermer la session par sécurité
      await signOut(auth);
      throw new Error('ACCOUNT_DISABLED');
    }

    // Préparer les données Matching des anciens comptes
    try {

      await this.ensureMatchingData(uid);

    } catch (error) {

      // Une erreur de migration ne bloque pas
      // la connexion d'un compte actif
      console.warn(
        '[AuthService] Migration Matching impossible :',
        error
      );

      // Un profil utilisateur inexistant est
      // une erreur bloquante
      if (
        error instanceof Error &&
        error.message === 'USER_PROFILE_NOT_FOUND'
      ) {
        await signOut(auth);
        throw error;
      }
    }
  }

  // ==========================================
  // 3. MIGRATION DES ANCIENS COMPTES
  // ==========================================

  private async ensureMatchingData(
    uid: string
  ): Promise<void> {

    // Récupérer le profil privé
    const userRef = doc(db, 'users', uid);
    const userSnapshot = await getDoc(userRef);

    if (!userSnapshot.exists()) {
      throw new Error('USER_PROFILE_NOT_FOUND');
    }

    const profile = userSnapshot.data();

    // Ne pas migrer les administrateurs
    // ou les comptes désactivés
    if (
      profile['active'] !== true ||
      profile['role'] !== 'user'
    ) {
      return;
    }

    const matchingProfileRef = doc(
      db,
      'matchingProfiles',
      uid
    );

    const matchingFavoritesRef = doc(
      db,
      'matchingFavorites',
      uid
    );

    // Vérifier les documents existants
    const [
      matchingProfileSnapshot,
      matchingFavoritesSnapshot
    ] = await Promise.all([
      getDoc(matchingProfileRef),
      getDoc(matchingFavoritesRef),
    ]);

    // Rien à migrer
    if (
      matchingProfileSnapshot.exists() &&
      matchingFavoritesSnapshot.exists()
    ) {
      return;
    }

    // Récupérer les anciens favoris
    const favoritesSnapshot = await getDoc(
      doc(db, 'favorites', uid)
    );

    const movieIds: string[] = favoritesSnapshot.exists()
      ? (favoritesSnapshot.data()['movieIds'] ?? []) as string[]
      : [];

    const batch = writeBatch(db);

    // Créer le profil Matching s'il manque
    if (!matchingProfileSnapshot.exists()) {

      batch.set(matchingProfileRef, {
        uid,
        nom: profile['nom'] ?? '',
        prenom: profile['prenom'] ?? '',
        photo: profile['photo'] ?? '',
        active: true,
        role: 'user',
      });
    }

    // Créer les favoris Matching s'ils manquent
    if (!matchingFavoritesSnapshot.exists()) {

      batch.set(matchingFavoritesRef, {
        uid,
        userId: uid,
        movieIds,
        active: true,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  }

  // ==========================================
  // 4. DÉCONNEXION
  // ==========================================

  async logout(): Promise<void> {
    await signOut(auth);
  }

  // ==========================================
  // 5. RÉCUPÉRER LE PROFIL
  // ==========================================

  async getProfile(
    uid: string
  ): Promise<UserProfile | null> {

    const snap = await getDoc(
      doc(db, 'users', uid)
    );

    return snap.exists()
      ? (snap.data() as UserProfile)
      : null;
  }

  // ==========================================
  // 6. VÉRIFIER LE RÔLE ADMINISTRATEUR
  // ==========================================

  async isActiveAdmin(
    uid: string
  ): Promise<boolean> {

    const snap = await getDocFromServer(
      doc(db, 'users', uid)
    );

    if (!snap.exists()) {
      return false;
    }

    const profile = snap.data();

    return (
      profile['role'] === 'admin' &&
      profile['active'] === true
    );
  }

  // ==========================================
  // 7. VÉRIFIER LA DÉSACTIVATION
  // ==========================================

  async isDisabled(
    uid: string
  ): Promise<boolean> {

    const snap = await getDocFromServer(
      doc(db, 'users', uid)
    );

    if (!snap.exists()) {
      return true;
    }

    return snap.data()['active'] !== true;
  }

  // ==========================================
  // 8. SURVEILLER LA DÉSACTIVATION
  // ==========================================

  watchDeactivation(
    onDisabled: () => void
  ): () => void {

    let stopProfile: (() => void) | undefined;

    const stopAuth = onAuthStateChanged(
      auth,
      (user) => {

        stopProfile?.();
        stopProfile = undefined;

        if (!user) {
          return;
        }

        stopProfile = onSnapshot(
          doc(db, 'users', user.uid),

          { includeMetadataChanges: true },

          (snapshot) => {

            if (
              !snapshot.metadata.fromCache &&
              snapshot.exists() &&
              snapshot.data()['active'] !== true &&
              auth.currentUser?.uid === user.uid
            ) {

              stopProfile?.();
              stopProfile = undefined;

              onDisabled();
            }
          },

          (error) => {
            console.error(
              '[AuthService] Erreur de surveillance :',
              error
            );
          }
        );
      }
    );

    // Fonction permettant d'arrêter les écouteurs
    return () => {
      stopAuth();
      stopProfile?.();
    };
  }

  // ==========================================
  // 9. MODIFIER LE PROFIL
  // ==========================================

  async updateProfile(
    uid: string,
    data: {
      nom: string;
      prenom: string;
      age: number;
      photo: string;
    }
  ): Promise<void> {

    const batch = writeBatch(db);

    // Modifier le profil privé
    batch.update(
      doc(db, 'users', uid),
      {
        nom: data.nom,
        prenom: data.prenom,
        age: data.age,
        photo: data.photo,
      }
    );

    // Modifier uniquement les informations
    // autorisées dans le profil Matching
    batch.update(
      doc(db, 'matchingProfiles', uid),
      {
        nom: data.nom,
        prenom: data.prenom,
        photo: data.photo,
      }
    );

    await batch.commit();
  }

  // ==========================================
  // 10. RÉCUPÉRER L'UTILISATEUR CONNECTÉ
  // ==========================================

  getCurrentUser(): Promise<User | null> {

    return new Promise((resolve) => {

      const unsubscribe = onAuthStateChanged(
        auth,
        (user) => {
          unsubscribe();
          resolve(user);
        }
      );

    });
  }
}
