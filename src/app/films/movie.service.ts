import { Injectable } from '@angular/core';
import { addDoc, collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, updateDoc } from 'firebase/firestore';
import type { DocumentData, DocumentSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import type { Movie } from './movie-catalog';

const collectionName = 'movies';
type EditableMovie = Omit<Movie, 'id' | 'order' | 'backdrop'>;

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function readMovie(snapshot: DocumentSnapshot): Movie | undefined {
  const data: DocumentData | undefined = snapshot.data();
  if (!data) return undefined;

  const { title, year, genres, cast, director, minutes, synopsis, poster, backdrop, order } = data;
  if (
    typeof title !== 'string' || !title.trim() ||
    typeof year !== 'number' || !isStringList(genres) || !isStringList(cast) ||
    typeof director !== 'string' || typeof minutes !== 'number' ||
    typeof synopsis !== 'string' || typeof poster !== 'string'
  ) {
    return undefined;
  }

  return {
    id: snapshot.id,
    title, year, genres, cast, director, minutes, synopsis, poster,
    backdrop: typeof backdrop === 'string' ? backdrop : undefined,
    order: typeof order === 'number' && Number.isFinite(order) ? order : undefined,
  };
}

@Injectable({ providedIn: 'root' })
export class MovieService {
  async getMovies(): Promise<Movie[]> {
    const snapshot = await getDocsFromServer(collection(db, collectionName));
    const movies = snapshot.docs.map(readMovie).filter((movie) => movie !== undefined);

    // Les films sans ordre explicite restent visibles après le catalogue de départ.
    return movies.sort((first, second) =>
      (first.order ?? Number.MAX_SAFE_INTEGER) - (second.order ?? Number.MAX_SAFE_INTEGER) ||
      first.title.localeCompare(second.title, 'fr') ||
      first.id.localeCompare(second.id));
  }

  async getMovie(id: string): Promise<Movie | undefined> {
    const snapshot = await getDocFromServer(doc(db, collectionName, id));
    return readMovie(snapshot);
  }

  async addMovie(movie: EditableMovie): Promise<string> {
    const reference = await addDoc(collection(db, collectionName), movie);
    return reference.id;
  }

  async updateMovie(id: string, movie: EditableMovie): Promise<void> {
    await updateDoc(doc(db, collectionName, id), movie);
  }

  async deleteMovie(id: string): Promise<void> {
    await deleteDoc(doc(db, collectionName, id));
  }
}
