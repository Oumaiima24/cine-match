
import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthService } from './auth.service';

export const userGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const user = await authService.getCurrentUser();

  if (!user) {
    return router.createUrlTree(['/login']);
  }

  try {
    // Un administrateur ne peut pas accéder aux pages personnelles.
    if (await authService.isActiveAdmin(user.uid)) {
      return router.createUrlTree(['/home']);
    }

    return true;
  } catch (error) {
    // En cas d'erreur de vérification, on refuse l'accès.
    console.error('[UserGuard] Erreur de vérification du rôle :', error);
    return router.createUrlTree(['/home']);
  }
};
