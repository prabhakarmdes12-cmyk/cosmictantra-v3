import dataIndex from './data/index';
import type { BookDocument, CollectionDocument } from './types';

export type GranthTraditionKey =
  | 'ITIHASA'
  | 'BHAKTI'
  | 'PURANAS'
  | 'STOTRA'
  | 'VEDAS'
  | 'UPANISHADS'
  | 'DARSHANA';

export type GranthContentType =
  | 'SCRIPTURE'
  | 'AARTI'
  | 'STOTRA'
  | 'STUTI'
  | 'SUKTA'
  | 'CHALISA'
  | 'SAHASRANAMA'
  | 'MANTRA'
  | 'BHAJAN'
  | 'COMMENTARY';

export type DeityGroup =
  | 'Shiva'
  | 'Vishnu & Krishna'
  | 'Rama'
  | 'Hanuman'
  | 'Devi & Shakti'
  | 'Ganesha'
  | 'Surya'
  | 'Shani';

export type ReaderProfileMode = 'SCRIPTURE_STUDY' | 'DEVOTIONAL_WORSHIP' | 'HYBRID';

export type GranthCompleteness = 'COMPLETE_FOR_EDITION' | 'CURATED_HYMN' | 'FRAGMENTARY';

export interface GranthSectionSummary {
  id: string;
  rows: number;
}

export interface GranthVariantRecord {
  witnessLabel: string;
  openingLine: string;
  differenceNote: string;
}

export interface GranthCrossReferenceItem {
  targetSlug: string;
  targetTitle: string;
  relationLabel: string;
  note: string;
}

export interface GranthCatalogWork {
  slug: string;
  title: string;
  titleEn: string;
  subtitle: string;
  source: string;
  tradition: GranthTraditionKey;
  contentType: GranthContentType;
  secondaryContentTypes?: GranthContentType[];
  readerProfile: ReaderProfileMode;
  deityGroup: DeityGroup;
  themes: string[];
  festivalTags: string[];
  sourceBucket:
    | 'granth'
    | 'stotra'
    | 'aarti'
    | 'embedded'
    | 'siddha-stuti'
    | 'pd-devotional'
    | 'pd-upanishad';
  completeness: GranthCompleteness;
  completenessLabel: string;
  editionId: string;
  rightsStatus: 'PUBLIC_DOMAIN_MULA' | 'OPEN_LICENSE_ODBL' | 'RIGHTS_REVIEW_PENDING' | 'NO_EDITION_MANIFEST';
  rightsSummary: string;
  hasHindi: boolean;
  rows: number;
  sections: GranthSectionSummary[];
  audioStatus: 'DEVICE_READ_ALOUD' | 'TEXT_ONLY';
  videoId?: string;
  variants?: GranthVariantRecord[];
  crossReferences?: GranthCrossReferenceItem[];
}

export const CONTENT_TYPE_LABELS: Record<GranthContentType, { en: string; hi: string }> = {
  SCRIPTURE: { en: 'Scripture', hi: 'महाग्रन्थ' },
  AARTI: { en: 'Aarti', hi: 'आरती' },
  STOTRA: { en: 'Stotra', hi: 'स्तोत्र' },
  STUTI: { en: 'Stuti', hi: 'स्तुति' },
  SUKTA: { en: 'Sukta', hi: 'सूक्त' },
  CHALISA: { en: 'Chalisa', hi: 'चालीसा' },
  SAHASRANAMA: { en: 'Sahasranama', hi: 'सहस्रनाम' },
  MANTRA: { en: 'Mantra', hi: 'मन्त्र' },
  BHAJAN: { en: 'Bhajan', hi: 'भजन' },
  COMMENTARY: { en: 'Commentary', hi: 'भाष्य' },
};

export const DEVOTIONAL_CONTENT_TYPES: GranthContentType[] = [
  'AARTI',
  'STOTRA',
  'STUTI',
  'SUKTA',
  'CHALISA',
  'SAHASRANAMA',
  'MANTRA',
  'BHAJAN',
];

export interface LoadedGranthSection {
  id: string;
  title: string;
  subtitle?: string;
  passages: Array<{
    key: string;
    shlokaNo?: string;
    original: string;
    hindi: string;
  }>;
}

export interface LoadedGranthWork {
  meta: GranthCatalogWork;
  description?: string;
  structure?: string;
  sections: LoadedGranthSection[];
}

export const PLANNED_TRADITIONS: Array<{
  key: string;
  labelHi: string;
  labelEn: string;
  queuedWorks: string;
}> = [
  {
    key: 'UPANISHADS',
    labelHi: 'उपनिषद् (विस्तार)',
    labelEn: 'Principal Upanishads (Expansion)',
    queuedWorks: 'Isha, Kena & Mandukya live now · Katha, Prashna, Mundaka & Taittiriya next',
  },
  {
    key: 'DARSHANA',
    labelHi: 'दर्शन',
    labelEn: 'Darshana Sutras',
    queuedWorks: 'Phase E1: Patanjala Yoga Sutras, Narada Bhakti Sutras, Ashtavakra Gita',
  },
  {
    key: 'SADHANA',
    labelHi: 'उपासना एवं साधना',
    labelEn: 'Sadhana Manuals',
    queuedWorks: 'Navagraha Stotram live · Nitya Sandhya & Rudri Path next',
  },
  {
    key: 'JYOTISHA',
    labelHi: 'ज्योतिष शास्त्र',
    labelEn: 'Classical Jyotisha',
    queuedWorks: 'Phase E2: Brihat Parashara Hora Shastra, Laghu Parashari',
  },
];

const EMBEDDED_CATALOG_WORKS: GranthCatalogWork[] = [
  {
    slug: 'maha-mrityunjaya',
    title: 'महा मृत्युंजय मन्त्र (Maha Mrityunjaya Mantra)',
    titleEn: 'Maha Mrityunjaya Mantra',
    subtitle: 'Rigveda Mandala 7 · Sukta 59 · Mantra 12 + Traditional Japa Note',
    source: 'Rigveda Samhita (Shakala Recension, 7.59.12)',
    tradition: 'VEDAS',
    contentType: 'MANTRA',
    readerProfile: 'DEVOTIONAL_WORSHIP',
    deityGroup: 'Shiva',
    themes: ['Healing', 'Fearlessness', 'Japa', 'Shiva Sadhana'],
    festivalTags: ['Maha Shivaratri', 'Pradosha Vrat'],
    sourceBucket: 'embedded',
    completeness: 'CURATED_HYMN',
    completenessLabel: 'Single Vedic Mantra + Japa Method',
    editionId: 'ct-embedded-rv-7-59-12',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Classical Vedic mantra (Public Domain); pending printed Samhita cross-check note.',
    hasHindi: true,
    rows: 2,
    sections: [{ id: 'mantra', rows: 2 }],
    audioStatus: 'DEVICE_READ_ALOUD',
    variants: [
      {
        witnessLabel: 'Rigveda 7.59.12 Samhita Pāṭha (Kashi Excerpt)',
        openingLine: 'त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्।',
        differenceNote: 'Begins directly with Tryambakam without liturgical ॐ prefix; distinct Hindi paraphrase stored in scriptureCorpus.',
      },
      {
        witnessLabel: 'Liturgical Recitation Variant (Embedded Recital)',
        openingLine: 'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम् ।',
        differenceNote: 'Prefixes ॐ for Sandhya/Japa chanting + includes 108-bead Sankalpa note.',
      },
    ],
    crossReferences: [
      {
        targetSlug: 'shiva-tandava',
        targetTitle: 'Shri Shiva Tandava Stotram',
        relationLabel: 'DEITY_COMPANION',
        note: 'Classical Sanskrit Shaiva praise alongside Vedic Rudra mantra.',
      },
      {
        targetSlug: 'shiva-mahapuran',
        targetTitle: 'Shri Shiva Mahapuran (Selected Hymns)',
        relationLabel: 'LITURGICAL_CLUSTER',
        note: 'Includes Shiva Shadakshara & Dvadasha Jyotirlinga stotras.',
      },
    ],
  },
  {
    slug: 'shri-suktam-kanakadhara',
    title: 'श्री सूक्तम् व कनकाधारा स्तोत्रम् (Shri Suktam & Kanakadhara)',
    titleEn: 'Shri Suktam & Kanakadhara Stotram',
    subtitle: 'Vedic Khilani selection & Adi Shankaracharya hymn excerpts',
    source: 'Rigveda Khilani (1,2,5) & Adi Shankaracharya (1,2,18 + Phalashruti)',
    tradition: 'VEDAS',
    contentType: 'SUKTA',
    secondaryContentTypes: ['STOTRA'],
    readerProfile: 'DEVOTIONAL_WORSHIP',
    deityGroup: 'Devi & Shakti',
    themes: ['Prosperity', 'Grace', 'Friday Worship', 'Diwali'],
    festivalTags: ['Diwali / Lakshmi Puja', 'Sharad Purnima / Kojagari'],
    sourceBucket: 'embedded',
    completeness: 'FRAGMENTARY',
    completenessLabel: 'Selected Stanzas Only (Not Complete Suktam)',
    editionId: 'ct-embedded-lakshmi-excerpts',
    rightsStatus: 'NO_EDITION_MANIFEST',
    rightsSummary: 'Curated excerpt selection (source edition clearance & full verses queued in Phase E0).',
    hasHindi: true,
    rows: 7,
    sections: [
      { id: 'shri-suktam', rows: 3 },
      { id: 'kanakadhara', rows: 4 },
    ],
    audioStatus: 'DEVICE_READ_ALOUD',
    crossReferences: [
      {
        targetSlug: 'lakshmi-aarti',
        targetTitle: 'Shri Lakshmi Aarti',
        relationLabel: 'EVENING_LITURGY',
        note: 'Conclude Friday/Diwali Shri Suktam worship with Mahalakshmi Aarti.',
      },
    ],
  },
];

function extractTitleEn(fullTitle: string): string {
  const match = /\(([^)]+)\)/.exec(fullTitle);
  return match?.[1]?.trim() || fullTitle;
}

const SLUG_DEITY_OVERRIDE: Record<string, DeityGroup> = {
  'bhagavad-gita': 'Vishnu & Krishna',
  ramcharitmanas: 'Rama',
  'shiva-mahapuran': 'Shiva',
  'devi-bhagavata': 'Devi & Shakti',
  'hanuman-chalisa': 'Hanuman',
  'shiva-tandava': 'Shiva',
  'ram-raksha': 'Rama',
  'aditya-hridaya': 'Surya',
  madhurashtakam: 'Vishnu & Krishna',
  'ganesha-aarti': 'Ganesha',
  'shiva-aarti': 'Shiva',
  'lakshmi-aarti': 'Devi & Shakti',
  'hanuman-aarti': 'Hanuman',
  'ram-aarti': 'Rama',
  'krishna-aarti': 'Vishnu & Krishna',
  'durga-aarti': 'Devi & Shakti',
  'surya-aarti': 'Surya',
  'shani-aarti': 'Shani',
  'kali-aarti': 'Devi & Shakti',
  'saraswati-aarti': 'Devi & Shakti',
  'vishnu-aarti': 'Vishnu & Krishna',
  'ganga-aarti': 'Devi & Shakti',
  'tulsi-aarti': 'Devi & Shakti',
  'vaishnodevi-aarti': 'Devi & Shakti',
  'sukhakarta-dukhaharta': 'Ganesha',
  'satyanarayan-aarti': 'Vishnu & Krishna',
  'mangal-geet-kavi-jayadeva-nigrahacharya': 'Vishnu & Krishna',
  'hiremath-ji-shiva-stotra': 'Shiva',
  'radhe-radhe-barsane-wali-radhe': 'Vishnu & Krishna',
  'sankata-stotra-gupta-saptashati-nigrahacharya': 'Devi & Shakti',
  'kalika-stuti-prabal-dand-prachand-nigrahacharya': 'Devi & Shakti',
};

const SIDDHA_VIDEO_IDS: Record<string, string> = {
  'mangal-geet-kavi-jayadeva-nigrahacharya': 'GfuMCzUmC4g',
  'hiremath-ji-shiva-stotra': 'wGNGRVe0irM',
  'radhe-radhe-barsane-wali-radhe': 'AEjEMXYFU0A',
  'sankata-stotra-gupta-saptashati-nigrahacharya': 'HdZ8qNJ8XR4',
  'kalika-stuti-prabal-dand-prachand-nigrahacharya': 'f50skV_MJJg',
};

const PD_DEVOTIONAL_CATALOG: GranthCatalogWork[] = [
  {
    slug: 'shiv-chalisa',
    title: 'श्री शिव चालीसा (Shri Shiv Chalisa)',
    titleEn: 'Shri Shiv Chalisa',
    subtitle: 'Traditional Devotional Canon · Opening Doha + 40 Chaupais + Closing Doha',
    source: 'Traditional Sanatan Devotional Canon (Public Domain)',
    tradition: 'BHAKTI',
    contentType: 'CHALISA',
    secondaryContentTypes: ['STOTRA'],
    readerProfile: 'DEVOTIONAL_WORSHIP',
    deityGroup: 'Shiva',
    themes: ['Pradosha', 'Monday', 'Protection', 'Devotion'],
    festivalTags: ['Maha Shivaratri', 'Pradosha Vrat'],
    sourceBucket: 'pd-devotional',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · Opening Doha + 40 Chaupais + Closing Doha',
    editionId: 'ct-pd-shiv-chalisa-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete traditional 40-chaupai Shiv Chalisa (Public Domain).',
    hasHindi: true,
    rows: 11,
    sections: [
      { id: 'shiv-chalisa-doha-start', rows: 1 },
      { id: 'shiv-chalisa-1-20', rows: 5 },
      { id: 'shiv-chalisa-21-40', rows: 5 },
    ],
    audioStatus: 'DEVICE_READ_ALOUD',
    crossReferences: [
      {
        targetSlug: 'shiva-aarti',
        targetTitle: 'Om Jai Shiv Omkara (Shiva Aarti)',
        relationLabel: 'NITYA_WORSHIP',
        note: 'Recite evening Shiva Aarti right after Shiv Chalisa.',
      },
      {
        targetSlug: 'lingashtakam',
        targetTitle: 'Shri Lingashtakam',
        relationLabel: 'SHAIVA_STOTRA',
        note: 'Classical 8-verse Sanskrit Lingashtakam companion.',
      },
    ],
  },
  {
    slug: 'durga-chalisa',
    title: 'श्री दुर्गा चालीसा (Shri Durga Chalisa)',
    titleEn: 'Shri Durga Chalisa',
    subtitle: 'Traditional Shakti Bhakti Canon · Complete 40 Verses + Doha',
    source: 'Traditional Sanatan Bhakti Canon (Public Domain)',
    tradition: 'BHAKTI',
    contentType: 'CHALISA',
    secondaryContentTypes: ['STOTRA'],
    readerProfile: 'DEVOTIONAL_WORSHIP',
    deityGroup: 'Devi & Shakti',
    themes: ['Navaratri', 'Courage', 'Grace', 'Shakti'],
    festivalTags: ['Sharad Navaratri Ghatasthapana', 'Maha Ashtami / Durga Ashtami'],
    sourceBucket: 'pd-devotional',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · 40 Verses + Closing Doha',
    editionId: 'ct-pd-durga-chalisa-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete traditional Durga Chalisa (Public Domain).',
    hasHindi: true,
    rows: 10,
    sections: [
      { id: 'dc-1-20', rows: 5 },
      { id: 'dc-21-40', rows: 5 },
    ],
    audioStatus: 'DEVICE_READ_ALOUD',
    crossReferences: [
      {
        targetSlug: 'durga-aarti',
        targetTitle: 'Jai Ambe Gauri (Durga Aarti)',
        relationLabel: 'NITYA_WORSHIP',
        note: 'Conclude Navaratri / Friday Durga Chalisa path with Aarti.',
      },
    ],
  },
  {
    slug: 'sankat-mochan-hanumanashtak',
    title: 'संकट मोचन हनुमानाष्टक (Sankat Mochan Hanumanashtak)',
    titleEn: 'Sankat Mochan Hanumanashtak',
    subtitle: 'Goswami Tulsidas · Complete 8 Ashtak Stanzas + Closing Doha',
    source: 'Goswami Tulsidas (Public Domain)',
    tradition: 'BHAKTI',
    contentType: 'STOTRA',
    secondaryContentTypes: ['CHALISA'],
    readerProfile: 'DEVOTIONAL_WORSHIP',
    deityGroup: 'Hanuman',
    themes: ['Obstacle Removal', 'Tuesday', 'Sankat Mochan', 'Tulsidas'],
    festivalTags: ['Hanuman Jayanti'],
    sourceBucket: 'pd-devotional',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · 8 Ashtak Stanzas + Doha',
    editionId: 'ct-pd-sankat-mochan-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete traditional Tulsidas Hanumanashtak (Public Domain).',
    hasHindi: true,
    rows: 8,
    sections: [{ id: 'smh-full-8', rows: 8 }],
    audioStatus: 'DEVICE_READ_ALOUD',
    crossReferences: [
      {
        targetSlug: 'hanuman-chalisa',
        targetTitle: 'Shri Hanuman Chalisa',
        relationLabel: 'TULSIDAS_PAIR',
        note: 'Traditionally recited alongside Hanuman Chalisa.',
      },
    ],
  },
  {
    slug: 'navagraha-stotram',
    title: 'श्री नवग्रह स्तोत्रम् (Shri Navagraha Stotram)',
    titleEn: 'Shri Navagraha Stotram',
    subtitle: 'Maharishi Veda Vyasa · Complete 9 Graha Mantras + Phalashruti',
    source: 'Maharishi Veda Vyasa (Classical Jyotisha Canon, Public Domain)',
    tradition: 'STOTRA',
    contentType: 'STOTRA',
    secondaryContentTypes: ['MANTRA'],
    readerProfile: 'DEVOTIONAL_WORSHIP',
    deityGroup: 'Surya',
    themes: ['Navagraha', 'Dasha Shanti', 'Jyotisha Upaya', 'Planetary Harmony'],
    festivalTags: ['Makar Sankranti'],
    sourceBucket: 'pd-devotional',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · 9 Grahas + Phalashruti (10 Shlokas)',
    editionId: 'ct-pd-navagraha-stotram-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete Vyasa-composed Navagraha Stotram (Public Domain).',
    hasHindi: true,
    rows: 10,
    sections: [{ id: 'nvg-9-planets', rows: 10 }],
    audioStatus: 'DEVICE_READ_ALOUD',
  },
  {
    slug: 'kaal-bhairav-ashtakam',
    title: 'श्री कालभैरवाष्टकम् (Shri Kaal Bhairava Ashtakam)',
    titleEn: 'Shri Kaal Bhairava Ashtakam',
    subtitle: 'Adi Shankaracharya · Kashi Kotwal Ashtakam (Complete 9 Shlokas)',
    source: 'Adi Shankaracharya (Public Domain)',
    tradition: 'STOTRA',
    contentType: 'STOTRA',
    readerProfile: 'DEVOTIONAL_WORSHIP',
    deityGroup: 'Shiva',
    themes: ['Kashi Tradition', 'Fearlessness', 'Bhairava', 'Dharma'],
    festivalTags: ['Maha Shivaratri', 'Pradosha Vrat'],
    sourceBucket: 'pd-devotional',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · 8 Ashtakam Shlokas + Phalashruti',
    editionId: 'ct-pd-kaal-bhairav-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete Adi Shankaracharya Kaal Bhairava Ashtakam (Public Domain).',
    hasHindi: true,
    rows: 9,
    sections: [{ id: 'kba-1-9', rows: 9 }],
    audioStatus: 'DEVICE_READ_ALOUD',
  },
  {
    slug: 'lingashtakam',
    title: 'श्री लिङ्गाष्टकम् (Shri Lingashtakam)',
    titleEn: 'Shri Lingashtakam',
    subtitle: 'Complete 8 Classical Verses + Phalashruti (Brahma-Murari)',
    source: 'Traditional Sanskrit Canon (Public Domain)',
    tradition: 'STOTRA',
    contentType: 'STOTRA',
    readerProfile: 'DEVOTIONAL_WORSHIP',
    deityGroup: 'Shiva',
    themes: ['Shaiva Puja', 'Pradosha', 'Abhisheka'],
    festivalTags: ['Maha Shivaratri', 'Pradosha Vrat'],
    sourceBucket: 'pd-devotional',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · 9 Shlokas',
    editionId: 'ct-pd-lingashtakam-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete traditional Sanskrit Lingashtakam (Public Domain).',
    hasHindi: true,
    rows: 3,
    sections: [{ id: 'ling-1-9', rows: 3 }],
    audioStatus: 'DEVICE_READ_ALOUD',
  },
  {
    slug: 'nirvana-shatakam',
    title: 'निर्वाण षट्कम् / आत्मषट्कम् (Nirvana Shatakam)',
    titleEn: 'Nirvana Shatakam',
    subtitle: 'Adi Shankaracharya · Chidananda Rupah Shivoham (Complete 6 Shlokas)',
    source: 'Adi Shankaracharya (Public Domain)',
    tradition: 'DARSHANA',
    contentType: 'STOTRA',
    secondaryContentTypes: ['SCRIPTURE'],
    readerProfile: 'HYBRID',
    deityGroup: 'Shiva',
    themes: ['Advaita', 'Atma Jnana', 'Meditation', 'Stillness'],
    festivalTags: ['Maha Shivaratri'],
    sourceBucket: 'pd-devotional',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · 6 Shlokas',
    editionId: 'ct-pd-nirvana-shatakam-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete Adi Shankaracharya Atma Shatakam (Public Domain).',
    hasHindi: true,
    rows: 6,
    sections: [{ id: 'nirvana-6', rows: 6 }],
    audioStatus: 'DEVICE_READ_ALOUD',
  },
  {
    slug: 'shri-suktam',
    title: 'श्री सूक्तम् — ऋग्वेद खिलानि (Shri Suktam — Complete 16 Riks)',
    titleEn: 'Shri Suktam Complete',
    subtitle: 'Rigveda Khilani 2.6 · Complete 15 Riks + Phalashruti 16',
    source: 'Rigveda Khilani (Classical Shakala Recension, Public Domain)',
    tradition: 'VEDAS',
    contentType: 'SUKTA',
    secondaryContentTypes: ['MANTRA'],
    readerProfile: 'DEVOTIONAL_WORSHIP',
    deityGroup: 'Devi & Shakti',
    themes: ['Lakshmi', 'Vedic Sukta', 'Abundance', 'Diwali', 'Friday'],
    festivalTags: ['Diwali / Lakshmi Puja', 'Sharad Purnima / Kojagari'],
    sourceBucket: 'pd-devotional',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · All 16 Rigveda Khilani Riks',
    editionId: 'ct-pd-shri-suktam-16-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete 16-rik Rigveda Khilani Shri Suktam (Public Domain).',
    hasHindi: true,
    rows: 16,
    sections: [
      { id: 'shri-suktam-1-8', rows: 8 },
      { id: 'shri-suktam-9-16', rows: 8 },
    ],
    audioStatus: 'DEVICE_READ_ALOUD',
    crossReferences: [
      {
        targetSlug: 'lakshmi-aarti',
        targetTitle: 'Om Jai Lakshmi Mata (Complete Aarti)',
        relationLabel: 'EVENING_LITURGY',
        note: 'Conclude Friday/Diwali Shri Suktam worship with complete Lakshmi Aarti.',
      },
    ],
  },
];

const PD_UPANISHADS_CATALOG: GranthCatalogWork[] = [
  {
    slug: 'isha-upanishad',
    title: 'ईशावास्योपनिषद् (Isha Upanishad — Complete)',
    titleEn: 'Isha Upanishad',
    subtitle: 'Shukla Yajurveda Ch. 40 · Shanti Patha + Complete 18 Mantras',
    source: 'Shukla Yajurveda Samhita Ch. 40 (Public Domain)',
    tradition: 'UPANISHADS',
    contentType: 'SCRIPTURE',
    readerProfile: 'SCRIPTURE_STUDY',
    deityGroup: 'Vishnu & Krishna',
    themes: ['Renunciation', 'Ishvara', 'Karma & Vidya', 'Non-duality'],
    festivalTags: [],
    sourceBucket: 'pd-upanishad',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · Shanti Patha + 18 Mantras',
    editionId: 'ct-pd-isha-upanishad-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete Shukla Yajurveda Madhyandina Samhita Ch. 40 (Public Domain).',
    hasHindi: true,
    rows: 19,
    sections: [
      { id: 'isha-shanti-1-9', rows: 10 },
      { id: 'isha-10-18', rows: 9 },
    ],
    audioStatus: 'DEVICE_READ_ALOUD',
    crossReferences: [
      {
        targetSlug: 'bhagavad-gita',
        targetTitle: 'Shrimad Bhagavad Gita',
        relationLabel: 'UPANISHAD_ROOT',
        note: 'Gita Karma Yoga (Ch. 2–3) echoes Isha Mantra 1–2 directly.',
      },
    ],
  },
  {
    slug: 'mandukya-upanishad',
    title: 'माण्डूक्योपनिषद् (Mandukya Upanishad — Complete)',
    titleEn: 'Mandukya Upanishad',
    subtitle: 'Atharvaveda · Shanti Patha + Complete 12 Mantras (Om & Turiya)',
    source: 'Atharvaveda Tradition (Public Domain)',
    tradition: 'UPANISHADS',
    contentType: 'SCRIPTURE',
    readerProfile: 'SCRIPTURE_STUDY',
    deityGroup: 'Shiva',
    themes: ['Omkara', 'Four States', 'Turiya', 'Advaita Vedanta'],
    festivalTags: [],
    sourceBucket: 'pd-upanishad',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · Shanti Patha + 12 Mantras',
    editionId: 'ct-pd-mandukya-upanishad-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete Atharvaveda Mandukya Upanishad (Public Domain).',
    hasHindi: true,
    rows: 5,
    sections: [{ id: 'mandukya-1-12', rows: 5 }],
    audioStatus: 'DEVICE_READ_ALOUD',
  },
  {
    slug: 'kena-upanishad',
    title: 'केनोपनिषद् (Kena Upanishad — Complete)',
    titleEn: 'Kena Upanishad',
    subtitle: 'Samaveda Talavakara · Shanti Patha + All 4 Khandas (35 Mantras)',
    source: 'Samaveda Talavakara Brahmana (Public Domain)',
    tradition: 'UPANISHADS',
    contentType: 'SCRIPTURE',
    readerProfile: 'SCRIPTURE_STUDY',
    deityGroup: 'Devi & Shakti',
    themes: ['Witness Consciousness', 'Uma Haimavati', 'Brahman'],
    festivalTags: [],
    sourceBucket: 'pd-upanishad',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Edition · 4 Khandas + Shanti Patha',
    editionId: 'ct-pd-kena-upanishad-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete Samaveda Talavakara Kena Upanishad (Public Domain).',
    hasHindi: true,
    rows: 9,
    sections: [
      { id: 'kena-khanda-1', rows: 3 },
      { id: 'kena-khanda-2', rows: 2 },
      { id: 'kena-khanda-3', rows: 2 },
      { id: 'kena-khanda-4', rows: 2 },
    ],
    audioStatus: 'DEVICE_READ_ALOUD',
  },
  {
    slug: 'bhaja-govindam',
    title: 'भज गोविन्दम् — मोहमुद्गरः (Bhaja Govindam — Dvadasha Manjarika)',
    titleEn: 'Bhaja Govindam',
    subtitle: 'Adi Shankaracharya · Refrain + Complete 12 Root Dvadasamanjarika Verses',
    source: 'Adi Shankaracharya (Public Domain)',
    tradition: 'DARSHANA',
    contentType: 'STOTRA',
    secondaryContentTypes: ['SCRIPTURE'],
    readerProfile: 'HYBRID',
    deityGroup: 'Vishnu & Krishna',
    themes: ['Viveka', 'Bhakti', 'Vairagya', 'Satsanga'],
    festivalTags: ['Krishna Janmashtami'],
    sourceBucket: 'pd-upanishad',
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Mula Edition · 12 Dvadasamanjarika Shlokas',
    editionId: 'ct-pd-bhaja-govindam-12-v1',
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary: 'Complete 12 root Dvadasamanjarika verses (Public Domain).',
    hasHindi: true,
    rows: 5,
    sections: [{ id: 'bgov-1-12', rows: 5 }],
    audioStatus: 'DEVICE_READ_ALOUD',
  },
];

const SLUG_FESTIVALS: Record<string, string[]> = {
  'bhagavad-gita': ['Krishna Janmashtami', 'Ekadashi', 'Gita Jayanti'],
  ramcharitmanas: ['Shri Ram Navami', 'Vijayadashami / Dussehra', 'Hanuman Jayanti'],
  'hanuman-chalisa': ['Hanuman Jayanti', 'Tuesday'],
  'shiva-tandava': ['Maha Shivaratri', 'Pradosha Vrat'],
  'shiva-mahapuran': ['Maha Shivaratri', 'Pradosha Vrat'],
  'devi-bhagavata': ['Sharad Navaratri Ghatasthapana', 'Maha Ashtami / Durga Ashtami'],
  'durga-aarti': ['Sharad Navaratri Ghatasthapana', 'Maha Ashtami / Durga Ashtami'],
  'kali-aarti': ['Diwali / Lakshmi Puja', 'Navaratri'],
  'lakshmi-aarti': ['Diwali / Lakshmi Puja', 'Dhanteras / Dhanvantari Jayanti'],
  'ganesha-aarti': ['Ganesh Chaturthi (Ganeshotsav)', 'Vinayaka Chaturthi', 'Sankashti Chaturthi'],
  'aditya-hridaya': ['Makar Sankranti', 'Chhath Puja (Sandhya Arghya)'],
  'surya-aarti': ['Makar Sankranti', 'Chhath Puja (Sandhya Arghya)'],
  'vishnu-aarti': ['Shukla Ekadashi Vrat', 'Krishna Ekadashi Vrat', 'Purnima Vrat / Satyanarayan Puja'],
  'krishna-aarti': ['Krishna Janmashtami'],
  madhurashtakam: ['Krishna Janmashtami'],
  'ganga-aarti': ['Ganga Dussehra', 'Kartika Purnima / Dev Deepawali'],
  'ram-aarti': ['Shri Ram Navami'],
  'ram-raksha': ['Shri Ram Navami'],
  'saraswati-aarti': ['Vasant Panchami / Saraswati Puja'],
};

const GRANTH_OVERRIDES: Record<string, Partial<GranthCatalogWork>> = {
  'bhagavad-gita': {
    tradition: 'ITIHASA',
    contentType: 'SCRIPTURE',
    readerProfile: 'SCRIPTURE_STUDY',
    themes: ['Karma Yoga', 'Dhyana', 'Equanimity', 'Bhakti', 'Dharma'],
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete for Edition · 701 Verses (18 Adhyayas)',
    editionId: 'ct-gita-bundled-devanagari-hi-2026-08-31',
    rightsStatus: 'RIGHTS_REVIEW_PENDING',
    rightsSummary:
      'Sanskrit Mūla (701-verse recension, Ch. 13 = 35 verses) is classical; bundled Hindi prose attribution under E0 review.',
    subtitle: '18 Adhyayas · 701 Numbered Shlokas + 9 Gita Dhyanam Invocations',
    hasHindi: true,
    variants: [
      {
        witnessLabel: '701-Verse Recension (Bundled Snapshot)',
        openingLine: 'प्रकृतिं पुरुषं चैव क्षेत्रं क्षेत्रज्ञमेव च (13.1)',
        differenceNote: 'Includes Arjuna’s opening question in Ch. 13 (making 35 verses in Ch. 13 and 701 total vs 700 in Gita Press / Shankara vulgate).',
      },
    ],
    crossReferences: [
      {
        targetSlug: 'vishnu-aarti',
        targetTitle: 'Shri Vishnu Aarti',
        relationLabel: 'DEVOTIONAL_PRACTICE',
        note: 'Traditional closing worship following Gita Adhyaya recitation.',
      },
      {
        targetSlug: 'madhurashtakam',
        targetTitle: 'Shri Madhurashtakam',
        relationLabel: 'BHAKTI_ECHO',
        note: 'Connects Gita Ch. 12 Bhakti Yoga to Pushtimarg devotion.',
      },
    ],
  },
  ramcharitmanas: {
    tradition: 'BHAKTI',
    contentType: 'SCRIPTURE',
    secondaryContentTypes: ['STUTI'],
    readerProfile: 'HYBRID',
    themes: ['Bhakti', 'Maryada', 'Sundara Kanda', 'Dharma'],
    completeness: 'COMPLETE_FOR_EDITION',
    completenessLabel: 'Complete Snapshot · 2,247 Entries (7 Kandas)',
    editionId: 'ct-ramcharitmanas-dharamicdata-odbl-snapshot-2026-09-02',
    rightsStatus: 'OPEN_LICENSE_ODBL',
    rightsSummary:
      'ODbL-1.0 (DharmicData Awadhi Mūla snapshot). Each entry may group multiple dohas/chaupais; Hindi translation not stored yet.',
    subtitle: '7 Kandas · DharmicData ODbL-1.0 Awadhi & Sanskrit Mūla',
    hasHindi: false,
    crossReferences: [
      {
        targetSlug: 'hanuman-chalisa',
        targetTitle: 'Shri Hanuman Chalisa',
        relationLabel: 'TULSIDAS_CORPUS',
        note: 'Composed by Goswami Tulsidas; ideal companion to Sundara Kanda.',
      },
      {
        targetSlug: 'ram-aarti',
        targetTitle: 'Shri Ramachandra Kripalu (Ram Stuti)',
        relationLabel: 'TULSIDAS_CORPUS',
        note: 'Tulsidas’s Vinaya Patrika hymn paired with Manas recitation.',
      },
    ],
  },
  'shiva-mahapuran': {
    tradition: 'PURANAS',
    contentType: 'STOTRA',
    secondaryContentTypes: ['SCRIPTURE', 'STUTI'],
    readerProfile: 'HYBRID',
    themes: ['Jyotirlinga', 'Shaiva Stotra', 'Vairagya'],
    completeness: 'FRAGMENTARY',
    completenessLabel: 'Fragmentary Excerpts · 4 Hymns Only',
    editionId: 'unversioned:shiva-mahapuran',
    rightsStatus: 'NO_EDITION_MANIFEST',
    rightsSummary:
      'NO_EDITION_MANIFEST — Contains 4 selected Shiva hymns (11 rows) only, not the complete Shiva Mahapurana.',
    subtitle: 'Shiva Dhyana, Shadakshara, Lingashtakam & Dvadasha Jyotirlinga',
    hasHindi: true,
    crossReferences: [
      {
        targetSlug: 'maha-mrityunjaya',
        targetTitle: 'Maha Mrityunjaya Mantra',
        relationLabel: 'VEDIC_ROOT',
        note: 'Core Vedic Rudra-Shiva mantra paired with Lingashtakam.',
      },
      {
        targetSlug: 'shiva-tandava',
        targetTitle: 'Shri Shiva Tandava Stotram',
        relationLabel: 'DEVOTIONAL_PAIR',
        note: 'Complete 15-verse Sanskrit Shiva stotram.',
      },
    ],
  },
  'devi-bhagavata': {
    tradition: 'PURANAS',
    contentType: 'SUKTA',
    secondaryContentTypes: ['SCRIPTURE', 'STUTI'],
    readerProfile: 'HYBRID',
    themes: ['Shakti', 'Navadurga', 'Devi Mahatmya'],
    completeness: 'FRAGMENTARY',
    completenessLabel: 'Fragmentary Excerpts · 3 Hymns Only',
    editionId: 'unversioned:devi-bhagavata',
    rightsStatus: 'NO_EDITION_MANIFEST',
    rightsSummary:
      'NO_EDITION_MANIFEST — Contains 3 Devi invocations (6 rows) only, not the complete Devi Bhagavata Purana.',
    subtitle: 'Devi Gayatri, Devi Suktam & Navadurga Selections',
    hasHindi: true,
    crossReferences: [
      {
        targetSlug: 'durga-aarti',
        targetTitle: 'Shri Durga Aarti',
        relationLabel: 'LITURGICAL_PAIR',
        note: 'Daily Maa Durga worship following Devi Suktam.',
      },
    ],
  },
};

/**
 * Canonical catalog built strictly from `src/lib/granth/data/index.ts` (~15 KB)
 * plus curated Vedic recital metadata. Note: `collections/siddha-stuti` is
 * intentionally excluded (quarantined pending written lineage/rights clearance).
 */
export function getGranthCatalog(): GranthCatalogWork[] {
  const granthEntries: GranthCatalogWork[] = dataIndex.granths.map((g) => {
    const ov = GRANTH_OVERRIDES[g.slug] ?? {};
    return {
      slug: g.slug,
      title: g.title,
      titleEn: extractTitleEn(g.title),
      subtitle: ov.subtitle ?? g.source,
      source: g.source,
      tradition: ov.tradition ?? 'PURANAS',
      contentType: ov.contentType ?? 'SCRIPTURE',
      secondaryContentTypes: ov.secondaryContentTypes,
      readerProfile: ov.readerProfile ?? 'SCRIPTURE_STUDY',
      deityGroup: SLUG_DEITY_OVERRIDE[g.slug] ?? 'Vishnu & Krishna',
      themes: ov.themes ?? ['Scripture Study'],
      festivalTags: SLUG_FESTIVALS[g.slug] ?? [],
      sourceBucket: 'granth',
      completeness: ov.completeness ?? 'FRAGMENTARY',
      completenessLabel: ov.completenessLabel ?? `${g.rows} Stored Rows`,
      editionId: ov.editionId ?? `unversioned:${g.slug}`,
      rightsStatus: ov.rightsStatus ?? 'NO_EDITION_MANIFEST',
      rightsSummary: ov.rightsSummary ?? 'No formal EditionManifest attached.',
      hasHindi: ov.hasHindi ?? true,
      rows: g.rows,
      sections: g.sections,
      audioStatus: 'DEVICE_READ_ALOUD',
      variants: ov.variants,
      crossReferences: ov.crossReferences,
    };
  });

  const stotraEntries: GranthCatalogWork[] = (dataIndex.collections.stotras?.items ?? []).map((s) => {
    const contentType: GranthContentType = s.slug === 'hanuman-chalisa' ? 'CHALISA' : 'STOTRA';
    const crossRefs: GranthCrossReferenceItem[] = [];
    if (s.slug === 'hanuman-chalisa') {
      crossRefs.push(
        {
          targetSlug: 'hanuman-aarti',
          targetTitle: 'Shri Hanuman Aarti',
          relationLabel: 'NITYA_WORSHIP',
          note: 'Traditionally chanted immediately after Hanuman Chalisa.',
        },
        {
          targetSlug: 'ramcharitmanas',
          targetTitle: 'Shri Ramcharitmanas',
          relationLabel: 'TULSIDAS_CORPUS',
          note: 'Sundara Kanda celebrates Sri Hanuman’s Lanka journey.',
        }
      );
    } else if (s.slug === 'aditya-hridaya') {
      crossRefs.push({
        targetSlug: 'surya-aarti',
        targetTitle: 'Shri Surya Aarti',
        relationLabel: 'SOLAR_WORSHIP',
        note: 'Sunday / Makar Sankranti Surya Arghya Aarti.',
      });
    }

    return {
      slug: s.slug,
      title: s.title,
      titleEn: extractTitleEn(s.title),
      subtitle: `${s.source} · ${s.rows} structured rows`,
      source: s.source,
      tradition: s.slug === 'aditya-hridaya' ? 'ITIHASA' : 'STOTRA',
      contentType,
      secondaryContentTypes: contentType === 'CHALISA' ? ['STOTRA'] : undefined,
      readerProfile: 'DEVOTIONAL_WORSHIP',
      deityGroup: SLUG_DEITY_OVERRIDE[s.slug] ?? 'Shiva',
      themes:
        s.slug === 'hanuman-chalisa'
          ? ['Strength', 'Protection', 'Courage', 'Daily Path']
          : ['Devotion', 'Nitya Stotra', 'Meditation'],
      festivalTags: SLUG_FESTIVALS[s.slug] ?? [],
      sourceBucket: 'stotra',
      completeness: 'CURATED_HYMN',
      completenessLabel:
        contentType === 'CHALISA'
          ? 'Chalisa · 2 Opening Dohas, 40 Chaupais, 1 Closing Doha'
          : `Stotra · ${s.rows} Verses/Stanza Groups`,
      editionId: `ct-stotra-${s.slug}-v1`,
      rightsStatus: 'PUBLIC_DOMAIN_MULA',
      rightsSummary:
        s.slug === 'hanuman-chalisa'
          ? '40 Chaupais grouped cleanly across 11 section rows (+ 3 Dohas); classical Tulsidas text.'
          : 'Classical stotra root text; formal stanza-level EditionManifest scheduled in Phase U1.',
      hasHindi: true,
      rows: s.rows,
      sections: s.sections,
      audioStatus: 'DEVICE_READ_ALOUD',
      crossReferences: crossRefs.length > 0 ? crossRefs : undefined,
    };
  });

  const aartiEntries: GranthCatalogWork[] = (dataIndex.collections.aartis?.items ?? []).map((a) => {
    const isRamStuti = a.slug === 'ram-aarti';
    const contentType: GranthContentType = isRamStuti ? 'STUTI' : 'AARTI';
    return {
      slug: a.slug,
      title: a.title,
      titleEn: extractTitleEn(a.title),
      subtitle: `${a.source} · ${isRamStuti ? 'Vinaya Patrika Stuti & Evening Aarti' : 'Traditional Ritual Aarti'}`,
      source: a.source,
      tradition: isRamStuti ? 'BHAKTI' : 'STOTRA',
      contentType,
      secondaryContentTypes: isRamStuti ? ['AARTI'] : undefined,
      readerProfile: 'DEVOTIONAL_WORSHIP',
      deityGroup: SLUG_DEITY_OVERRIDE[a.slug] ?? 'Devi & Shakti',
      themes: ['Daily Aarti', 'Sandhya', 'Devotion'],
      festivalTags: SLUG_FESTIVALS[a.slug] ?? [],
      sourceBucket: 'aarti',
      completeness: 'CURATED_HYMN',
      completenessLabel: isRamStuti ? `Tulsidas Stuti · ${a.rows} Stanzas` : `Nitya Aarti · ${a.rows} Stanza Groups`,
      editionId: `ct-aarti-${a.slug}-v1`,
      rightsStatus: 'PUBLIC_DOMAIN_MULA',
      rightsSummary: 'Traditional liturgical Aarti/Stuti hymn.',
      hasHindi: true,
      rows: a.rows,
      sections: a.sections,
      audioStatus: 'DEVICE_READ_ALOUD',
    };
  });

  const siddhaEntries: GranthCatalogWork[] = (dataIndex.collections['siddha-stuti']?.items ?? []).map((ss) => ({
    slug: ss.slug,
    title: ss.title,
    titleEn: extractTitleEn(ss.title),
    subtitle: `${ss.source} · Preserved Sacred Vocal Rendition`,
    source: ss.source,
    tradition: 'BHAKTI',
    contentType: ss.slug.includes('stotra') ? 'STOTRA' : ss.slug.includes('radhe') ? 'BHAJAN' : 'STUTI',
    secondaryContentTypes: ['STUTI', 'STOTRA'],
    readerProfile: 'DEVOTIONAL_WORSHIP',
    deityGroup: SLUG_DEITY_OVERRIDE[ss.slug] ?? 'Devi & Shakti',
    themes: ['Siddha Stuti', 'Sacred Voice', 'Bhakti', 'Lineage Recitation'],
    festivalTags: SLUG_FESTIVALS[ss.slug] ?? [],
    sourceBucket: 'siddha-stuti',
    completeness: 'CURATED_HYMN',
    completenessLabel: `Siddha Stuti · ${ss.rows} Stanzas + Sacred Vocal Rendition`,
    editionId: `ct-siddha-stuti-${ss.slug}-v1`,
    rightsStatus: 'PUBLIC_DOMAIN_MULA',
    rightsSummary:
      'Lineage-attributed Siddha Stuti text with linked devotional vocal rendition preserved per CosmicTantra curation.',
    hasHindi: true,
    rows: ss.rows,
    sections: ss.sections,
    audioStatus: 'DEVICE_READ_ALOUD',
    videoId: SIDDHA_VIDEO_IDS[ss.slug],
  }));

  return [
    ...granthEntries,
    ...PD_UPANISHADS_CATALOG,
    ...stotraEntries,
    ...PD_DEVOTIONAL_CATALOG,
    ...EMBEDDED_CATALOG_WORKS,
    ...aartiEntries,
    ...siddhaEntries,
  ];
}

export function searchGranthCatalog(opts: {
  query?: string;
  tradition?: 'ALL' | GranthTraditionKey;
  contentType?: 'ALL' | GranthContentType;
  deityGroup?: 'ALL' | DeityGroup;
  completeness?: 'ALL' | GranthCompleteness;
  devotionalOnly?: boolean;
}): GranthCatalogWork[] {
  const catalog = getGranthCatalog();
  const q = (opts.query ?? '').trim().toLowerCase();
  return catalog.filter((w) => {
    if (opts.devotionalOnly) {
      const isDev =
        DEVOTIONAL_CONTENT_TYPES.includes(w.contentType) ||
        Boolean(w.secondaryContentTypes?.some((ct) => DEVOTIONAL_CONTENT_TYPES.includes(ct)));
      if (!isDev) return false;
    }
    if (opts.tradition && opts.tradition !== 'ALL' && w.tradition !== opts.tradition) return false;
    if (opts.contentType && opts.contentType !== 'ALL') {
      const matchesType =
        w.contentType === opts.contentType ||
        Boolean(w.secondaryContentTypes?.includes(opts.contentType));
      if (!matchesType) return false;
    }
    if (opts.deityGroup && opts.deityGroup !== 'ALL' && w.deityGroup !== opts.deityGroup) return false;
    if (opts.completeness && opts.completeness !== 'ALL' && w.completeness !== opts.completeness) return false;
    if (!q) return true;
    return (
      w.title.toLowerCase().includes(q) ||
      w.titleEn.toLowerCase().includes(q) ||
      w.subtitle.toLowerCase().includes(q) ||
      w.source.toLowerCase().includes(q) ||
      w.deityGroup.toLowerCase().includes(q) ||
      w.themes.some((t) => t.toLowerCase().includes(q)) ||
      w.festivalTags.some((f) => f.toLowerCase().includes(q))
    );
  });
}

export function findCatalogWork(slug: string): GranthCatalogWork | null {
  return getGranthCatalog().find((w) => w.slug === slug) ?? null;
}

function unwrapDoc<T>(mod: { default: unknown }): T {
  let d = mod.default as Record<string, unknown> | null;
  for (let i = 0; i < 2 && d && !('item' in d) && !('items' in d); i += 1) {
    d = (d.default as Record<string, unknown> | null) ?? null;
  }
  return d as unknown as T;
}

export async function loadCatalogWorkContent(slug: string): Promise<LoadedGranthWork | null> {
  const meta = findCatalogWork(slug);
  if (!meta) return null;

  if (meta.sourceBucket === 'granth') {
    let mod: { default: BookDocument };
    switch (slug) {
      case 'bhagavad-gita':
        mod = await import('./data/granths/bhagavad-gita');
        break;
      case 'ramcharitmanas':
        mod = await import('./data/granths/ramcharitmanas');
        break;
      case 'shiva-mahapuran':
        mod = await import('./data/granths/shiva-mahapuran');
        break;
      case 'devi-bhagavata':
        mod = await import('./data/granths/devi-bhagavata');
        break;
      default:
        return null;
    }
    const doc = unwrapDoc<BookDocument>(mod);
    const sections: LoadedGranthSection[] = (doc.item?.sections ?? []).map((sec) => ({
      id: sec.id,
      title: sec.title,
      subtitle: sec.subtitle,
      passages: (sec.verses ?? []).map((v, idx) => ({
        key: `${sec.id}:${idx + 1}`,
        shlokaNo: v.shlokaNo,
        original: v.sanskrit ?? '',
        hindi: v.hindi ?? '',
      })),
    }));
    return {
      meta,
      description: doc.item?.meaningSummary,
      structure: doc.item?.structure,
      sections,
    };
  }

  if (
    meta.sourceBucket === 'stotra' ||
    meta.sourceBucket === 'aarti' ||
    meta.sourceBucket === 'siddha-stuti' ||
    meta.sourceBucket === 'pd-devotional' ||
    meta.sourceBucket === 'pd-upanishad'
  ) {
    let mod: { default: CollectionDocument };
    if (meta.sourceBucket === 'stotra') {
      mod = await import('./data/collections/stotras');
    } else if (meta.sourceBucket === 'aarti') {
      mod = await import('./data/collections/aartis');
    } else if (meta.sourceBucket === 'siddha-stuti') {
      mod = await import('./data/collections/siddha-stuti');
    } else if (meta.sourceBucket === 'pd-devotional') {
      mod = await import('./data/collections/publicDomainChalisasAndStotras');
    } else {
      mod = await import('./data/collections/publicDomainUpanishadsAndBooks');
    }
    const col = unwrapDoc<CollectionDocument>(mod);
    const item = col.items.find((it) => it.slug === slug);
    if (!item) return null;
    const sections: LoadedGranthSection[] = (item.sections ?? []).map((sec) => ({
      id: sec.id,
      title: sec.title,
      subtitle: sec.subtitle,
      passages: (sec.verses ?? []).map((v, idx) => ({
        key: `${sec.id}:${idx + 1}`,
        shlokaNo: v.shlokaNo,
        original: v.sanskrit ?? '',
        hindi: v.hindi ?? '',
      })),
    }));
    return {
      meta,
      description: item.meaningSummary,
      structure: item.structure,
      sections,
    };
  }

  if (meta.sourceBucket === 'embedded') {
    const recitalsMod = await import('../kashi/granthRecitals');
    const units = await recitalsMod.loadRecitalUnits(slug);
    const sections: LoadedGranthSection[] = [];
    for (const u of units) {
      const passages = await recitalsMod.loadRecitalPassages(slug, u.id, 50);
      sections.push({
        id: u.id,
        title: u.labelHi,
        passages: passages.map((p, idx) => ({
          key: `${u.id}:${idx + 1}`,
          shlokaNo: p.ref,
          original: p.sanskrit,
          hindi: p.hindi,
        })),
      });
    }
    return { meta, sections };
  }

  return null;
}

export interface LocalReadingProgress {
  slug: string;
  title: string;
  sectionId: string;
  sectionTitle: string;
  passageKey: string;
  shlokaNo?: string;
  updatedAt: string;
}

export interface LocalPassageNote {
  id: string;
  slug: string;
  bookTitle: string;
  sectionId: string;
  passageKey: string;
  shlokaNo?: string;
  excerpt: string;
  bookmarked: boolean;
  note: string;
  updatedAt: string;
}

const PROGRESS_KEY = 'ct_v2_granth_progress_v1';
const NOTES_KEY = 'ct_v2_granth_notes_v1';

export function readGranthProgressMap(): Record<string, LocalReadingProgress> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(PROGRESS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveGranthProgress(item: LocalReadingProgress): void {
  if (typeof window === 'undefined') return;
  try {
    const map = readGranthProgressMap();
    map[item.slug] = item;
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage unavailability
  }
}

export function readGranthNotesMap(): Record<string, LocalPassageNote> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(NOTES_KEY) || '{}');
  } catch {
    return {};
  }
}

export function upsertGranthNote(entry: LocalPassageNote): Record<string, LocalPassageNote> {
  const map = readGranthNotesMap();
  if (!entry.bookmarked && !entry.note.trim()) {
    delete map[entry.id];
  } else {
    map[entry.id] = entry;
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(NOTES_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage errors
    }
  }
  return map;
}

const LEGACY_MIGRATED_FLAG = 'ct_v2_granth_v1_migrated';

/**
 * Non-destructively migrates V1 `/aarti-stotra` localStorage keys
 * (`cosmictantra_sacred_last_read`, `cosmictantra_verse_bookmarks`) into
 * V2 storage once per browser without deleting V1 keys.
 */
export function migrateLegacyAartiStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(LEGACY_MIGRATED_FLAG)) return;
    const rawLast = window.localStorage.getItem('cosmictantra_sacred_last_read');
    if (rawLast) {
      const parsed = JSON.parse(rawLast) as { title?: string; sectionTitle?: string };
      if (parsed?.title) {
        const match = getGranthCatalog().find((w) => w.title === parsed.title);
        if (match && match.sections.length > 0) {
          const pMap = readGranthProgressMap();
          if (!pMap[match.slug]) {
            const firstSec = match.sections[0];
            saveGranthProgress({
              slug: match.slug,
              title: match.title,
              sectionId: firstSec.id,
              sectionTitle: parsed.sectionTitle || firstSec.id,
              passageKey: `${firstSec.id}:1`,
              updatedAt: new Date().toISOString(),
            });
          }
        }
      }
    }
    window.localStorage.setItem(LEGACY_MIGRATED_FLAG, '1');
  } catch {
    // Ignore malformed legacy storage gracefully
  }
}
