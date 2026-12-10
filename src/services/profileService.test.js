import { describe, it, expect, vi } from 'vitest';
import {
  buildProfilePayload,
  formatProfileError,
  getUserProfile,
  ensureUserProfile,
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
});
