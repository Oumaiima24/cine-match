
import type { Routes } from '@angular/router';

import { authGuard } from './auth/auth.guard';
import { userGuard } from './auth/user.guard';

export const routes: Routes = [
  // Accueil
  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./home/home.page').then((m) => m.HomePage),
  },

  // Inscription
  {
    path: 'register',
    loadComponent: () =>
      import('./auth/register/register.page').then((m) => m.RegisterPage),
  },

  // Connexion
  {
    path: 'login',
    loadComponent: () =>
      import('./auth/login/login.page').then((m) => m.LoginPage),
  },

  // Profil utilisateur : utilisateurs uniquement
  {
    path: 'profile',
    canActivate: [authGuard, userGuard],
    loadComponent: () =>
      import('./profile/profile.page').then((m) => m.ProfilePage),
  },

  // Catalogue des films : utilisateurs uniquement
  {
    path: 'films',
    canActivate: [authGuard, userGuard],
    loadComponent: () =>
      import('./films/catalog.page').then((m) => m.CatalogPage),
  },

  // Détails d'un film : utilisateurs uniquement
  {
    path: 'films/:id',
    canActivate: [authGuard, userGuard],
    loadComponent: () =>
      import('./films/movie.page').then((m) => m.MoviePage),
  },

  // Favoris : utilisateurs uniquement
  {
    path: 'favorites',
    canActivate: [authGuard, userGuard],
    loadComponent: () =>
      import('./favorites/favorites.page').then((m) => m.FavoritesPage),
  },

  // Smart Matching : utilisateurs uniquement
  {
    path: 'matching',
    canActivate: [authGuard, userGuard],
    loadComponent: () =>
      import('./matching/matching.page').then((m) => m.MatchingPage),
  },

  // Liste des playlists : utilisateurs uniquement
  {
    path: 'playlists',
    canActivate: [authGuard, userGuard],
    loadComponent: () =>
      import('./playlists/playlists.page').then((m) => m.PlaylistsPage),
  },

  // Détails d'une playlist : utilisateurs uniquement
  {
    path: 'playlists/:id',
    canActivate: [authGuard, userGuard],
    loadComponent: () =>
      import('./playlists/playlist-detail.page').then(
        (m) => m.PlaylistDetailPage
      ),
  },

  // Redirection par défaut
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
];
