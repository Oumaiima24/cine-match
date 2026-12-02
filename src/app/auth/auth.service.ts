import { Injectable } from '@angular/core';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { doc, setDoc, getDoc, getDocFromServer, onSnapshot, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

export interface UserProfile {
  uid: string;
  nom: string;
  prenom: string;
  age: number;
  email: string;
  photo: string; // image en base64
  role: 'user' | 'admin';
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  // Inscription : crée le compte puis enregistre le profil dans Firestore
  async register(
    email: string,
    password: string,
    nom: string,
    prenom: string,
    age: number,
    photo: string
  ): Promise<void> {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const profile: UserProfile = {
      uid: cred.user.uid,
      nom,
      prenom,
      age,
      email,
      photo,
      role: 'user',
      active: true,
    };
    await setDoc(doc(db, 'users', cred.user.uid), profile);
  }

  // Connexion : refuse l'accès si le compte est désactivé
  async login(email: string, password: string): Promise<void> {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    try {
      if (await this.isDisabled(cred.user.uid)) throw new Error('ACCOUNT_DISABLED');
    } catch (error) {
      await signOut(auth);
      throw error;
    }
  }

  async logout(): Promise<void> {
    await signOut(auth);
  }

  async getProfile(uid: string): Promise<UserProfile | null> {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  }

  async isActiveAdmin(uid: string): Promise<boolean> {
    const snap = await getDocFromServer(doc(db, 'users', uid));
    const profile = snap.data();
    return profile?.['role'] === 'admin' && profile['active'] === true;
  }

  async isDisabled(uid: string): Promise<boolean> {
    const snap = await getDocFromServer(doc(db, 'users', uid));
    return snap.get('active') === false;
  }

  watchDeactivation(onDisabled: () => void): () => void {
    let stopProfile: (() => void) | undefined;
    const stopAuth = onAuthStateChanged(auth, (user) => {
      stopProfile?.();
      stopProfile = undefined;
      if (!user) return;

      stopProfile = onSnapshot(
        doc(db, 'users', user.uid),
        { includeMetadataChanges: true },
        (snapshot) => {
          if (!snapshot.metadata.fromCache && snapshot.get('active') === false && auth.currentUser?.uid === user.uid) {
            stopProfile?.();
            stopProfile = undefined;
            onDisabled();
          }
        },
        // Les contrôles à la connexion et à la navigation restent actifs.
        () => {},
      );
    });

    return () => {
      stopAuth();
      stopProfile?.();
    };
  }

  // Met à jour les informations du profil dans Firestore
  async updateProfile(
    uid: string,
    data: { nom: string; prenom: string; age: number; photo: string }
  ): Promise<void> {
    await updateDoc(doc(db, 'users', uid), data);
  }

  // Attend que Firebase ait restauré la session, puis renvoie l'utilisateur
  getCurrentUser(): Promise<User | null> {
    return new Promise((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        resolve(user);
      });
    });
  }
}
