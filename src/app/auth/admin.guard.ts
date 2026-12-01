import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthService } from './auth.service';

export const adminGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const user = await authService.getCurrentUser();

  if (!user) return router.createUrlTree(['/login']);

  try {
    if (await authService.isActiveAdmin(user.uid)) return true;
  } catch {
    // Sans confirmation du rôle depuis Firestore, l’accès reste fermé.
  }
  return router.createUrlTree(['/home']);
};
