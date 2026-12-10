import { describe, expect, it, beforeEach } from 'vitest';
import { handleOfflineRequest } from './offlineAdapter';

const memoryStorage: Record<string, string> = {};
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => memoryStorage[k] ?? null,
    setItem: (k: string, v: string) => {
      memoryStorage[k] = v;
    },
    removeItem: (k: string) => {
      delete memoryStorage[k];
    },
  },
  configurable: true,
});

describe('Offline / GitHub Pages Demo Adapter', () => {
  beforeEach(() => {
    for (const k of Object.keys(memoryStorage)) delete memoryStorage[k];
  });

  it('seeds all 38 Tamil Nadu districts', async () => {
    const districts = await handleOfflineRequest<any[]>('/vetri/districts', {}, null);
    expect(districts.length).toBe(38);
    expect(districts.some((d) => d.id === 'TN-MDU' && d.name_ta === 'மதுரை')).toBe(true);
  });

  it('enforces 1-year Auto-Archive read-only mode on VTN-PRJ-2024-099', async () => {
    const user = { id: 'USR-CIT-VER', is_kyc_verified: true, role: 'CITIZEN_VERIFIED' };
    await expect(
      handleOfflineRequest(
        '/vetri/projects/VTN-PRJ-2024-099/feedback',
        { method: 'POST', body: JSON.stringify({ stance: 'SUPPORT', rating_overall: 5, body: 'Test' }) },
        user
      )
    ).rejects.toThrow(/Archive Mode/);
  });

  it('triggers live 10K Tier-1 and 5L Tier-2 Assembly escalation with deduplication', async () => {
    const user = { id: 'USR-CIT-VER', is_kyc_verified: true, role: 'CITIZEN_VERIFIED' };

    const r10k = await handleOfflineRequest<any>('/makkal/demands/DEM-001/sign', { method: 'POST' }, user);
    expect(r10k.signature_count).toBe(10000);
    expect(r10k.escalation_tier).toBe('TIER_1_10K_GOVT');
    expect(r10k.milestone_triggered).toBe('TIER_1_10K_GOVT');

    // Duplicate sign blocked
    await expect(handleOfflineRequest('/makkal/demands/DEM-001/sign', { method: 'POST' }, user)).rejects.toThrow(
      /already endorsed/
    );

    const r5l = await handleOfflineRequest<any>('/makkal/demands/DEM-003/sign', { method: 'POST' }, user);
    expect(r5l.signature_count).toBe(500000);
    expect(r5l.escalation_tier).toBe('TIER_2_5L_ASSEMBLY');
    expect(r5l.milestone_triggered).toBe('TIER_2_5L_ASSEMBLY');
  });

  it('returns ranked Action Cockpit gaps and 5-Q Investigation Dossier', async () => {
    const exec = { id: 'USR-EXEC', is_official: true, role: 'EXECUTIVE_VIEWER' };
    const cockpit = await handleOfflineRequest<any>('/cockpit/attention-queue?preset=all_critical', {}, exec);
    expect(cockpit.items.length).toBeGreaterThanOrEqual(4);
    expect(cockpit.presets.length).toBe(8);

    const dossier = await handleOfflineRequest<any>('/cockpit/dossier/PROJECT/VTN-PRJ-2026-001', {}, exec);
    expect(dossier.q4_accountability.primary_contact).toBeTruthy();
    expect(dossier.q5_ai_solutions.active_go_citations.length).toBeGreaterThanOrEqual(1);
  });
});
