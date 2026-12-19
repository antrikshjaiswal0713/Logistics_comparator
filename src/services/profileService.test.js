import { describe, it, expect, vi } from 'vitest';
import {
  buildProfilePayload,
  formatProfileError,
  getUserProfile,
  ensureUserProfile,
  updateUserProfile,
} from './profileService';

describe('profileService', () => {
  const sampleUser = {
    id: 'user-uuid-123',
    email: 'seller@shipora.in',
    user_metadata: {
      full_name: 'Aarav Sharma',
      mobile: '9876543210',
    },
  };

  it('builds a normalized profile payload matching auth.users id', () => {
    const payload = buildProfilePayload(sampleUser);
    expect(payload).toEqual({
      id: 'user-uuid-123',
      full_name: 'Aarav Sharma',
      email: 'seller@shipora.in',
      phone: '9876543210',
    });

    const nullablePhone = buildProfilePayload({
      id: 'u2',
      email: 'user@shipora.in',
      user_metadata: { full_name: 'Priya' },
    });
    expect(nullablePhone.phone).toBeNull();
  });

  it('returns existing profile without inserting a duplicate', async () => {
    const existingRow = {
      id: 'user-uuid-123',
      full_name: 'Aarav Sharma',
      email: 'seller@shipora.in',
      phone: '9876543210',
    };

    const insertMock = vi.fn();
    const mockClient = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({ data: existingRow, error: null }),
          })),
        })),
        insert: insertMock,
      })),
    };

    const res = await ensureUserProfile(mockClient, sampleUser);
    expect(res.profile).toEqual(existingRow);
    expect(res.created).toBe(false);
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('inserts a new profile when none exists yet', async () => {
    const insertedRow = {
      id: 'user-uuid-123',
      full_name: 'Aarav Sharma',
      email: 'seller@shipora.in',
      phone: '9876543210',
    };

    const insertMock = vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({ data: insertedRow, error: null }),
      })),
    }));

    const mockClient = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          })),
        })),
        insert: insertMock,
      })),
    };

    const res = await ensureUserProfile(mockClient, sampleUser);
    expect(insertMock).toHaveBeenCalledWith({
      id: 'user-uuid-123',
      full_name: 'Aarav Sharma',
      email: 'seller@shipora.in',
      phone: '9876543210',
    });
    expect(res.created).toBe(true);
    expect(res.profile).toEqual(insertedRow);
  });

  it('handles missing profiles table gracefully without breaking auth', async () => {
    const mockClient = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: null,
              error: { code: '42P01', message: 'relation "public.profiles" does not exist' },
            }),
          })),
        })),
      })),
    };

    const fetched = await getUserProfile(mockClient, 'user-uuid-123');
    expect(fetched.tableMissing).toBe(true);
    expect(fetched.error).toBeNull();

    const ensured = await ensureUserProfile(mockClient, sampleUser);
    expect(ensured.tableMissing).toBe(true);
    expect(ensured.error).toBeNull();
  });

  it('coalesces concurrent ensureUserProfile calls for the same client and user id', async () => {
    let resolveMaybeSingle;
    const maybeSingleMock = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveMaybeSingle = resolve;
        })
    );
    const insertMock = vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({
          data: {
            id: 'user-uuid-123',
            full_name: 'Aarav Sharma',
            email: 'seller@shipora.in',
            phone: '9876543210',
          },
          error: null,
        }),
      })),
    }));

    const mockClient = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: maybeSingleMock,
          })),
        })),
        insert: insertMock,
      })),
    };

    const firstCall = ensureUserProfile(mockClient, sampleUser);
    const secondCall = ensureUserProfile(mockClient, sampleUser);

    resolveMaybeSingle({ data: null, error: null });
    const [res1, res2] = await Promise.all([firstCall, secondCall]);

    expect(maybeSingleMock).toHaveBeenCalledTimes(1);
    expect(insertMock).toHaveBeenCalledTimes(1);
    expect(res1.created).toBe(true);
    expect(res2).toEqual(res1);
  });

  it('returns friendly error messages for RLS and network failures', async () => {
    expect(formatProfileError({ code: '42501', message: 'new row violates row-level security policy' })).toContain(
      'Permission denied'
    );
    expect(formatProfileError(new Error('Failed to fetch'))).toContain('Network error');

    const mockClientRlsError = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          })),
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { code: '42501', message: 'new row violates row-level security policy for table "profiles"' },
            }),
          })),
        })),
      })),
    };

    const res = await ensureUserProfile(mockClientRlsError, sampleUser);
    expect(res.profile).toBeNull();
    expect(res.created).toBe(false);
    expect(res.error).toContain('Permission denied');
  });

  it('updates only full_name and phone scoped strictly to authenticated user id', async () => {
    const updatedRow = {
      id: 'user-uuid-123',
      full_name: 'Aarav Updated',
      email: 'seller@shipora.in',
      phone: '8888777766',
      created_at: '2026-12-10T10:00:00Z',
      updated_at: '2026-12-11T12:00:00Z',
    };

    const maybeSingleMock = vi.fn().mockResolvedValue({ data: updatedRow, error: null });
    const selectMock = vi.fn(() => ({ maybeSingle: maybeSingleMock }));
    const eqMock = vi.fn(() => ({ select: selectMock }));
    const updateMock = vi.fn(() => ({ eq: eqMock }));

    const mockClient = {
      from: vi.fn(() => ({
        update: updateMock,
      })),
    };

    const res = await updateUserProfile(mockClient, sampleUser, {
      fullName: '  Aarav Updated  ',
      phone: '8888777766',
      email: 'attacker@evil.com',
      id: 'other-user-id',
    });

    expect(mockClient.from).toHaveBeenCalledWith('profiles');
    expect(updateMock).toHaveBeenCalledWith({
      full_name: 'Aarav Updated',
      phone: '8888777766',
    });
    expect(eqMock).toHaveBeenCalledWith('id', 'user-uuid-123');
    expect(res).toEqual({ profile: updatedRow, error: null });
  });

  it('creates missing profile row safely when update finds no existing row', async () => {
    const insertedRow = {
      id: 'user-uuid-123',
      full_name: 'New Seller',
      email: 'seller@shipora.in',
      phone: '7777666655',
    };

    const insertMock = vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({ data: insertedRow, error: null }),
      })),
    }));

    const mockClient = {
      from: vi.fn(() => ({
        update: vi.fn(() => ({
          eq: vi.fn(() => ({
            select: vi.fn(() => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
            })),
          })),
        })),
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          })),
        })),
        insert: insertMock,
      })),
    };

    const res = await updateUserProfile(mockClient, sampleUser, {
      fullName: 'New Seller',
      phone: '7777666655',
    });

    expect(insertMock).toHaveBeenCalledWith({
      id: 'user-uuid-123',
      full_name: 'New Seller',
      email: 'seller@shipora.in',
      phone: '7777666655',
    });
    expect(res).toEqual({ profile: insertedRow, error: null });
  });

  it('handles unauthenticated, RLS, and missing-table errors on updateUserProfile', async () => {
    const unauth = await updateUserProfile(null, null, { fullName: 'Test', phone: '9876543210' });
    expect(unauth.error).toContain('signed in');

    const mockRlsClient = {
      from: vi.fn(() => ({
        update: vi.fn(() => ({
          eq: vi.fn(() => ({
            select: vi.fn(() => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: null,
                error: { code: '42501', message: 'permission denied for table profiles' },
              }),
            })),
          })),
        })),
      })),
    };
    const rlsRes = await updateUserProfile(mockRlsClient, sampleUser, {
      fullName: 'Aarav',
      phone: '9876543210',
    });
    expect(rlsRes.profile).toBeNull();
    expect(rlsRes.error).toContain('Permission denied');

    const mockMissingTableClient = {
      from: vi.fn(() => ({
        update: vi.fn(() => ({
          eq: vi.fn(() => ({
            select: vi.fn(() => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: null,
                error: { code: 'PGRST205', message: 'Could not find the table' },
              }),
            })),
          })),
        })),
      })),
    };
    const missingRes = await updateUserProfile(mockMissingTableClient, sampleUser, {
      fullName: 'Aarav',
      phone: '9876543210',
    });
    expect(missingRes.tableMissing).toBe(true);
    expect(missingRes.error).toContain('Profiles table is unavailable');
  });

  it('supports Google OAuth user_metadata.name fallback and nullable phone for new and returning users without duplicates', async () => {
    const googleUser = {
      id: 'google-uuid-456',
      email: 'google.seller@gmail.com',
      user_metadata: {
        name: 'Meera Krishnan',
        avatar_url: 'https://lh3.googleusercontent.com/a/example',
      },
    };

    expect(buildProfilePayload(googleUser)).toEqual({
      id: 'google-uuid-456',
      full_name: 'Meera Krishnan',
      email: 'google.seller@gmail.com',
      phone: null,
    });

    const insertedGoogleRow = {
      id: 'google-uuid-456',
      full_name: 'Meera Krishnan',
      email: 'google.seller@gmail.com',
      phone: null,
    };
    const firstInsertMock = vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({ data: insertedGoogleRow, error: null }),
      })),
    }));

    const firstTimeClient = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          })),
        })),
        insert: firstInsertMock,
      })),
    };

    const createdRes = await ensureUserProfile(firstTimeClient, googleUser);
    expect(createdRes.created).toBe(true);
    expect(createdRes.profile).toEqual(insertedGoogleRow);
    expect(firstInsertMock).toHaveBeenCalledWith({
      id: 'google-uuid-456',
      full_name: 'Meera Krishnan',
      email: 'google.seller@gmail.com',
      phone: null,
    });

    const returningInsertMock = vi.fn();
    const returningClient = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({ data: insertedGoogleRow, error: null }),
          })),
        })),
        insert: returningInsertMock,
      })),
    };

    const returningRes = await ensureUserProfile(returningClient, googleUser);
    expect(returningRes.created).toBe(false);
    expect(returningRes.profile).toEqual(insertedGoogleRow);
    expect(returningInsertMock).not.toHaveBeenCalled();
  });
});
