import { readFileSync } from 'node:fs';
import { movies } from '../src/app/films/movie-catalog.ts';

const [projectId, mode] = process.argv.slice(2);
const useEmulator = mode === '--emulator';
const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080';

if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId ?? '') ||
    (mode !== undefined && !useEmulator) ||
    (useEmulator && (!projectId.startsWith('demo-') || !/^127\.0\.0\.1:\d{1,5}$/.test(emulatorHost)))) {
  console.error('Usage : node scripts/seed-movies.mjs <projet-firebase> [--emulator]');
  process.exit(1);
}

const headers = { 'Content-Type': 'application/json' };
if (useEmulator) {
  // Jeton de l'émulateur local, utilisé uniquement avec un projet demo-*.
  headers.Authorization = 'Bearer owner';
} else {
  const token = process.stdin.isTTY ? '' : readFileSync(0, 'utf8').trim();
  if (!token) {
    console.error('Fournis un jeton Google Cloud via l’entrée standard. Voir le README.');
    process.exit(1);
  }
  headers.Authorization = 'Bearer ' + token;
}

const host = useEmulator ? 'http://' + emulatorHost : 'https://firestore.googleapis.com';
const collection = host + '/v1/projects/' + projectId + '/databases/(default)/documents/movies';

function firestoreValue(value) {
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(firestoreValue) } };
  }
  if (typeof value === 'number') {
    return { integerValue: String(value) };
  }
  return { stringValue: value };
}

for (const [index, { id, ...movie }] of movies.entries()) {
  const url = new URL(collection);
  url.searchParams.set('documentId', id);
  const fields = Object.fromEntries(
    Object.entries({ ...movie, order: index + 1 })
      .map(([name, value]) => [name, firestoreValue(value)]),
  );
  const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ fields }) });

  if (response.status === 409) {
    console.log(id + ' : déjà présent');
    continue;
  }
  if (!response.ok) {
    const { error } = await response.json();
    throw new Error(id + ' : ' + (error?.message ?? response.statusText));
  }
  console.log(id + ' : créé');
}
