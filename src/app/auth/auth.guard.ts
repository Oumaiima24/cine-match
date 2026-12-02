import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // 1. Personne n'est connecté : retour à la page de connexion
  const user = await authService.getCurrentUser();
  if (!user) {
    return router.createUrlTree(['/login']);
  }

  // 2. Compte désactivé par l'administrateur : déconnexion et retour au login
  let disabled: boolean;
  try {
    disabled = await authService.isDisabled(user.uid);
  } catch {
    return router.createUrlTree(['/login']);
  }
  if (disabled) {
    await authService.logout();
    return router.createUrlTree(['/login'], { queryParams: { compte: 'desactive' } });
  }

  // 3. Tout est bon : accès autorisé
  return true;
};
