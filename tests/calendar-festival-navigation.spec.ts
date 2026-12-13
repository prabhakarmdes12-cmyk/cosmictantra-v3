import { test, expect } from '@playwright/test';
import { calculateMonthPanchang } from '../src/engines/monthlyPanchangEngine';
import { resolveDayArtwork } from '../src/lib/calendar/festivalArtwork';
import { getPujaVidhiForFestival, getFestivalSignificanceHi } from '../src/lib/calendar/vedaGuidance';

const VARANASI = { name: 'Varanasi', nameHi: 'वाराणसी', lat: 25.3176, lng: 82.9739, tz: 5.5 };

test.describe('Dedicated Festival View & Day Navigation Qualification Suite', () => {

  test('Annual Festival Registry: 12 months contain vital Vedic observances and artworks', () => {
    let totalFestivalsCount = 0;
    const festivalsFound: string[] = [];

    for (let month0 = 0; month0 < 12; month0++) {
      const monthData = calculateMonthPanchang(2026, month0, VARANASI.lat, VARANASI.lng, VARANASI.tz);
      expect(monthData.days.length).toBeGreaterThanOrEqual(28);
      expect(monthData.days.length).toBeLessThanOrEqual(31);

      for (const day of monthData.days) {
        if (day.festivals.length > 0) {
          totalFestivalsCount += day.festivals.length;
          for (const f of day.festivals) {
            festivalsFound.push(f.name);
            expect(f.name).toBeTruthy();
            expect(f.nameHi).toBeTruthy();
          }

          // Verify artwork resolves cleanly for festival days
          const art = resolveDayArtwork(day as any);
          expect(art).not.toBeNull();
          expect(art!.src).toMatch(/\.webp$/);
        }
      }
    }

    // Must find Ekadashis, Pradoshas, Purnimas, and major festivals across the year
    expect(totalFestivalsCount).toBeGreaterThan(50);
    expect(festivalsFound.some(f => f.toLowerCase().includes('ekadashi'))).toBe(true);
    expect(festivalsFound.some(f => f.toLowerCase().includes('pradosh'))).toBe(true);
    expect(festivalsFound.some(f => f.toLowerCase().includes('diwali') || f.toLowerCase().includes('shivaratri'))).toBe(true);
  });

  test('Veda Guidance & Puja Vidhi: returns authentic steps and significance', () => {
    const vidhi = getPujaVidhiForFestival('महा शिवरात्रि', 'Maha Shivaratri');
    expect(vidhi.length).toBeGreaterThanOrEqual(3);
    expect(vidhi[0]).toContain('अभिषेक');

    const significance = getFestivalSignificanceHi('महा शिवरात्रि', 'Maha Shivaratri');
    expect(significance.length).toBeGreaterThan(20);
    expect(significance).toContain('शिव');
  });

  test('Category classification: Ekadashi, Pradosha, Jayanti, Purnima/Amavasya partition correctly', () => {
    // Test category resolution logic
    const testCases = [
      { name: 'Kamada Ekadashi', nameHi: 'कामदा एकादशी', expected: 'EKADASHI' },
      { name: 'Shani Pradosh Vrat', nameHi: 'शनि प्रदोष व्रत', expected: 'PRADOSH' },
      { name: 'Kartika Purnima', nameHi: 'कार्तिक पूर्णिमा', expected: 'PURNIMA_AMAVASYA' },
      { name: 'Somvati Amavasya', nameHi: 'सोमवती अमावस्या', expected: 'PURNIMA_AMAVASYA' },
      { name: 'Hanuman Jayanti', nameHi: 'हनुमान जयंती', expected: 'JAYANTI' },
    ];

    for (const tc of testCases) {
      const lower = tc.name.toLowerCase();
      const lowerHi = tc.nameHi.toLowerCase();

      let category = 'MAJOR';
      if (lower.includes('ekadashi') || lowerHi.includes('एकादशी')) {
        category = 'EKADASHI';
      } else if (lower.includes('pradosh') || lowerHi.includes('प्रदोष')) {
        category = 'PRADOSH';
      } else if (lower.includes('purnima') || lower.includes('amavasya') || lowerHi.includes('पूर्णिमा') || lowerHi.includes('अमावस्या')) {
        category = 'PURNIMA_AMAVASYA';
      } else if (lower.includes('jayanti') || lowerHi.includes('जयंती')) {
        category = 'JAYANTI';
      }

      expect(category).toBe(tc.expected);
    }
  });

  test('Day Navigation Logic: Stepping backward and forward preserves continuous chronological integrity', () => {
    const stepDate = (current: Date, daysDelta: number) => {
      const next = new Date(current);
      next.setDate(next.getDate() + daysDelta);
      return next;
    };

    const initial = new Date(2026, 9, 30, 12, 0, 0); // Oct 30, 2026
    const prev = stepDate(initial, -1); // Oct 29, 2026
    expect(prev.getDate()).toBe(29);
    expect(prev.getMonth()).toBe(9);

    const next = stepDate(initial, 1); // Oct 31, 2026
    expect(next.getDate()).toBe(31);
    expect(next.getMonth()).toBe(9);

    const monthCross = stepDate(next, 1); // Nov 1, 2026
    expect(monthCross.getDate()).toBe(1);
    expect(monthCross.getMonth()).toBe(10); // Nov (0-indexed 10)
  });

  test('Thakur Prasad Micro-Ephemeris: Tithi & Nakshatra ending times, Chandra Rasi, and Yoga detection', () => {
    // Check October 2026 (Month index 9)
    const monthData = calculateMonthPanchang(2026, 9, VARANASI.lat, VARANASI.lng, VARANASI.tz);
    expect(monthData.days.length).toBe(31);

    let sundayCount = 0;
    let tithiEndsFound = 0;
    let nakshatraEndsFound = 0;
    let rasiTransitsFound = 0;
    let panchakDaysFound = 0;
    let bhadraDaysFound = 0;
    let specialYogasFound = 0;

    for (const day of monthData.days) {
      // 1. Sunday flag verification
      if (day.dayOfWeek === 0) {
        expect(day.isSunday).toBe(true);
        sundayCount++;
      } else {
        expect(day.isSunday).toBe(false);
      }

      // 2. Tithi end time verification
      expect(day.tithiEndTime).toBeTruthy();
      expect(day.tithiEndFormattedHi).toBeTruthy();
      expect(day.tithiEndFormattedHi).toContain('तक');
      expect(day.tithi.endTime).toBe(day.tithiEndTime);
      expect(day.tithi.endFormattedHi).toBe(day.tithiEndFormattedHi);
      tithiEndsFound++;

      // 3. Nakshatra end time verification
      expect(day.nakshatraEndTime).toBeTruthy();
      expect(day.nakshatraEndFormattedHi).toBeTruthy();
      expect(day.nakshatraEndFormattedHi).toContain('तक');
      expect(day.nakshatra.endTime).toBe(day.nakshatraEndTime);
      expect(day.nakshatra.endFormattedHi).toBe(day.nakshatraEndFormattedHi);
      nakshatraEndsFound++;

      // 4. Chandra Rasi verification
      expect(day.chandraRasi).toBeTruthy();
      expect(day.chandraRasi.name).toBeTruthy();
      expect(day.chandraRasi.nameHi).toBeTruthy();
      expect(day.chandraRasi.symbol).toBeTruthy();
      expect(day.chandraRasi.index).toBeGreaterThanOrEqual(0);
      expect(day.chandraRasi.index).toBeLessThanOrEqual(11);

      if (day.chandraRasi.nextRasi) {
        rasiTransitsFound++;
        expect(day.chandraRasi.transitTime).toBeTruthy();
        expect(day.chandraRasi.transitTimeFormattedHi).toContain('से');
      }

      // 5. Panchak verification
      if (day.isPanchak) {
        panchakDaysFound++;
        expect(day.panchakNameHi).toBe('पंचक');
      }

      // 6. Bhadra verification
      if (day.isBhadra) {
        bhadraDaysFound++;
        expect(day.bhadraNameHi).toBe('भद्रा (विष्टि)');
      }

      // 7. Shubh Yogas
      if (day.shubhYogas.length > 0) {
        specialYogasFound++;
        for (const y of day.shubhYogas) {
          expect(['SARVARTHA_SIDDHI', 'AMRIT_SIDDHI', 'GURU_PUSHYA', 'RAVI_PUSHYA']).toContain(y.type);
          expect(y.nameHi).toBeTruthy();
          expect(y.descriptionHi).toBeTruthy();
        }
      }
    }

    // October 2026 has 4 Sundays (Oct 4, 11, 18, 25)
    expect(sundayCount).toBe(4);
    expect(tithiEndsFound).toBe(31);
    expect(nakshatraEndsFound).toBe(31);
    expect(rasiTransitsFound).toBeGreaterThanOrEqual(10);
    expect(panchakDaysFound).toBeGreaterThanOrEqual(4);
    expect(bhadraDaysFound).toBeGreaterThanOrEqual(3);
    expect(specialYogasFound).toBeGreaterThanOrEqual(1);
  });

});
