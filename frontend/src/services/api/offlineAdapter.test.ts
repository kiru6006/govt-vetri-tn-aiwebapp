import { describe, expect, it } from 'vitest';
import { handleOfflineRequest } from './offlineAdapter';

const EXEC_USER = { id: 'USR-EXEC', role: 'EXECUTIVE_VIEWER', is_official: true };
const COLLECTOR_MDU = { id: 'USR-COLL', role: 'DISTRICT_COLLECTOR', is_official: true, district_id: 'TN-MDU' };

describe('offlineAdapter command-summary & category reconciliation', () => {
  it('reconciles statewide totals without double-counting and marks unavailable categories', async () => {
    const res = await handleOfflineRequest<any>('/cockpit/command-summary', {}, EXEC_USER);
    const st = res.statewide_status;
    expect(st.total).toBe(st.critical + st.warning + st.on_track + st.completed);

    const avail = res.categories.filter((c: any) => c.has_data);
    const unavail = res.categories.filter((c: any) => !c.has_data);
    expect(avail.reduce((s: number, c: any) => s + c.total, 0)).toBe(st.total);
    expect(unavail.length).toBeGreaterThanOrEqual(6);
    for (const c of unavail) {
      expect(c.status).toBe('UNAVAILABLE');
      expect(c.total).toBeNull();
    }
  });

  it('scopes District Collector category detail strictly to Madurai', async () => {
    const detail = await handleOfflineRequest<any>('/cockpit/category/public_grievances', {}, COLLECTOR_MDU);
    expect(detail.records.length).toBeGreaterThan(0);
    for (const r of detail.records) {
      expect(r.district).toBe('Madurai');
    }
  });
});
