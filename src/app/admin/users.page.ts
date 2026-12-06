
import { ChangeDetectorRef, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { AuthService } from '../auth/auth.service';
import {
  AdminUsersService,
  type AdminUser,
} from './admin-users.service';

@Component({
  imports: [IonContent, IonIcon, RouterLink],
  templateUrl: './users.page.html',
})
export class UsersPage {
  users: AdminUser[] = [];
  currentUserId = '';

  loading = true;
  loadFailed = false;
  saving = false;

  selectedUser: AdminUser | null = null;

  message = '';
  error = '';

  constructor(
    private adminUsers: AdminUsersService,
    private auth: AuthService,
    private changeDetector: ChangeDetectorRef,
  ) {}

  ionViewWillEnter(): void {
    void this.loadUsers();
  }

  async loadUsers(): Promise<void> {
    this.loading = true;
    this.loadFailed = false;
    this.selectedUser = null;
    this.message = '';
    this.error = '';

    try {
      this.currentUserId =
        (await this.auth.getCurrentUser())?.uid ?? '';

      this.users = await this.adminUsers.getUsers();

    } catch (error) {
      console.error('[Admin] Erreur chargement utilisateurs :', error);
      this.users = [];
      this.loadFailed = true;

    } finally {
      this.loading = false;
      this.changeDetector.markForCheck();
    }
  }

  selectUser(user: AdminUser): void {
    this.message = '';
    this.error = '';
    this.selectedUser = user;
  }

  cancelSelection(): void {
    this.selectedUser = null;
  }

  async deactivate(): Promise<void> {
    const user = this.selectedUser;

    if (
      !user ||
      this.saving ||
      !user.active ||
      user.uid === this.currentUserId
    ) {
      return;
    }

    this.saving = true;
    this.message = '';
    this.error = '';

    try {
      await this.adminUsers.deactivate(user.uid);

      this.users = this.users.map((item) =>
        item.uid === user.uid
          ? { ...item, active: false }
          : item
      );

      this.selectedUser = null;
      this.message =
        'Le compte de ' + user.name + ' a été désactivé.';

    } catch (error) {
      console.error('[Admin] Erreur désactivation :', error);
      this.error =
        'La désactivation a échoué. Vérifie tes droits administrateur.';
    } finally {
      this.saving = false;
      this.changeDetector.markForCheck();
    }
  }

  async activate(user: AdminUser): Promise<void> {
    if (
      this.saving ||
      user.active ||
      user.uid === this.currentUserId
    ) {
      return;
    }

    this.saving = true;
    this.message = '';
    this.error = '';

    try {
      await this.adminUsers.activate(user.uid);

      this.users = this.users.map((item) =>
        item.uid === user.uid
          ? { ...item, active: true }
          : item
      );

      this.selectedUser = null;

      this.message =
        'Le compte de ' + user.name +
        ' a été réactivé et ses favoris Matching restaurés.';

    } catch (error) {
      console.error('[Admin] Erreur réactivation :', error);

      this.error =
        'La réactivation a échoué. Vérifie les règles Firestore et les droits administrateur.';
    } finally {
      this.saving = false;
      this.changeDetector.markForCheck();
    }
  }
}
