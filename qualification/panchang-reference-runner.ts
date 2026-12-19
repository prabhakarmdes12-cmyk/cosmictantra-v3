/**
 * Independent Panchang reference-fixture checker and opt-in production audit.
 *
 * Default mode validates the Swiss fixture itself and is suitable for CI:
 *   npx tsx qualification/panchang-reference-runner.ts
 *
 * Production comparison mode intentionally exits non-zero when the current
 * implementation differs from the reference. It is an audit command, not a
 * replacement for the versioned regression suite:
 *   npx tsx qualification/panchang-reference-runner.ts --compare-production
 */
import fs from 'node:fs';
import path from 'node:path';

const fixturePath = path.resolve('qualification/fixtures/panchang-swiss-reference-2026-12-18.json');
const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

function validateFixture(): string[] {
  const failures: string[] = [];
  const instant = fixture.instant;
  if (fixture.schema !== 'cosmictantra-panchang-swiss-reference-v2') failures.push('schema');
  if (!instant?.bodies?.Sun || !instant?.bodies?.Moon) failures.push('missing Sun/Moon positions');
  for (const [name, body] of Object.entries<any>(instant?.bodies ?? {})) {
    if (Math.abs(body.direct_vs_mean_consistent_arcsec) > 1e-6) {
      failures.push(`${name}: direct and consistent-mean sidereal positions disagree`);
    }
    if (body.naive_mean_is_invalid_mixed_frame !== true) failures.push(`${name}: mixed-frame warning missing`);
  }
  const direct = fixture.consistent_transition_roots?.direct ?? [];
  const consistent = fixture.consistent_transition_roots?.mean_consistent ?? [];
  if (direct.length !== 4 || consistent.length !== 4) failures.push('expected four transition roots per frame');
  for (let i = 0; i < Math.min(direct.length, consistent.length); i++) {
    if (direct[i].kind !== consistent[i].kind) failures.push(`root order mismatch at ${i}`);
    if (Math.abs(new Date(direct[i].utc).getTime() - new Date(consistent[i].utc).getTime()) > 1) {
      failures.push(`${direct[i].kind}: direct and consistent-mean roots disagree`);
    }
    if (Math.abs(direct[i].residual_deg) > 1e-7) failures.push(`${direct[i].kind}: root residual`);
  }
  const deltaT = fixture.time_scale?.delta_t_seconds;
  if (!(deltaT > 60 && deltaT < 90)) failures.push('Delta-T sanity band for this 2026 case');
  if (fixture.instant?.tt_equivalent?.input_time_scale !== 'TT') failures.push('instant TT-equivalent provenance');
  for (const row of fixture.epoch_ayanamsha ?? []) {
    if (row.input_time_scale !== 'TT' || !Number.isFinite(row.julian_day_tt) || !Number.isFinite(row.julian_day_ut)) {
      failures.push(`${row.epoch ?? 'epoch'}: TT/UT provenance`);
      continue;
    }
    const reconstructedDeltaT = (row.julian_day_tt - row.julian_day_ut) * 86400;
    if (Math.abs(reconstructedDeltaT - row.delta_t_seconds) > 1e-6) failures.push(`${row.epoch}: Delta-T inversion`);
    if (Math.abs(row.ut_equivalent_check?.mean_tt_minus_ut_arcsec ?? Infinity) > 1e-6) failures.push(`${row.epoch}: mean TT/UT check`);
    if (Math.abs(row.ut_equivalent_check?.true_tt_minus_ut_arcsec ?? Infinity) > 1e-6) failures.push(`${row.epoch}: true TT/UT check`);
  }
  const almanac = fixture.solar_events?.almanac_upper_limb_with_refraction ?? [];
  if (almanac.length !== 3) failures.push('expected rise/set/transit almanac events');
  if (almanac.length === 3) {
    const times = almanac.map((event: any) => new Date(event.utc).getTime());
    if (!(times[0] < times[2] && times[2] < times[1])) failures.push('solar event ordering');
  }
  if ((fixture.solar_events?.hindu_center_no_refraction_geocentric ?? []).length !== 2) {
    failures.push('expected Hindu rise/set events');
  }
  return failures;
}

async function compareProduction(): Promise<void> {
  const [{ calculatePanchang }, { getCanonicalPanchangBundle }, { calculateCelestialEphemeris }, { calculateMonthPanchang }] =
    await Promise.all([
      import('../src/lib/panchang.js'),
      import('../src/lib/panchangFactBundle'),
      import('../src/lib/jyotish/celestialEngine'),
      import('../src/engines/monthlyPanchangEngine'),
    ]);
  const instant = new Date('2026-12-18T05:44:00Z');
  const location = { lat: 23.7957, lng: 86.4304, tz: 5.5, name: 'Dhanbad' };
  const p: any = calculatePanchang(instant, location);
  const bundle: any = getCanonicalPanchangBundle(instant, location);
  const ephem = calculateCelestialEphemeris({ dateUtc: instant, latitude: location.lat, longitude: location.lng });
  const month = calculateMonthPanchang(2026, 11, location.lat, location.lng, location.tz);
  const monthDay = month.days.find((day) => day.dateString === '2026-12-18')!;
  const referenceRoots = Object.fromEntries(fixture.consistent_transition_roots.direct.map((root: any) => [root.kind, root]));
  const findings: Array<{ id: string; severity: string; actual: any; expected: any; note: string }> = [];
  const add = (id: string, severity: string, actual: any, expected: any, note: string) =>
    findings.push({ id, severity, actual, expected, note });

  if (p.masa?.name !== 'Margashirsha') add('masa', 'blocking', p.masa?.name, 'Margashirsha', 'Solar-sign month shortcut is not the lunar month.');
  if (monthDay.lunarMonth !== 'Margashirsha') add('monthly_masa', 'blocking', monthDay.lunarMonth, 'Margashirsha', 'Homepage/monthly path uses the same shortcut.');
  if (monthDay.nakshatra?.name !== 'Uttara Bhadrapada') add('monthly_nakshatra', 'blocking', monthDay.nakshatra?.name, 'Uttara Bhadrapada', 'Noon sampling and approximate ephemeris diverge from the civil-day limbs.');
  if (monthDay.yoga?.name !== 'Vyatipata') add('monthly_yoga', 'blocking', monthDay.yoga?.name, 'Vyatipata', 'Monthly yoga sample is not the sunrise-based day view.');
  if (monthDay.karana?.name !== 'Balava') add('monthly_karana', 'blocking', monthDay.karana?.name, 'Balava', 'Monthly karana sample is not the civil-day limb view.');
  add('monthly_tithi_end', 'blocking', monthDay.tithi?.endTime, referenceRoots.tithi.ist, 'Monthly end time is not the independent civil-day transition root.');
  add('monthly_solar_times', 'blocking', { sunrise: monthDay.timings?.sunrise, sunset: monthDay.timings?.sunset }, { almanac: fixture.solar_events.almanac_upper_limb_with_refraction, hindu: fixture.solar_events.hindu_center_no_refraction_geocentric }, 'The monthly coordinate-only sunrise/sunset model matches neither declared solar convention.');
  add('instant_sunrise_absolute', 'blocking', p.sun?.sunriseDate, fixture.solar_events.almanac_upper_limb_with_refraction[0].utc, 'The instant engine constructs a host-local wall time and then treats its absolute Date differently by host zone.');
  if (ephem.deltaTSeconds > 1000) add('delta_t', 'blocking', ephem.deltaTSeconds, fixture.time_scale.delta_t_seconds, 'Astronomy Engine Delta-T is seconds; the adapter multiplies it by 86400.');
  if (ephem.solarTimings?.solarNoonUtc === instant.toISOString()) add('solar_noon', 'blocking', ephem.solarTimings.solarNoonUtc, referenceRoots.transit?.utc ?? 'a computed meridian transit', 'HourAngle is not a transit event search; the input instant was returned as noon.');
  if (ephem.solarTimings?.sunriseUtc?.startsWith('2026-12-19')) add('solar_rise_anchor', 'blocking', ephem.solarTimings.sunriseUtc, fixture.solar_events.almanac_upper_limb_with_refraction[0].utc, 'SearchRiseSet starts at the supplied instant and returns the next rising, not necessarily the civil-day rising.');
  const tithiActual = bundle.tithi?.transition?.endsAtDate;
  if (tithiActual && Math.abs(new Date(tithiActual).getTime() - new Date(referenceRoots.tithi.utc).getTime()) > 120000) {
    add('bundle_tithi_transition', 'blocking', tithiActual, referenceRoots.tithi.utc, 'Canonical transition differs from the independent Swiss root by more than two minutes.');
  }
  const output = {
    mode: 'production-comparison',
    fixture: fixturePath,
    instant: instant.toISOString(),
    findings,
    note: 'This is an audit result, not a certification. A non-zero exit is expected while the documented defects remain.',
  };
  console.log(JSON.stringify(output, null, 2));
  if (findings.length > 0) process.exitCode = 1;
}

async function main(): Promise<void> {
  const compare = process.argv.includes('--compare-production');
  if (compare) {
    await compareProduction();
  } else {
    const failures = validateFixture();
    console.log(JSON.stringify({ mode: 'fixture-integrity', fixture: fixturePath, failures, status: failures.length ? 'FAIL' : 'PASS' }, null, 2));
    if (failures.length) process.exitCode = 1;
  }
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
