/**
 * DEPRECATED BRIDGE MODULE: src/engines/panchang.js
 * Consolidated into canonical src/lib/panchang.js per Invariant INV_ASTRO_TRUTH_001.
 * All new code must import directly from '@/lib/panchang.js'.
 */

import { calculatePanchang as canonicalPanchang } from '../lib/panchang.js';
import * as legacy from './panchang.legacy.js';

/**
 * @param {Date} [date]
 * @param {{lat?: number, lng?: number, lon?: number, tz?: number, timezoneId?: string, timeZone?: string, name?: string} | number} [cityOrLat]
 * @param {number} [maybeLng]
 * @param {number} [maybeTz]
 */
export function calculatePanchang(date, cityOrLat, maybeLng, maybeTz) {
  // The canonical engine accepts either a location object or the legacy
  // numeric (latitude, longitude, offset) positional form.
  return canonicalPanchang(date, cityOrLat, maybeLng, maybeTz);
}

// Retained for differential verification test suite
export function calculateLegacyPanchang(date, lat, lon, tz) {
  return legacy.calculatePanchang(date, lat, lon, tz);
}

export default {
  calculatePanchang,
  calculateLegacyPanchang
};
