
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  PlaylistService,
  PLAYLIST_FIREBASE,
} from './playlist.service';

describe('PlaylistService', () => {
  let service: PlaylistService;

  // Mock des opérations d'une transaction Firestore
  const transactionMock = {
    get: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  // Simulation des dépendances Firebase
  const fakeFirebase = {
    auth: {
      currentUser: { uid: 'user-1' } as { uid: string } | null,
    },
    db: {},
    addDoc: vi.fn(),
    collection: vi.fn(() => ({})),
    doc: vi.fn(() => ({})),
    getDocs: vi.fn(),
    query: vi.fn(() => ({})),
    runTransaction: vi.fn(),
    serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
    where: vi.fn(() => ({})),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Réinitialiser l'utilisateur connecté
    fakeFirebase.auth.currentUser = { uid: 'user-1' };

    // Simuler la création d'une playlist
    fakeFirebase.addDoc.mockResolvedValue({
      id: 'playlist-1',
    });

    // Simuler une liste de playlists vide
    fakeFirebase.getDocs.mockResolvedValue({
      docs: [],
    });

    // Simuler les transactions Firestore
    fakeFirebase.runTransaction.mockImplementation(
      async (
        _db: unknown,
        callback: (transaction: typeof transactionMock) => unknown,
      ) => callback(transactionMock),
    );

    // Simuler une playlist existante appartenant à user-1
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({
        userId: 'user-1',
        name: 'Science-fiction',
        movieIds: ['interstellar'],
      }),
    });

    TestBed.configureTestingModule({
      providers: [
        PlaylistService,
        {
          provide: PLAYLIST_FIREBASE,
          useValue: fakeFirebase,
        },
      ],
    });

    service = TestBed.inject(PlaylistService);
  });

  // --------------------------------------------------
  // Tests généraux
  // --------------------------------------------------

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should reject access when the user is not authenticated', async () => {
    fakeFirebase.auth.currentUser = null;

    await expect(service.getPlaylists()).rejects.toThrow(
      'NOT_AUTHENTICATED',
    );
  });

  // --------------------------------------------------
  // Tests de récupération des playlists
  // --------------------------------------------------

  it('should return an empty array when the user has no playlists', async () => {
    fakeFirebase.getDocs.mockResolvedValue({
      docs: [],
    });

    expect(await service.getPlaylists()).toEqual([]);
  });

  it('should return the playlists of the connected user', async () => {
    fakeFirebase.getDocs.mockResolvedValue({
      docs: [
        {
          id: 'playlist-1',
          data: () => ({
            userId: 'user-1',
            name: 'Science-fiction',
            movieIds: ['interstellar', 'dune'],
          }),
        },
      ],
    });

    expect(await service.getPlaylists()).toEqual([
      {
        id: 'playlist-1',
        userId: 'user-1',
        name: 'Science-fiction',
        movieIds: ['interstellar', 'dune'],
        createdAt: undefined,
        updatedAt: undefined,
      },
    ]);

    expect(fakeFirebase.where).toHaveBeenCalledWith(
      'userId',
      '==',
      'user-1',
    );
  });

  // --------------------------------------------------
  // Tests de création des playlists
  // --------------------------------------------------

  it('should create a playlist', async () => {
    const id = await service.createPlaylist('Science-fiction');

    expect(id).toBe('playlist-1');

    expect(fakeFirebase.addDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        userId: 'user-1',
        name: 'Science-fiction',
        movieIds: [],
      }),
    );
  });

  it('should trim the playlist name when creating it', async () => {
    await service.createPlaylist('  Mes films  ');

    expect(fakeFirebase.addDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        name: 'Mes films',
      }),
    );
  });

  it('should reject an empty playlist name', async () => {
    await expect(
      service.createPlaylist('   '),
    ).rejects.toThrow('INVALID_PLAYLIST_NAME');

    expect(fakeFirebase.addDoc).not.toHaveBeenCalled();
  });

  // --------------------------------------------------
  // Tests de renommage
  // --------------------------------------------------

  it('should rename a playlist', async () => {
    await service.renamePlaylist(
      'playlist-1',
      'Mes classiques',
    );

    expect(transactionMock.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        name: 'Mes classiques',
      }),
    );
  });

  it('should reject renaming a playlist with an empty name', async () => {
    await expect(
      service.renamePlaylist('playlist-1', '   '),
    ).rejects.toThrow('INVALID_PLAYLIST_NAME');

    expect(fakeFirebase.runTransaction).not.toHaveBeenCalled();
  });

  it('should reject renaming another user playlist', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({
        userId: 'user-2',
        name: 'Private playlist',
        movieIds: [],
      }),
    });

    await expect(
      service.renamePlaylist('playlist-1', 'New name'),
    ).rejects.toThrow('UNAUTHORIZED_PLAYLIST');

    expect(transactionMock.update).not.toHaveBeenCalled();
  });

  it('should reject renaming a nonexistent playlist', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => false,
    });

    await expect(
      service.renamePlaylist('playlist-1', 'New name'),
    ).rejects.toThrow('PLAYLIST_NOT_FOUND');
  });

  // --------------------------------------------------
  // Tests de suppression
  // --------------------------------------------------

  it('should delete a playlist', async () => {
    await service.deletePlaylist('playlist-1');

    expect(transactionMock.delete).toHaveBeenCalledWith(
      expect.anything(),
    );
  });

  it('should reject deleting another user playlist', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({
        userId: 'user-2',
        name: 'Private playlist',
        movieIds: [],
      }),
    });

    await expect(
      service.deletePlaylist('playlist-1'),
    ).rejects.toThrow('UNAUTHORIZED_PLAYLIST');

    expect(transactionMock.delete).not.toHaveBeenCalled();
  });

  it('should reject deleting a nonexistent playlist', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => false,
    });

    await expect(
      service.deletePlaylist('playlist-1'),
    ).rejects.toThrow('PLAYLIST_NOT_FOUND');
  });

  // --------------------------------------------------
  // Tests d'ajout de films
  // --------------------------------------------------

  it('should add a movie to a playlist', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({
        userId: 'user-1',
        movieIds: ['interstellar'],
      }),
    });

    await service.addMovieToPlaylist(
      'playlist-1',
      'dune',
    );

    expect(transactionMock.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        movieIds: ['interstellar', 'dune'],
      }),
    );
  });

  it('should not add a duplicate movie', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({
        userId: 'user-1',
        movieIds: ['interstellar'],
      }),
    });

    await service.addMovieToPlaylist(
      'playlist-1',
      'interstellar',
    );

    expect(transactionMock.update).not.toHaveBeenCalled();
  });

  it('should reject an empty movie ID', async () => {
    await expect(
      service.addMovieToPlaylist('playlist-1', '   '),
    ).rejects.toThrow('INVALID_MOVIE_ID');
  });

  it('should reject adding a movie to another user playlist', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({
        userId: 'user-2',
        movieIds: [],
      }),
    });

    await expect(
      service.addMovieToPlaylist('playlist-1', 'dune'),
    ).rejects.toThrow('UNAUTHORIZED_PLAYLIST');
  });

  it('should reject adding a movie to a nonexistent playlist', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => false,
    });

    await expect(
      service.addMovieToPlaylist('playlist-1', 'dune'),
    ).rejects.toThrow('PLAYLIST_NOT_FOUND');
  });

  // --------------------------------------------------
  // Tests de retrait de films
  // --------------------------------------------------

  it('should remove a movie from a playlist', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({
        userId: 'user-1',
        movieIds: ['interstellar', 'dune'],
      }),
    });

    await service.removeMovieFromPlaylist(
      'playlist-1',
      'interstellar',
    );

    expect(transactionMock.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        movieIds: ['dune'],
      }),
    );
  });

  it('should reject removing a movie from another user playlist', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({
        userId: 'user-2',
        movieIds: ['interstellar'],
      }),
    });

    await expect(
      service.removeMovieFromPlaylist(
        'playlist-1',
        'interstellar',
      ),
    ).rejects.toThrow('UNAUTHORIZED_PLAYLIST');
  });

  it('should reject removing a movie from a nonexistent playlist', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => false,
    });

    await expect(
      service.removeMovieFromPlaylist(
        'playlist-1',
        'interstellar',
      ),
    ).rejects.toThrow('PLAYLIST_NOT_FOUND');
  });
});

