import { test, expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const fixturePath = path.join(root, 'qualification/fixtures/panchang-swiss-reference-2026-12-18.json');

test.describe('Independent Panchang reference qualification', () => {
  test('Swiss fixture passes coordinate-frame and transition-root integrity checks', () => {
    const result = spawnSync('npx', ['tsx', 'qualification/panchang-reference-runner.ts'], {
      cwd: root,
      env: { ...process.env, TZ: 'UTC' },
      encoding: 'utf8',
      timeout: 120_000,
    });
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr || result.stdout).toBe(0);
    const report = JSON.parse(result.stdout);
    expect(report.mode).toBe('fixture-integrity');
    expect(report.failures).toEqual([]);
    expect(report.status).toBe('PASS');
  });

  test('reference case keeps UTC, IST, frame, and solar conventions explicit', () => {
    const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
    expect(fixture.schema).toBe('cosmictantra-panchang-swiss-reference-v2');
    expect(fixture.instant.utc).toBe('2026-12-18T05:44:00.000Z');
    expect(fixture.instant.tt_equivalent.input_time_scale).toBe('TT');
    expect(fixture.instant.tt_equivalent.julian_day_tt).toBeCloseTo(2461392.7396909655, 10);
    expect(fixture.location.latitude_deg).toBe(23.7957);
    expect(fixture.location.longitude_deg).toBe(86.4304);
    expect(fixture.time_scale.delta_t_seconds).toBeCloseTo(69.29942009126181, 8);
    expect(fixture.instant.ayanamsha.true_minus_mean_arcsec).toBeGreaterThan(9.6);
    expect(fixture.instant.ayanamsha.true_minus_mean_arcsec).toBeLessThan(9.61);
    for (const row of fixture.epoch_ayanamsha) {
      expect(row.input_time_scale).toBe('TT');
      expect((row.julian_day_tt - row.julian_day_ut) * 86400).toBeCloseTo(row.delta_t_seconds, 6);
      expect(Math.abs(row.ut_equivalent_check.mean_tt_minus_ut_arcsec)).toBeLessThanOrEqual(1e-6);
      expect(Math.abs(row.ut_equivalent_check.true_tt_minus_ut_arcsec)).toBeLessThanOrEqual(1e-6);
    }

    const roots = fixture.consistent_transition_roots.direct;
    expect(roots.find((root: any) => root.kind === 'tithi').ist).toContain('23:14:42.509+05:30');
    expect(roots.find((root: any) => root.kind === 'nakshatra').ist).toContain('16:10:23.147+05:30');
    expect(roots.find((root: any) => root.kind === 'yoga').ist).toContain('12:19:03.884+05:30');
    expect(roots.find((root: any) => root.kind === 'karana').ist).toContain('11:27:15.991+05:30');

    const almanac = fixture.solar_events.almanac_upper_limb_with_refraction;
    expect(almanac.find((event: any) => event.event === 'rise').ist).toContain('06:20:19.730+05:30');
    expect(almanac.find((event: any) => event.event === 'set').ist).toContain('17:01:07.873+05:30');
    const hindu = fixture.solar_events.hindu_center_no_refraction_geocentric;
    expect(hindu.find((event: any) => event.event === 'rise').ist).toContain('06:24:35.774+05:30');
    expect(hindu.find((event: any) => event.event === 'set').ist).toContain('16:56:51.815+05:30');
    expect(fixture.invalid_mixed_frame_diagnostic.warning).toContain('NOT a valid alternative Lahiri convention');
  });
});
