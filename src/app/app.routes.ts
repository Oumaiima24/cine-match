
import type { Routes } from '@angular/router';

import { authGuard } from './auth/auth.guard';
import { adminGuard } from './auth/admin.guard';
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

  // Profil utilisateur
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./profile/profile.page').then((m) => m.ProfilePage),
  },

  // Administration : ajouter un film
  {
    path: 'admin/films/nouveau',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./admin/add-movie.page').then((m) => m.AddMoviePage),
  },

  {
    path: 'admin/films/:id/modifier',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./admin/add-movie.page').then((m) => m.AddMoviePage),
  },

  // Administration : gérer les utilisateurs
  {
    path: 'admin/utilisateurs',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./admin/users.page').then((m) => m.UsersPage),
  },

  // Catalogue des films
  {
    path: 'films',
    loadComponent: () =>
      import('./films/catalog.page').then((m) => m.CatalogPage),
  },

  // Détails d'un film
  {
    path: 'films/:id',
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

  // Liste des playlists
  {
    path: 'playlists',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./playlists/playlists.page').then((m) => m.PlaylistsPage),
  },

  // Détails d'une playlist
  {
    path: 'playlists/:id',
    canActivate: [authGuard],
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
