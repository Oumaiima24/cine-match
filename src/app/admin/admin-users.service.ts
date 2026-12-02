import { Injectable } from '@angular/core';
import { collection, doc, getDocsFromServer, updateDoc } from 'firebase/firestore';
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
  async getUsers(): Promise<AdminUser[]> {
    const snapshot = await getDocsFromServer(collection(db, 'users'));
    const users = snapshot.docs.map((document) => {
      const { nom, prenom, email, active, role } = document.data();
      const name = [prenom, nom].filter((part) => typeof part === 'string').join(' ').trim();
      return {
        uid: document.id,
        name: name || 'Compte sans nom',
        email: typeof email === 'string' ? email : '',
        active: active !== false,
        isAdmin: role === 'admin',
      };
    });
    return users.sort((first, second) => first.name.localeCompare(second.name, 'fr'));
  }

  async deactivate(uid: string): Promise<void> {
    await updateDoc(doc(db, 'users', uid), { active: false });
  }
}
