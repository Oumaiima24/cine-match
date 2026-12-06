
import { Injectable } from '@angular/core';
import {
  collection,
  getDocs,
  query,
  where,
} from 'firebase/firestore';

import { auth, db } from '../firebase';
import { movies, Movie } from '../films/movie-catalog';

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

  private jaccard<T>(a: Set<T>, b: Set<T>): number {
    if (a.size === 0 || b.size === 0) {
      return 0;
    }

    const intersection = [...a].filter(item => b.has(item)).length;
    const union = new Set([...a, ...b]).size;

    return union === 0 ? 0 : intersection / union;
  }

  private getUserMovies(movieIds: string[]): Movie[] {
    return movies.filter(movie => movieIds.includes(movie.id));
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
    myMovieIds: string[],
    otherMovieIds: string[]
  ): number {

    const myMovies = this.getUserMovies(myMovieIds);
    const otherMovies = this.getUserMovies(otherMovieIds);

    const favoriteScore = this.jaccard(
      new Set(myMovieIds),
      new Set(otherMovieIds)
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

      const [profilesSnapshot, favoritesSnapshot] =
        await Promise.all([
          getDocs(profilesQuery),
          getDocs(favoritesQuery),
        ]);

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

      if (myMovieIds.length === 0) {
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

        if (otherMovieIds.length === 0) {
          console.log('MATCHING : Aucun favori pour ce profil');
          return;
        }

        const compatibility = this.calculateCompatibility(
          myMovieIds,
          otherMovieIds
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

          const sharedMovies = this.getUserMovies(sharedIds);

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
