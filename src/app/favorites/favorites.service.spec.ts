
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  FavoritesService,
  FAVORITES_FIREBASE,
} from './favorites.service';

describe('FavoritesService', () => {
  let service: FavoritesService;

  const transactionMock = {
    get: vi.fn(),
    set: vi.fn(),
  };

  const fakeFirebase = {
    auth: {
      currentUser: { uid: 'user-1' } as { uid: string } | null,
    },
    db: {},
    doc: vi.fn(() => ({})),
    getDoc: vi.fn(),
    runTransaction: vi.fn(),
    serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    fakeFirebase.auth.currentUser = { uid: 'user-1' };

    fakeFirebase.getDoc.mockResolvedValue({
      exists: () => false,
      data: () => ({}),
    });

    fakeFirebase.runTransaction.mockImplementation(
      async (
        _db: unknown,
        callback: (transaction: typeof transactionMock) => unknown,
      ) => callback(transactionMock),
    );

    transactionMock.get.mockResolvedValue({
      exists: () => false,
      data: () => ({}),
    });

    TestBed.configureTestingModule({
      providers: [
        FavoritesService,
        {
          provide: FAVORITES_FIREBASE,
          useValue: fakeFirebase,
        },
      ],
    });

    service = TestBed.inject(FavoritesService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return an empty array when no favorites document exists', async () => {
    fakeFirebase.getDoc.mockResolvedValue({
      exists: () => false,
    });

    expect(await service.getFavoriteIds()).toEqual([]);
  });

  it('should return favorite movie IDs', async () => {
    fakeFirebase.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ movieIds: ['inception', 'dune'] }),
    });

    expect(await service.getFavoriteIds()).toEqual([
      'inception',
      'dune',
    ]);
  });

  it('should identify whether a movie is a favorite', async () => {
    fakeFirebase.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ movieIds: ['inception'] }),
    });

    expect(await service.isFavorite('inception')).toBe(true);
    expect(await service.isFavorite('dune')).toBe(false);
  });

  it('should reject access when the user is not authenticated', async () => {
    fakeFirebase.auth.currentUser = null;

    await expect(service.getFavoriteIds()).rejects.toThrow(
      'NOT_AUTHENTICATED',
    );
  });

  it('should add a movie without creating duplicates', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({ movieIds: ['inception'] }),
    });

    await service.addFavorite('inception');

    expect(transactionMock.set).not.toHaveBeenCalled();
  });

  it('should add a new movie to favorites', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({ movieIds: ['inception'] }),
    });

    await service.addFavorite('dune');

    expect(transactionMock.set).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        userId: 'user-1',
        movieIds: ['inception', 'dune'],
      }),
    );
  });

  it('should remove a movie from favorites', async () => {
    transactionMock.get.mockResolvedValue({
      exists: () => true,
      data: () => ({ movieIds: ['inception', 'dune'] }),
    });

    await service.removeFavorite('inception');

    expect(transactionMock.set).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        userId: 'user-1',
        movieIds: ['dune'],
      }),
    );
  });
});

