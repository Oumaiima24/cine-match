
import { Injectable } from '@angular/core';

import {
  collection,
  doc,
  getDoc,
  getDocsFromServer,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';

import { db } from '../firebase';

export interface AdminUser {
  uid: string;
  name: string;
  email: string;
  active: boolean;
  isAdmin: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminUsersService {

  // Récupérer tous les utilisateurs
  async getUsers(): Promise<AdminUser[]> {
    const snapshot = await getDocsFromServer(
      collection(db, 'users')
    );

    const users = snapshot.docs.map((document) => {
      const data = document.data();
      const { nom, prenom, email, active, role } = data;

      const name = [prenom, nom]
        .filter((part) => typeof part === 'string')
        .join(' ')
        .trim();

      return {
        uid: document.id,
        name: name || 'Compte sans nom',
        email: typeof email === 'string' ? email : '',
        active: active !== false,
        isAdmin: role === 'admin',
      };
    });

    return users.sort((first, second) =>
      first.name.localeCompare(second.name, 'fr')
    );
  }

  // Désactiver un utilisateur sans supprimer ses favoris
  async deactivate(uid: string): Promise<void> {
    const batch = writeBatch(db);

    batch.update(doc(db, 'users', uid), {
      active: false,
    });

    batch.set(
      doc(db, 'matchingProfiles', uid),
      { active: false },
      { merge: true }
    );

    // On conserve movieIds : les favoris ne sont pas effacés.
    batch.set(
      doc(db, 'matchingFavorites', uid),
      {
        uid,
        userId: uid,
        active: false,
      },
      { merge: true }
    );

    await batch.commit();
  }

  // Réactiver un utilisateur et restaurer ses favoris Matching
  async activate(uid: string): Promise<void> {

    const userRef = doc(db, 'users', uid);
    const userSnapshot = await getDoc(userRef);

    if (!userSnapshot.exists()) {
      throw new Error('USER_NOT_FOUND');
    }

    const userData = userSnapshot.data();

    // Récupérer les favoris personnels
    const favoritesRef = doc(db, 'favorites', uid);
    const favoritesSnapshot = await getDoc(favoritesRef);

    const favoritesData = favoritesSnapshot.exists()
      ? favoritesSnapshot.data()
      : {};

    const movieIds: string[] = Array.isArray(favoritesData['movieIds'])
      ? [...new Set(
          favoritesData['movieIds'].filter(
            (id: unknown): id is string => typeof id === 'string'
          )
        )]
      : [];

    const batch = writeBatch(db);

    // Réactiver le compte
    batch.update(userRef, {
      active: true,
    });

    // Restaurer le profil Matching
    batch.set(
      doc(db, 'matchingProfiles', uid),
      {
        uid,
        nom: userData['nom'] ?? '',
        prenom: userData['prenom'] ?? '',
        photo: userData['photo'] ?? '',
        role: userData['role'] ?? 'user',
        active: true,
      },
      { merge: true }
    );

    // Restaurer les favoris Matching depuis favorites/{uid}
    batch.set(
      doc(db, 'matchingFavorites', uid),
      {
        uid,
        userId: uid,
        movieIds,
        active: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();

    console.log(
      '[Admin] Utilisateur réactivé :',
      uid,
      'Favoris restaurés :',
      movieIds
    );
  }
}
