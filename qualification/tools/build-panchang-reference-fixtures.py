#!/usr/bin/env python3
"""Build independent Swiss Ephemeris Panchang reference fixtures.

This is deliberately not imported by production code. It requires the optional
``pyswisseph3`` package and uses its ``swisseph3`` binding. The generated JSON
records the time scale and coordinate frame for every value; in particular, the
mean-naive rows are diagnostics of an invalid mixed-frame calculation, not
alternative authoritative Lahiri roots.

Usage (from the repository root)::

    python3 -m pip install pyswisseph3
    python3 qualification/tools/build-panchang-reference-fixtures.py \
        --output qualification/fixtures/panchang-swiss-reference-2026-12-18.json

No network service or CosmicTantra module is used by this builder.
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import swisseph3 as swe


UTC = timezone.utc
IST = timezone(timedelta(hours=5, minutes=30))
DAY_SECONDS = 86400.0
J2000_JD = 2451545.0
UNIX_EPOCH_JD = 2440587.5
NAKSHATRA_STEP = 360.0 / 27.0


def jd_from_datetime(value: datetime) -> float:
    return value.timestamp() / DAY_SECONDS + UNIX_EPOCH_JD


def datetime_from_jd(value: float) -> datetime:
    return datetime.fromtimestamp((value - UNIX_EPOCH_JD) * DAY_SECONDS, UTC)


def iso_z(value: datetime) -> str:
    return value.astimezone(UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def iso_zone(value: datetime, zone: timezone) -> str:
    return value.astimezone(zone).isoformat(timespec="milliseconds")


def norm360(value: float) -> float:
    return value % 360.0


def signed_angle(value: float) -> float:
    return (value + 180.0) % 360.0 - 180.0


def set_lahiri() -> None:
    swe.set_sid_mode(swe.SIDM_LAHIRI)


def ayanamsha_ut(jd_ut: float, include_nutation: bool) -> float:
    flags = swe.SEFLG_SWIEPH if include_nutation else swe.SEFLG_SWIEPH | swe.SEFLG_NONUT
    # pyswisseph3 returns (retflags, ayanamsha), in that order.
    return float(swe.get_ayanamsa_ex_ut(jd_ut, flags)[1])


def ayanamsha_tt(jd_tt: float, include_nutation: bool) -> float:
    """Ayanamsha at a TT Julian day; this interface does not apply Delta-T."""
    flags = swe.SEFLG_SWIEPH if include_nutation else swe.SEFLG_SWIEPH | swe.SEFLG_NONUT
    return float(swe.get_ayanamsa_ex(jd_tt, flags)[1])


def ut_from_tt(jd_tt: float) -> float:
    """Invert TT = UT + Delta-T(UT), as recommended by the binding."""
    jd_ut = jd_tt
    for _ in range(4):
        jd_ut = jd_tt - float(swe.deltat_ex(jd_ut, swe.SEFLG_SWIEPH))
    return jd_ut


def tropical_ut(jd_ut: float, body: int, include_nutation: bool) -> float:
    flags = swe.SEFLG_SWIEPH if include_nutation else swe.SEFLG_SWIEPH | swe.SEFLG_NONUT
    return norm360(float(swe.calc_ut(jd_ut, body, flags)[0][0]))


def sidereal_direct_ut(jd_ut: float, body: int) -> float:
    # Use Swiss Ephemeris' sidereal calculation itself. Its documentation
    # explicitly warns against subtracting an ayanamsha from a tropical
    # longitude when the two use different nutation conventions.
    flags = swe.SEFLG_SWIEPH | swe.SEFLG_SIDEREAL
    return norm360(float(swe.calc_ut(jd_ut, body, flags)[0][0]))


def positions_ut(when: datetime, mode: str) -> dict[str, float]:
    jd_ut = jd_from_datetime(when)
    if mode == "direct":
        sun = sidereal_direct_ut(jd_ut, swe.SE_SUN)
        moon = sidereal_direct_ut(jd_ut, swe.SE_MOON)
    elif mode == "mean_consistent":
        # Mean tropical longitude minus mean (NONUT) Lahiri ayanamsha.
        # At a fixed instant this is the consistent mean-frame counterpart of
        # the direct apparent-sidereal calculation.
        mean_ayan = ayanamsha_ut(jd_ut, include_nutation=False)
        sun = norm360(tropical_ut(jd_ut, swe.SE_SUN, False) - mean_ayan)
        moon = norm360(tropical_ut(jd_ut, swe.SE_MOON, False) - mean_ayan)
    elif mode == "mean_naive_diagnostic":
        # INVALID for production: apparent (nutated) tropical longitude minus
        # mean ayanamsha. Kept only to make the frame error visible.
        mean_ayan = ayanamsha_ut(jd_ut, include_nutation=False)
        sun = norm360(tropical_ut(jd_ut, swe.SE_SUN, True) - mean_ayan)
        moon = norm360(tropical_ut(jd_ut, swe.SE_MOON, True) - mean_ayan)
    elif mode == "true_naive":
        # Apparent tropical longitude minus true ayanamsha is algebraically
        # consistent with the direct sidereal result for this case.
        true_ayan = ayanamsha_ut(jd_ut, include_nutation=True)
        sun = norm360(tropical_ut(jd_ut, swe.SE_SUN, True) - true_ayan)
        moon = norm360(tropical_ut(jd_ut, swe.SE_MOON, True) - true_ayan)
    else:
        raise ValueError(mode)
    elongation = norm360(moon - sun)
    yoga = norm360(sun + moon)
    return {"sun": sun, "moon": moon, "elongation": elongation, "yoga": yoga}


def value_for_kind(values: dict[str, float], kind: str) -> float:
    return {
        "tithi": values["elongation"],
        "karana": values["elongation"],
        "nakshatra": values["moon"],
        "yoga": values["yoga"],
    }[kind]


def root_for_kind(start: datetime, kind: str, mode: str) -> dict[str, Any]:
    """Find the next forward boundary with a Newton solve and a local bracket.

    The initial rate is only a starting guess. Every reported root is checked
    against the actual Swiss position function; no production ephemeris is
    imported or used.
    """
    initial = positions_ut(start, mode)
    if kind in ("tithi", "karana"):
        step = 12.0 if kind == "tithi" else 6.0
        current = value_for_kind(initial, kind)
        target = (int(current / step) + 1) * step
        rate = 12.19  # deg/day, only used to initialize the solve
    elif kind == "nakshatra":
        step = NAKSHATRA_STEP
        current = value_for_kind(initial, kind)
        target = (int(current / step) + 1) * step
        rate = 13.176
    elif kind == "yoga":
        step = NAKSHATRA_STEP
        current = value_for_kind(initial, kind)
        target = (int(current / step) + 1) * step
        rate = 14.16
    else:
        raise ValueError(kind)

    forward = (target - current) % 360.0
    estimate = start + timedelta(days=forward / rate)

    def error(when: datetime) -> float:
        return signed_angle(value_for_kind(positions_ut(when, mode), kind) - target)

    # A small local bracket makes the result independent of the approximate
    # initial rate and avoids a 360-degree wrap in the residual function.
    lo = estimate - timedelta(minutes=90)
    hi = estimate + timedelta(minutes=90)
    flo = error(lo)
    fhi = error(hi)
    for _ in range(8):
        if flo == 0.0 or flo * fhi <= 0:
            break
        lo -= timedelta(minutes=90)
        hi += timedelta(minutes=90)
        flo = error(lo)
        fhi = error(hi)
    if flo * fhi > 0:
        raise RuntimeError(f"Could not bracket {kind}/{mode} root: {flo}, {fhi}")

    for _ in range(70):
        mid = lo + (hi - lo) / 2
        fm = error(mid)
        if flo * fm <= 0:
            hi = mid
            fhi = fm
        else:
            lo = mid
            flo = fm
    root = lo + (hi - lo) / 2
    residual = error(root)
    if abs(residual) > 1e-7:
        raise RuntimeError(f"Root residual too large for {kind}/{mode}: {residual}")
    return {
        "kind": kind,
        "mode": mode,
        "target_angle_deg": target,
        "utc": iso_z(root),
        "ist": iso_zone(root, IST),
        "julian_day_ut": jd_from_datetime(root),
        "residual_deg": residual,
    }


def position_record(when: datetime) -> dict[str, Any]:
    jd_ut = jd_from_datetime(when)
    delta_t_days = float(swe.deltat_ex(jd_ut, swe.SEFLG_SWIEPH))
    jd_tt = jd_ut + delta_t_days
    mean_ayan = ayanamsha_ut(jd_ut, False)
    true_ayan = ayanamsha_ut(jd_ut, True)
    tt_mean_ayan = ayanamsha_tt(jd_tt, False)
    tt_true_ayan = ayanamsha_tt(jd_tt, True)
    result: dict[str, Any] = {
        "utc": iso_z(when),
        "julian_day_ut": jd_ut,
        "input_time_scale": "UT (UTC instant; UTC/UT1 equivalence not certified)",
        "ayanamsha": {
            "mean_without_nutation_deg": mean_ayan,
            "true_with_nutation_deg": true_ayan,
            "true_minus_mean_arcsec": (true_ayan - mean_ayan) * 3600.0,
        },
        "tt_equivalent": {
            "julian_day_tt": jd_tt,
            "julian_day_ut": jd_ut,
            "delta_t_seconds": delta_t_days * DAY_SECONDS,
            "input_time_scale": "TT",
            "ayanamsha": {
                "mean_without_nutation_deg": tt_mean_ayan,
                "true_with_nutation_deg": tt_true_ayan,
                "true_minus_mean_arcsec": (tt_true_ayan - tt_mean_ayan) * 3600.0,
            },
        },
        "bodies": {},
    }
    for name, body in (("Sun", swe.SE_SUN), ("Moon", swe.SE_MOON)):
        apparent = tropical_ut(jd_ut, body, True)
        mean_tropical = tropical_ut(jd_ut, body, False)
        direct = sidereal_direct_ut(jd_ut, body)
        consistent_mean = norm360(mean_tropical - mean_ayan)
        naive_mean = norm360(apparent - mean_ayan)
        result["bodies"][name] = {
            "tropical_apparent_deg": apparent,
            "tropical_mean_deg": mean_tropical,
            "sidereal_direct_deg": direct,
            "sidereal_mean_consistent_deg": consistent_mean,
            "sidereal_mean_naive_diagnostic_deg": naive_mean,
            "direct_vs_mean_consistent_arcsec": signed_angle(direct - consistent_mean) * 3600.0,
            "naive_mean_is_invalid_mixed_frame": True,
        }
    return result


def epoch_record(label: str, jd_tt: float) -> dict[str, Any]:
    """Record a conventional TT epoch and its independently inverted UT instant."""
    jd_ut = ut_from_tt(jd_tt)
    mean = ayanamsha_tt(jd_tt, False)
    true = ayanamsha_tt(jd_tt, True)
    ut_mean = ayanamsha_ut(jd_ut, False)
    ut_true = ayanamsha_ut(jd_ut, True)
    return {
        "epoch": label,
        "input_time_scale": "TT",
        "julian_day_tt": jd_tt,
        "julian_day_ut": jd_ut,
        "delta_t_seconds": (jd_tt - jd_ut) * DAY_SECONDS,
        "mean_without_nutation_deg": mean,
        "true_with_nutation_deg": true,
        "true_minus_mean_arcsec": (true - mean) * 3600.0,
        "ut_equivalent_check": {
            "mean_without_nutation_deg": ut_mean,
            "true_with_nutation_deg": ut_true,
            "mean_tt_minus_ut_arcsec": (mean - ut_mean) * 3600.0,
            "true_tt_minus_ut_arcsec": (true - ut_true) * 3600.0,
        },
    }


def solar_event(
    search_start: datetime,
    event: str,
    hindu_convention: bool,
) -> dict[str, Any]:
    """Find a solar event on the Dhanbad civil date using Swiss Ephemeris."""
    geopos = (86.4304, 23.7957, 0.0)
    event_flag = {
        "rise": swe.SE_CALC_RISE,
        "set": swe.SE_CALC_SET,
        "transit": swe.SE_CALC_MTRANSIT,
    }[event]
    # The Hindu rising flag is only meaningful for rise/set. Swiss rejects it
    # for a meridian transit, so the transit row is explicitly almanac-style.
    if event == "transit" and hindu_convention:
        raise ValueError("Hindu rising flag is not valid for meridian transit")
    rsmi = event_flag | (swe.SE_BIT_HINDU_RISING if hindu_convention else 0)
    result = swe.rise_trans(
        jd_from_datetime(search_start),
        swe.SE_SUN,
        rsmi,
        geopos,
        flags=swe.SEFLG_SWIEPH,
    )
    if int(result[0]) != 0:
        raise RuntimeError(f"Swiss solar event failed: {event}/{hindu_convention}: {result}")
    event_jd = float(result[1][0])
    event_utc = datetime_from_jd(event_jd)
    return {
        "event": event,
        "convention": "HINDU_CENTER_NO_REFRACTION_GEOCENTRIC" if hindu_convention else "ALMANAC_UPPER_LIMB_WITH_REFRACTION",
        "search_start_utc": iso_z(search_start),
        "utc": iso_z(event_utc),
        "ist": iso_zone(event_utc, IST),
        "julian_day_ut": event_jd,
        "swiss_return_code": int(result[0]),
    }


def build() -> dict[str, Any]:
    set_lahiri()
    start = datetime(2026, 12, 18, 5, 44, 0, tzinfo=UTC)
    jd_ut = jd_from_datetime(start)
    delta_t_days = float(swe.deltat_ex(jd_ut, swe.SEFLG_SWIEPH))
    delta_t_seconds = delta_t_days * DAY_SECONDS
    direct_roots = [root_for_kind(start, kind, "direct") for kind in ("tithi", "nakshatra", "yoga", "karana")]
    consistent_roots = [root_for_kind(start, kind, "mean_consistent") for kind in ("tithi", "nakshatra", "yoga", "karana")]
    naive_roots = [root_for_kind(start, kind, "mean_naive_diagnostic") for kind in ("tithi", "nakshatra", "yoga", "karana")]

    return {
        "schema": "cosmictantra-panchang-swiss-reference-v2",
        "reference_id": "PANCHANG_SWISS_LAHIRI_DHANBAD_2026-12-18",
        "generated_by": "qualification/tools/build-panchang-reference-fixtures.py",
        "reference_kernel": {
            "name": "Swiss Ephemeris",
            "binding": "pyswisseph3 / swisseph3",
            "version_reported_by_binding": swe.version,
            "flags": "SEFLG_SWIEPH; sidereal flags as recorded per value",
            "independence": "No CosmicTantra production module is imported by this builder.",
            "ephemeris_file_provenance": "Not asserted; record the runtime ephemeris files before certification.",
        },
        "time_scale": {
            "input": "UTC instant supplied to Swiss calc_ut/get_ayanamsa_ex_ut as UT",
            "delta_t_definition": "TT - UT, in seconds",
            "delta_t_seconds": delta_t_seconds,
            "tt_julian_day": jd_ut + delta_t_days,
            "delta_t_source": "swe.deltat_ex(jd_ut, SEFLG_SWIEPH)",
            "epoch_convention": "J2000/J1900/J1950 epoch Julian days are TT; use get_ayanamsa_ex (TT), not get_ayanamsa_ex_ut. Each epoch row also records the iteratively inverted UT equivalent.",
            "utc_ut1_note": "The binding's UT interface is used; UTC/UT1 leap-second equivalence is not independently certified here.",
        },
        "location": {
            "name": "Dhanbad, Jharkhand (application coordinates)",
            "latitude_deg": 23.7957,
            "longitude_deg": 86.4304,
            "position_scope": "Geocentric Sun/Moon longitudes; observer coordinates do not alter these geocentric values.",
            "published_site_coordinate_note": "Drik/KalPanchang location tooltips can differ slightly; do not mix coordinates between fixtures.",
        },
        "instant": position_record(start),
        "solar_events": {
            "civil_date": "2026-12-18",
            "civil_timezone": "Asia/Kolkata (UTC+05:30; no DST)",
            "search_start_utc": iso_z(datetime(2026, 12, 18, 0, 0, tzinfo=IST).astimezone(UTC)),
            "almanac_upper_limb_with_refraction": [
                solar_event(datetime(2026, 12, 18, 0, 0, tzinfo=IST).astimezone(UTC), event, False)
                for event in ("rise", "set", "transit")
            ],
            "hindu_center_no_refraction_geocentric": [
                solar_event(datetime(2026, 12, 18, 0, 0, tzinfo=IST).astimezone(UTC), event, True)
                for event in ("rise", "set")
            ],
            "convention_warning": "These are different definitions, not interchangeable golden values. The application registry currently declares center/no-refraction while the fetched public almanac cross-check uses upper-limb/refraction displays.",
        },
        "consistent_transition_roots": {
            "method": "Forward root solve on Swiss direct sidereal positions; mean_consistent uses NONUT tropical positions minus NONUT ayanamsha.",
            "direct": direct_roots,
            "mean_consistent": consistent_roots,
            "direct_and_mean_consistent_should_match": True,
        },
        "invalid_mixed_frame_diagnostic": {
            "warning": "These roots subtract mean ayanamsha from apparent nutated tropical longitudes. They are NOT a valid alternative Lahiri convention and must not be used as production golden values.",
            "roots": naive_roots,
        },
        "epoch_ayanamsha": [
            epoch_record("J2000_TT_JD_2451545.0", J2000_JD),
            epoch_record("J1900_TT_JD_2415020.0", 2415020.0),
            epoch_record("J1950_TT_JD_2433282.5", 2433282.5),
            epoch_record("2026_TT_JD_2461041.5", 2461041.5),
            epoch_record("2050_TT_JD_2469807.5", 2469807.5),
        ],
        "published_secondary_cross_check": {
            "status": "SECONDARY_NOT_A_PRIMARY_GOLDEN_SOURCE",
            "note": "Rounded public-almanac values used only as a cross-check; exact coordinates and rounding conventions must be recorded with any future fixture.",
            "sources": [
                {
                    "url": "https://www.drikpanchang.com/panchang/day-panchang.html?geoname-id=1272979",
                    "values": "Asia/Kolkata; sunrise 06:21; sunset 17:01; Madhyahna 11:41; Margashirsha in Amanta and Purnimanta; Navami, Uttara Bhadrapada, Vyatipata, Balava at the sampled day.",
                },
                {
                    "url": "https://www.kalpanchang.in/panchang/dhanbad/2026-12-18",
                    "values": "Dhanbad coordinates 23.7976, 86.4299; sunrise 06:21; sunset 17:01; solar noon 11:41; IST transition displays.",
                },
            ],
            "rounded_expectations": {
                "sunrise_ist": "06:21",
                "sunset_ist": "17:01",
                "solar_noon_ist": "11:41",
                "masa_amanta": "Margashirsha",
                "masa_purnimanta": "Margashirsha",
                "tithi_end_approx_ist": "23:14/23:15",
                "nakshatra_end_approx_ist": "16:10",
                "yoga_end_approx_ist": "12:19",
                "karana_end_approx_ist": "11:26/11:27",
            },
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    payload = build()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {args.output}")


if __name__ == "__main__":
    main()
