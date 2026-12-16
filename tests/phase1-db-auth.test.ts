import { describe, it, expect } from 'vitest';
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
} from '../utils/auth/session';

describe('Signed Session Auth', () => {
  it('hashes and verifies passwords in constant time', () => {
    const hash = hashPassword('MySecretPassword#2026');
    expect(hash).toContain(':');
    expect(verifyPassword('MySecretPassword#2026', hash)).toBe(true);
    expect(verifyPassword('WrongPassword', hash)).toBe(false);
    expect(verifyPassword('anything', null)).toBe(false);
    expect(verifyPassword('anything', 'malformed')).toBe(false);
  });

  it('creates and verifies HMAC-signed session tokens and rejects tampering/expiry', () => {
    const token = createSessionToken({
      id: 'usr-1',
      email: 'Admin@car.da.gov.ph',
      role: 'admin',
      fullName: 'Admin User',
    });

    const verified = verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.email).toBe('admin@car.da.gov.ph');
    expect(verified?.role).toBe('admin');

    const [, sig] = token.split('.');
    const fakePayload = Buffer.from(
      JSON.stringify({ sub: 'usr-1', email: 'super.admin@car.da.gov.ph', role: 'super_admin', exp: 9999999999 })
    ).toString('base64url');
    expect(verifySessionToken(`${fakePayload}.${sig}`)).toBeNull();

    const expired = createSessionToken(
      { id: 'usr-1', email: 'a@b.c', role: 'staff', fullName: 'S' },
      -10
    );
    expect(verifySessionToken(expired)).toBeNull();
  });
});
