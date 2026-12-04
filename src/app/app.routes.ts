
import type { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';
import { adminGuard } from './auth/admin.guard';

export const routes: Routes = [
  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./auth/register/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./profile/profile.page').then((m) => m.ProfilePage),
  },
  {
    path: 'admin/films/nouveau',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/add-movie.page').then((m) => m.AddMoviePage),
  },
  {
    path: 'admin/utilisateurs',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/users.page').then((m) => m.UsersPage),
  },
  {
    path: 'films',
    loadComponent: () => import('./films/catalog.page').then((m) => m.CatalogPage),
  },
  {
    path: 'films/:id',
    loadComponent: () => import('./films/movie.page').then((m) => m.MoviePage),
  },
  {
    path: 'favorites',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./favorites/favorites.page').then((m) => m.FavoritesPage),
  },
  {
    path: 'playlists',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./playlists/playlists.page').then((m) => m.PlaylistsPage),
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
];

