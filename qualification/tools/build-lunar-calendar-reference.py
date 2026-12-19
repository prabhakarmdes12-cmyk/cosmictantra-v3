#!/usr/bin/env python3
"""Build an independent Swiss-Ephemeris lunar-month/festival audit fixture.

This is qualification tooling only.  It does not import CosmicTantra production
code.  It solves new-moon and sidereal-solar-sign boundaries directly with
Swiss Ephemeris, then evaluates the tithi at an almanac-style local sunrise.
The resulting amanta and purnimanta labels are deliberately separate.

Usage (from the repository root)::

    PYTHONPATH=/tmp/panchang-python python3 \
      qualification/tools/build-lunar-calendar-reference.py \
      --output qualification/fixtures/panchang-lunar-calendar-swiss-2025-2027.json

The Swiss binding is imported as ``swisseph3``.  UTC/UT1 equivalence and the
runtime ephemeris files are not certified by this fixture.
"""

from __future__ import annotations

import argparse
import json
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from typing import Any

import swisseph3 as swe

UNIX_EPOCH_JD = 2440587.5
DAY_SECONDS = 86400.0
UTC = timezone.utc
IST = timezone(timedelta(hours=5, minutes=30))
MONTH_NAMES = [
    "Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada",
    "Ashwin", "Kartika", "Margashirsha", "Pausha", "Magha", "Phalguna",
]


def jd_from_datetime(value: datetime) -> float:
    return value.timestamp() / DAY_SECONDS + UNIX_EPOCH_JD


def datetime_from_jd(value: float) -> datetime:
    return datetime.fromtimestamp((value - UNIX_EPOCH_JD) * DAY_SECONDS, UTC)


def iso_z(value: datetime) -> str:
    return value.astimezone(UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def iso_jd(value: float) -> str:
    return iso_z(datetime_from_jd(value))


def norm360(value: float) -> float:
    return value % 360.0


def set_lahiri() -> None:
    swe.set_sid_mode(swe.SIDM_LAHIRI)


def sidereal_body(jd_ut: float, body: int) -> float:
    flags = swe.SEFLG_SWIEPH | swe.SEFLG_SIDEREAL
    return norm360(float(swe.calc_ut(jd_ut, body, flags)[0][0]))


def sun(jd_ut: float) -> float:
    return sidereal_body(jd_ut, swe.SE_SUN)


def elongation(jd_ut: float) -> float:
    return norm360(sidereal_body(jd_ut, swe.SE_MOON) - sun(jd_ut))


def bisect_root(function, lo: float, hi: float) -> float:
    flo = function(lo)
    fhi = function(hi)
    if flo == 0.0:
        return lo
    if fhi == 0.0:
        return hi
    if flo * fhi > 0:
        raise RuntimeError(f"root is not bracketed: {lo}, {hi}, {flo}, {fhi}")
    for _ in range(70):
        mid = (lo + hi) / 2.0
        fm = function(mid)
        if flo * fm <= 0:
            hi, fhi = mid, fm
        else:
            lo, flo = mid, fm
    return (lo + hi) / 2.0


def find_new_moons(start: float, end: float) -> list[float]:
    """Find forward 360-degree elongation wraps in half-day brackets."""
    roots: list[float] = []
    cursor = start
    previous = elongation(cursor)
    step = 0.5
    while cursor < end:
        following = min(cursor + step, end)
        current = elongation(following)
        if previous > 300.0 and current < 60.0:
            # Unwrap the post-conjunction angle relative to the bracket start.
            def residual(value: float) -> float:
                angle = elongation(value)
                if angle < previous - 180.0:
                    angle += 360.0
                return angle - 360.0

            roots.append(bisect_root(residual, cursor, following))
        cursor = following
        previous = current
    return roots


def find_sankrantis(start: float, end: float) -> list[tuple[int, float]]:
    """Find each forward crossing of a 30-degree sidereal solar boundary."""
    found: list[tuple[int, float]] = []
    cursor = start
    previous = sun(cursor)
    step = 0.5
    while cursor < end:
        following = min(cursor + step, end)
        current = sun(following)
        forward_delta = (current - previous) % 360.0
        for sign_index in range(12):
            target = sign_index * 30.0
            distance = (target - previous) % 360.0
            if forward_delta > 0.0 and 1e-8 < distance <= forward_delta:
                def residual(value: float, target: float = target) -> float:
                    return ((sun(value) - target + 180.0) % 360.0) - 180.0

                found.append((sign_index, bisect_root(residual, cursor, following)))
        cursor = following
        previous = current
    # A boundary can be found in two adjacent brackets at floating-point noise.
    unique: list[tuple[int, float]] = []
    for item in sorted(found, key=lambda row: row[1]):
        if not unique or abs(item[1] - unique[-1][1]) > 1e-5:
            unique.append(item)
    return unique


def build_lunations(
    new_moons: list[float], sankrantis: list[tuple[int, float]]
) -> list[dict[str, Any]]:
    lunations: list[dict[str, Any]] = []
    for start, end in zip(new_moons, new_moons[1:]):
        inside = [(index, root) for index, root in sankrantis if start < root < end]
        lunations.append({
            "startJd": start,
            "endJd": end,
            "start": iso_jd(start),
            "end": iso_jd(end),
            "sankrantis": [
                {"signIndex": index, "monthIndex": index, "utc": iso_jd(root)}
                for index, root in inside
            ],
            "adhika": len(inside) == 0,
            "monthIndex": inside[0][0] if inside else None,
        })
    # An adhika month repeats the following shuddha month's name.
    for index, lunation in enumerate(lunations):
        if lunation["adhika"]:
            for following in lunations[index + 1:]:
                if not following["adhika"]:
                    lunation["monthIndex"] = following["monthIndex"]
                    break
    return lunations


def owning_lunation(jd_ut: float, lunations: list[dict[str, Any]]) -> int:
    for index, lunation in enumerate(lunations):
        if lunation["startJd"] <= jd_ut < lunation["endJd"]:
            return index
    raise ValueError(f"instant is outside the generated lunation corpus: {iso_jd(jd_ut)}")


def almanac_sunrise(civil_date: date) -> float:
    """Almanac upper-limb/refraction sunrise at the fixture's Dhanbad site."""
    start = datetime.combine(civil_date, time.min, tzinfo=IST).astimezone(UTC)
    result = swe.rise_trans(
        jd_from_datetime(start), swe.SE_SUN, swe.SE_CALC_RISE,
        (86.4304, 23.7957, 0.0), flags=swe.SEFLG_SWIEPH,
    )
    if int(result[0]) != 0:
        raise RuntimeError(f"Swiss sunrise failed for {civil_date}: {result}")
    return float(result[1][0])


def month_label(index: int | None) -> str | None:
    return MONTH_NAMES[index] if index is not None else None


def sunrise_sample(
    civil_date: date, lunations: list[dict[str, Any]]
) -> dict[str, Any]:
    root = almanac_sunrise(civil_date)
    sun_longitude = sun(root)
    moon_longitude = sidereal_body(root, swe.SE_MOON)
    elong = norm360(moon_longitude - sun_longitude)
    tithi_index = int(elong // 12.0) % 30
    owner_index = owning_lunation(root, lunations)
    owner = lunations[owner_index]
    # Shukla has the same name in both systems.  Krishna ends the amanta
    # month but begins the following purnimanta month.
    purnimanta = lunations[min(owner_index + (1 if tithi_index >= 15 else 0), len(lunations) - 1)]
    return {
        "date": civil_date.isoformat(),
        "sunriseUtc": iso_jd(root),
        "sunriseIst": datetime_from_jd(root).astimezone(IST).isoformat(timespec="milliseconds"),
        "tithiIndex": tithi_index,
        "tithiNumber": tithi_index + 1,
        "paksha": "Shukla" if tithi_index < 15 else "Krishna",
        "sunSiderealDeg": sun_longitude,
        "moonSiderealDeg": moon_longitude,
        "elongationDeg": elong,
        "amanta": {
            "lunationStart": owner["start"],
            "monthIndex": owner["monthIndex"],
            "month": month_label(owner["monthIndex"]),
            "adhika": owner["adhika"],
        },
        "purnimanta": {
            "lunationStart": purnimanta["start"],
            "monthIndex": purnimanta["monthIndex"],
            "month": month_label(purnimanta["monthIndex"]),
            "adhika": purnimanta["adhika"],
        },
    }


def build(start_year: int, end_year: int) -> dict[str, Any]:
    set_lahiri()
    start = jd_from_datetime(datetime(start_year, 1, 1, tzinfo=UTC))
    end = jd_from_datetime(datetime(end_year + 1, 1, 1, tzinfo=UTC))
    new_moons = find_new_moons(start, end)
    sankrantis = find_sankrantis(start, end)
    lunations = build_lunations(new_moons, sankrantis)
    # Include the complete generated corpus, plus fixed adversarial/transition
    # samples used by the independent regression suite.
    sample_dates = [
        date(2026, 5, 16), date(2026, 6, 15), date(2026, 6, 29),
        date(2026, 7, 14), date(2026, 7, 29), date(2026, 8, 12),
        date(2026, 8, 17), date(2026, 8, 27), date(2026, 8, 28),
        date(2026, 9, 4), date(2026, 9, 14), date(2026, 10, 11),
        date(2026, 10, 18), date(2026, 10, 19), date(2026, 11, 8),
        date(2026, 11, 9), date(2026, 11, 24), date(2026, 12, 8),
        date(2026, 12, 9), date(2026, 12, 18), date(2026, 12, 20),
        date(2026, 12, 23), date(2027, 1, 14), date(2027, 3, 6),
        date(2027, 3, 8), date(2027, 3, 21), date(2027, 3, 22),
    ]
    sample_dates = [d for d in sample_dates if start_year <= d.year <= end_year]
    return {
        "schema": "cosmictantra-panchang-lunar-calendar-swiss-v1",
        "reference_id": f"PANCHANG_LUNAR_SWISS_{start_year}-{end_year}",
        "generated_by": "qualification/tools/build-lunar-calendar-reference.py",
        "reference_kernel": {
            "name": "Swiss Ephemeris",
            "binding": "pyswisseph3 / swisseph3",
            "version_reported_by_binding": swe.version,
            "flags": "SEFLG_SWIEPH | SEFLG_SIDEREAL; almanac rise uses SE_CALC_RISE",
            "independence": "No CosmicTantra production module is imported by this builder.",
            "ephemeris_file_provenance": "Not asserted; record runtime ephemeris files before certification.",
        },
        "time_scale": {
            "input": "UTC instant supplied to Swiss calc_ut/rise_trans as UT",
            "utc_ut1_note": "UTC/UT1 leap-second equivalence is not independently certified here.",
        },
        "location": {
            "name": "Dhanbad, Jharkhand (application coordinates)",
            "latitude_deg": 23.7957,
            "longitude_deg": 86.4304,
            "civil_timezone": "Asia/Kolkata (UTC+05:30; no DST)",
        },
        "conventions": {
            "ayanamsha": "Swiss SIDM_LAHIRI direct sidereal positions; no production formula is reused.",
            "sunrise": "ALMANAC_UPPER_LIMB_WITH_REFRACTION",
            "amanta": "New-moon to new-moon; the lunation's containing sankranti supplies its name.",
            "purnimanta": "Shukla uses the owning lunation; Krishna uses the following lunation.",
            "adhika": "A lunation with no sankranti repeats the following shuddha month's name.",
            "warning": "These are reference calculations, not a scholar certification of every regional festival rule.",
        },
        "monthNames": MONTH_NAMES,
        "newMoons": [{"jd": root, "utc": iso_jd(root)} for root in new_moons],
        "sankrantis": [
            {"signIndex": index, "monthIndex": index, "jd": root, "utc": iso_jd(root)}
            for index, root in sankrantis
        ],
        "lunations": lunations,
        "sunriseSamples": [sunrise_sample(d, lunations) for d in sample_dates],
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--start-year", type=int, default=2025)
    parser.add_argument("--end-year", type=int, default=2027)
    args = parser.parse_args()
    if args.end_year < args.start_year:
        parser.error("--end-year must not precede --start-year")
    result = build(args.start_year, args.end_year)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {args.output}")


if __name__ == "__main__":
    main()
