
import { Injectable } from '@angular/core';
import {
  collection,
  getDocs,
  query,
  where,
} from 'firebase/firestore';

import { auth, db } from '../firebase';
import type { Movie } from '../films/movie-catalog';
import { MovieService } from '../films/movie.service';

export interface MatchingProfile {
  uid: string;
  nom: string;
  prenom: string;
  photo: string;
  active: boolean;
  role: 'user';
}

interface MatchingFavorites {
  uid?: string;
  userId?: string;
  movieIds?: string[];
  active?: boolean;
}

export interface MatchingResult {
  user: MatchingProfile;
  compatibility: number;
  sharedMovies: Movie[];
  sharedGenres: string[];
}

@Injectable({
  providedIn: 'root',
})
export class MatchingService {
  constructor(private movieService: MovieService) {}

  private jaccard<T>(a: Set<T>, b: Set<T>): number {
    if (a.size === 0 || b.size === 0) {
      return 0;
    }

    const intersection = [...a].filter(item => b.has(item)).length;
    const union = new Set([...a, ...b]).size;

    return union === 0 ? 0 : intersection / union;
  }

  private getGenres(userMovies: Movie[]): Set<string> {
    return new Set(
      userMovies.flatMap(movie =>
        movie.genres.map(genre => genre.trim().toLowerCase())
      )
    );
  }

  private getActors(userMovies: Movie[]): Set<string> {
    return new Set(
      userMovies.flatMap(movie =>
        movie.cast.map(actor => actor.trim().toLowerCase())
      )
    );
  }

  private getAverageYear(userMovies: Movie[]): number {
    if (userMovies.length === 0) {
      return 0;
    }

    const total = userMovies.reduce(
      (sum, movie) => sum + movie.year,
      0
    );

    return total / userMovies.length;
  }

  private calculateCompatibility(
    myMovies: Movie[],
    otherMovies: Movie[]
  ): number {

    const favoriteScore = this.jaccard(
      new Set(myMovies.map(movie => movie.id)),
      new Set(otherMovies.map(movie => movie.id))
    );

    const genreScore = this.jaccard(
      this.getGenres(myMovies),
      this.getGenres(otherMovies)
    );

    const actorScore = this.jaccard(
      this.getActors(myMovies),
      this.getActors(otherMovies)
    );

    const myAverageYear = this.getAverageYear(myMovies);
    const otherAverageYear = this.getAverageYear(otherMovies);

    const yearScore =
      myAverageYear === 0 || otherAverageYear === 0
        ? 0
        : Math.max(
            0,
            1 - Math.abs(myAverageYear - otherAverageYear) / 40
          );

    const total =
      favoriteScore * 0.40 +
      genreScore * 0.30 +
      actorScore * 0.20 +
      yearScore * 0.10;

    return Math.round(total * 100);
  }

  async getMatches(): Promise<MatchingResult[]> {

    console.log('========== MATCHING DEBUG ==========');
    console.log('MATCHING 1 : Début');

    const currentUser = auth.currentUser;

    if (!currentUser) {
      console.error('MATCHING ERREUR : utilisateur non connecté');
      throw new Error('NOT_AUTHENTICATED');
    }

    console.log('MATCHING 2 : UID connecté', currentUser.uid);

    const profilesQuery = query(
      collection(db, 'matchingProfiles'),
      where('active', '==', true),
      where('role', '==', 'user')
    );

    const favoritesQuery = query(
      collection(db, 'matchingFavorites'),
      where('active', '==', true)
    );

    try {
      console.log('MATCHING 3 : Requêtes Firebase lancées');

      const [profilesSnapshot, favoritesSnapshot, catalog] =
        await Promise.all([
          getDocs(profilesQuery),
          getDocs(favoritesQuery),
          this.movieService.getMovies(),
        ]);
      const moviesById = new Map(catalog.map(movie => [movie.id, movie]));
      const getMovies = (ids: string[]) => ids
        .map(id => moviesById.get(id))
        .filter((movie): movie is Movie => movie !== undefined);

      console.log(
        'MATCHING 4 : Nombre de profils',
        profilesSnapshot.size
      );

      console.log(
        'MATCHING 5 : Nombre de documents favoris',
        favoritesSnapshot.size
      );

      const favoritesMap = new Map<string, string[]>();

      favoritesSnapshot.docs.forEach(document => {
        const data = document.data() as MatchingFavorites;

        const uid = data.uid || data.userId || document.id;

        const movieIds = Array.isArray(data.movieIds)
          ? [...new Set(data.movieIds)]
          : [];

        favoritesMap.set(uid, movieIds);

        console.log(
          'MATCHING FAVORIS :',
          uid,
          movieIds
        );
      });

      const myMovieIds =
        favoritesMap.get(currentUser.uid) || [];

      console.log(
        'MATCHING 6 : Mes favoris',
        myMovieIds
      );

      const myMovies = getMovies(myMovieIds);
      if (myMovies.length === 0) {
        console.warn(
          'MATCHING : Aucun favori trouvé pour le compte connecté'
        );
        return [];
      }

      const results: MatchingResult[] = [];

      profilesSnapshot.docs.forEach(document => {

        const profile = {
          ...document.data(),
          uid: document.id,
        } as MatchingProfile;

        console.log(
          'MATCHING PROFIL :',
          profile.uid,
          profile.prenom,
          profile.nom
        );

        if (profile.uid === currentUser.uid) {
          console.log('MATCHING : Profil personnel ignoré');
          return;
        }

        if (!profile.active || profile.role !== 'user') {
          console.log('MATCHING : Profil inactif ou non utilisateur');
          return;
        }

        const otherMovieIds =
          favoritesMap.get(profile.uid) || [];

        console.log(
          'MATCHING FAVORIS AUTRE UTILISATEUR :',
          profile.uid,
          otherMovieIds
        );

        const otherMovies = getMovies(otherMovieIds);
        if (otherMovies.length === 0) {
          console.log('MATCHING : Aucun favori pour ce profil');
          return;
        }

        const compatibility = this.calculateCompatibility(
          myMovies,
          otherMovies
        );

        console.log(
          'MATCHING 7 : Score',
          profile.prenom,
          profile.nom,
          compatibility + '%'
        );

        if (compatibility > 75) {

          const sharedIds = myMovieIds.filter(id =>
            otherMovieIds.includes(id)
          );

          const sharedMovies = getMovies(sharedIds);

          const sharedGenres = [
            ...this.getGenres(sharedMovies),
          ];

          results.push({
            user: profile,
            compatibility,
            sharedMovies,
            sharedGenres,
          });

          console.log('MATCHING : Profil ajouté aux résultats');
        } else {
          console.log('MATCHING : Score inférieur ou égal à 75 %');
        }
      });

      results.sort(
        (a, b) => b.compatibility - a.compatibility
      );

      console.log('MATCHING 8 : Résultats finaux', results);
      console.log('========== FIN MATCHING ==========');

      return results;

    } catch (error) {
      console.error(
        'MATCHING ERREUR FIREBASE :',
        error
      );

      throw error;
    }
  }
}
