import { describe, expect, it } from 'vitest';
import { can, getLandingRoute } from './policy';

describe('Role-Aware Capability Policy (Spec v3/v4)', () => {
  it('routes every role to its dedicated workspace landing route', () => {
    expect(getLandingRoute('ANONYMOUS')).toBe('/');
    expect(getLandingRoute('CITIZEN_VERIFIED')).toBe('/citizen/dashboard');
    expect(getLandingRoute('NODAL_OFFICER')).toBe('/official/nodal');
    expect(getLandingRoute('DISTRICT_COLLECTOR')).toBe('/official/cockpit');
    expect(getLandingRoute('EXECUTIVE_VIEWER')).toBe('/official/executive');
    expect(getLandingRoute('AI_MODERATOR')).toBe('/official/moderation');
    expect(getLandingRoute('CONTENT_ADMIN')).toBe('/official/cms');
    expect(getLandingRoute('LA_SECRETARIAT')).toBe('/official/assembly');
    expect(getLandingRoute('SUPER_ADMIN')).toBe('/official/admin');
  });

  it('enforces least-privilege capabilities across roles', () => {
    const contentAdmin: any = { role: 'CONTENT_ADMIN' };
    expect(can(contentAdmin, 'cms:draft')).toBe(true);
    expect(can(contentAdmin, 'cms:publish')).toBe(false);
    expect(can(contentAdmin, 'atr:publish')).toBe(false);

    const moderator: any = { role: 'AI_MODERATOR' };
    expect(can(moderator, 'moderation:decide')).toBe(true);
    expect(can(moderator, 'directive:issue')).toBe(false);
    expect(can(moderator, 'cockpit:read')).toBe(false);

    const citizenReg: any = { role: 'CITIZEN_REGISTERED' };
    expect(can(citizenReg, 'citizen:submit')).toBe(true);
    expect(can(citizenReg, 'citizen:endorse')).toBe(false);
  });
});
