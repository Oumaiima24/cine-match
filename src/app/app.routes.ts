
import type { Routes } from '@angular/router';

import { authGuard } from './auth/auth.guard';
import { adminGuard } from './auth/admin.guard';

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

  // Favoris de l'utilisateur
  {
    path: 'favorites',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./favorites/favorites.page').then((m) => m.FavoritesPage),
  },

  // Smart Matching
  {
    path: 'matching',
    canActivate: [authGuard],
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
