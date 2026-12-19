/** Audit-only numerical probe; no production files are modified. */
import fs from 'node:fs';
import * as Astronomy from 'astronomy-engine';
import { calculateCelestialEphemeris } from '../../src/lib/jyotish/celestialEngine';
import {
  getLahiriAyanamsha,
  LAHIRI_J2000_DEG,
  LAHIRI_PRECESSION_DEG_PER_CENTURY,
} from '../../src/lib/jyotish/ayanamsha';

const instant = new Date('2026-12-18T05:44:00Z');
const utJd = instant.getTime() / 86400000 + 2440587.5;
const astroTime = Astronomy.MakeTime(instant);
const ttJd = astroTime.tt + 2451545.0;
const ephem = calculateCelestialEphemeris({
  dateUtc: instant,
  latitude: 23.7957,
  longitude: 86.4304,
});
const fixture = JSON.parse(
  fs.readFileSync(new URL('../fixtures/panchang-swiss-reference-2026-12-18.json', import.meta.url), 'utf8'),
);

// The legacy expression below is a reconstruction of the V1 quadratic probe,
// not an import of production code. It is retained to make the old comparison
// reproducible; the current production expression is imported above.
const legacyV1Quadratic = (jd: number) => {
  const T = (jd - 2451545.0) / 36525.0;
  return 23.857083333333332 + 1.396971 * T + 0.000308 * T * T;
};
const currentFormula = (jd: number) => {
  const T = (jd - 2451545.0) / 36525.0;
  return LAHIRI_J2000_DEG + LAHIRI_PRECESSION_DEG_PER_CENTURY * T;
};
const arcsec = (a: number, b: number) => (a - b) * 3600;

const epochs = fixture.epoch_ayanamsha.map((row: any) => ({
  epoch: row.epoch,
  inputTimeScale: row.input_time_scale,
  julianDayTT: row.julian_day_tt,
  julianDayUT: row.julian_day_ut,
  deltaTSeconds: row.delta_t_seconds,
  swissMeanAtTT: row.mean_without_nutation_deg,
  swissTrueAtTT: row.true_with_nutation_deg,
  currentProductionFormulaAtSameTT: currentFormula(row.julian_day_tt),
  currentMinusSwissMeanArcsec: arcsec(currentFormula(row.julian_day_tt), row.mean_without_nutation_deg),
  currentMinusSwissTrueArcsec: arcsec(currentFormula(row.julian_day_tt), row.true_with_nutation_deg),
  reconstructedV1QuadraticAtSameTT: legacyV1Quadratic(row.julian_day_tt),
  v1MinusSwissMeanArcsec: arcsec(legacyV1Quadratic(row.julian_day_tt), row.mean_without_nutation_deg),
  v1MinusSwissTrueArcsec: arcsec(legacyV1Quadratic(row.julian_day_tt), row.true_with_nutation_deg),
  utEquivalentCheck: row.ut_equivalent_check,
}));

const output = {
  probe: 'ayanamsha-time-scale-and-adapter-audit',
  hostTZ: process.env.TZ ?? '(unset)',
  instant: {
    utc: instant.toISOString(),
    julianDayUT: utJd,
    astronomyEngine: {
      utDaysFromJ2000: astroTime.ut,
      ttDaysFromJ2000: astroTime.tt,
      julianDayTT: ttJd,
      deltaTFunctionSeconds: Astronomy.DeltaT_EspenakMeeus(astroTime.ut),
      deltaTFromAstroTimeSeconds: (astroTime.tt - astroTime.ut) * 86400,
    },
    swissDeltaTSeconds: fixture.time_scale.delta_t_seconds,
    swissTtEquivalent: fixture.instant.tt_equivalent,
    adapter: {
      reportedDeltaTSeconds: ephem.deltaTSeconds,
      reportedJulianDayTT: ephem.julianDayTT,
      ayanamshaDeg: ephem.ayanamsha.degrees,
      sunTropicalDeg: ephem.bodies.Sun.tropicalLongitude,
      sunSiderealDeg: ephem.bodies.Sun.siderealLongitude,
      moonTropicalDeg: ephem.bodies.Moon.tropicalLongitude,
      moonSiderealDeg: ephem.bodies.Moon.siderealLongitude,
      solarTimings: ephem.solarTimings,
    },
    formulasAtUT: {
      currentProductionFormula: currentFormula(utJd),
      reconstructedV1Quadratic: legacyV1Quadratic(utJd),
      swissMean: fixture.instant.ayanamsha.mean_without_nutation_deg,
      swissTrue: fixture.instant.ayanamsha.true_with_nutation_deg,
    },
    formulasAtAdapterTT: {
      currentProductionFormula: getLahiriAyanamsha(ephem.julianDayTT),
      reconstructedV1Quadratic: legacyV1Quadratic(ephem.julianDayTT),
      swissMeanAtSwissTtEquivalent: fixture.instant.tt_equivalent.ayanamsha.mean_without_nutation_deg,
      swissTrueAtSwissTtEquivalent: fixture.instant.tt_equivalent.ayanamsha.true_with_nutation_deg,
      note: 'Astronomy Engine TT and Swiss TT differ by the recorded Delta-T model difference; compare frames before drawing a final tolerance conclusion.',
    },
  },
  epochs,
};

console.log(JSON.stringify(output, null, 2));
