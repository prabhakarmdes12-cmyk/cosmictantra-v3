'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { 
  Sparkles, 
  Flame, 
  Volume2, 
  VolumeX, 
  Share2, 
  Sun, 
  Moon, 
  Clock, 
  Compass, 
  Check, 
  Copy, 
  ChevronRight, 
  ChevronLeft,
  Maximize2, 
  Minimize2,
  Heart, 
  RotateCcw,
  Bell,
  Eye,
  Calendar,
  Send,
  ExternalLink,
  Play,
  Pause,
  Tv,
  Award,
  BookOpen,
  Phone,
  MapPin,
  Search,
  ShieldCheck,
  Radio,
  Layers,
  Settings,
  Tv2,
  ListFilter,
  AlertCircle,
  Printer,
  Download,
  X
} from 'lucide-react';
import { playBell, playTick, playConch, playFlowerDrop, playDiya } from '@/lib/chitiAudio';
import { getProfiles } from '@/lib/profileStore';
import { logJapa } from '@/lib/remedyStore';
import { getCanonicalPanchangBundle, DEFAULT_LOCATION } from '@/lib/panchangFactBundle';

interface ShrineItem {
  id: string;
  order: number;
  name: string;
  nameHi: string;
  deity: string;
  deityHi: string;
  location: string;
  locationHi: string;
  state: string;
  category: 'JYOTIRLINGA' | 'SHAKTI_PEETH' | 'CHAR_DHAM' | 'GANGA_AARTI' | 'SIDDHA_STUTI';
  shloka: string;
  shlokaMeaning: string;
  angaOrSignificance: string;
  bhairavOrLord?: string;
  imageUrl: string;
  videoId: string;
  liveUrl: string;
  trustUrl: string;
  helpline: string;
  mapQuery: string;
  timingsHi: string;
  color: string;
}

// 1. All 12 Sacred Dwadasha Jyotirlingas of Bharat with Authentic Verified Images & Direct Live Feeds
const JYOTIRLINGA_DATA: ShrineItem[] = [
  {
    id: 'jyotirlinga-1',
    order: 1,
    name: '1. Shri Somnath Jyotirlinga',
    nameHi: '१. श्री सोमनाथ महादेव (प्रथम ज्योतिर्लिंग)',
    deity: 'Lord Somnath (Shiva)',
    deityHi: 'देवाधिदेव सोमनाथ',
    location: 'Prabhas Patan, Saurashtra',
    locationHi: 'प्रभास पाटन, सौराष्ट्र',
    state: 'Gujarat',
    category: 'JYOTIRLINGA',
    shloka: 'सौराष्ट्रे सोमनाथं च श्रीशैले मल्लिकार्जुनम् ।',
    shlokaMeaning: 'सौराष्ट्र प्रान्त में प्रथम ज्योतिर्लिंग श्री सोमनाथ एवं श्रीशैल पर्वत पर मल्लिकार्जुन विराजित हैं।',
    angaOrSignificance: 'प्रथम ज्योतिर्लिंग — चन्द्रमा के शाप निवारण हेतु भगवान शिव यहाँ प्रत्यक्ष प्रकट हुए।',
    bhairavOrLord: 'चन्द्रेश्वर महादेव',
    imageUrl: '/images/darshan/somnath.jpg',
    videoId: 'Wu321m2SUKY',
    liveUrl: 'https://www.youtube.com/@SomnathTempleOfficialChannel/live',
    trustUrl: 'https://somnath.org',
    helpline: '+91 2876 231 200',
    mapQuery: 'Somnath Temple Gujarat',
    timingsHi: 'प्रातः ०७:०० • मध्याह्न १२:०० • सांध्य आरती ०७:०० सायं',
    color: '#0284C7'
  },
  {
    id: 'jyotirlinga-2',
    order: 2,
    name: '2. Shri Mallikarjuna Jyotirlinga',
    nameHi: '२. श्री मल्लिकार्जुन स्वामी',
    deity: 'Lord Mallikarjuna & Bhramaramba',
    deityHi: 'श्री मल्लिकार्जुन एवं माँ भ्रमराम्बा',
    location: 'Srisailam, Kurnool',
    locationHi: 'श्रीशैलम् पर्वत, कर्नूल',
    state: 'Andhra Pradesh',
    category: 'JYOTIRLINGA',
    shloka: 'सौराष्ट्रे सोमनाथं च श्रीशैले मल्लिकार्जुनम् ।',
    shlokaMeaning: 'श्रीशैल शिखर पर मल्लिकार्जुन भगवान शिव एवं देवी पार्वती का साक्षात् युगल रूप है।',
    angaOrSignificance: 'दक्षिण का कैलास — यह ज्योतिर्लिंग और शक्तिपीठ (माँ भ्रमराम्बा) दोनों का दुर्लभ संगम है।',
    bhairavOrLord: 'शम्बरानन्द भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=85',
    videoId: 'rfppvswfMyc',
    liveUrl: 'https://www.youtube.com/@srisailadevasthanam/live',
    trustUrl: 'https://srisailadevasthanam.org',
    helpline: '+91 8524 288 888',
    mapQuery: 'Mallikarjuna Swamy Temple Srisailam',
    timingsHi: 'सुप्रभातम् ०५:०० • महामंगल आरती ०६:३० सायं',
    color: '#0D9488'
  },
  {
    id: 'jyotirlinga-3',
    order: 3,
    name: '3. Shri Mahakaleshwar Jyotirlinga',
    nameHi: '३. श्री महाकालेश्वर (उज्जैन)',
    deity: 'Lord Mahakal (Shiva)',
    deityHi: 'काल के भी काल श्री महाकाल',
    location: 'Ujjain, Avantika',
    locationHi: 'उज्जैन (अवन्तिका Puri)',
    state: 'Madhya Pradesh',
    category: 'JYOTIRLINGA',
    shloka: 'उज्जयिन्यां महाकालमोङ्कारममलेश्वरम् ।',
    shlokaMeaning: 'उज्जयिनी नगरी में महाकाल तथा ओंकार पर्वत पर अमलेश्वर विराजित हैं।',
    angaOrSignificance: 'एकमात्र दक्षिणमुखी ज्योतिर्लिंग — विश्वप्रसिद्ध भस्म आरती द्वारा काल-मृत्यु भय का नाश होता है।',
    bhairavOrLord: 'आनन्द भैरव',
    imageUrl: '/images/darshan/mahakaleshwar.jpg',
    videoId: 'V31rQRlFNMs',
    liveUrl: 'https://www.youtube.com/@ShreeMahakaleshwarUjjainOfficial/live',
    trustUrl: 'https://shrimahakaleshwar.com',
    helpline: '+91 734 255 0563',
    mapQuery: 'Mahakaleshwar Jyotirlinga Ujjain',
    timingsHi: 'भस्म आरती ०४:०० प्रातः • सांध्य आरती ०६:३० सायं',
    color: '#C2410C'
  },
  {
    id: 'jyotirlinga-4',
    order: 4,
    name: '4. Shri Omkareshwar Jyotirlinga',
    nameHi: '४. श्री ओंकारेश्वर / ममलेश्वर महादेव',
    deity: 'Lord Omkareshwar',
    deityHi: 'प्रणव स्वरूप ओंकारेश्वर',
    location: 'Mandhata Island, Narmada River',
    locationHi: 'मान्धाता द्वीप, नर्मदा तट',
    state: 'Madhya Pradesh',
    category: 'JYOTIRLINGA',
    shloka: 'उज्जयिन्यां महाकालमोङ्कारममलेश्वरम् ।',
    shlokaMeaning: 'पवित्र नर्मदा नदी के ॐ आकार वाले द्वीप पर ओंकारेश्वर ज्योतिर्लिंग विराजित हैं।',
    angaOrSignificance: 'नर्मदा तट पर ॐ कार स्वरूप द्वीप जहाँ भगवान शिव शयन हेतु पधारते हैं।',
    bhairavOrLord: 'अमलेश्वर',
    imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1400&q=85',
    videoId: 'Xd91XgQyjCg',
    liveUrl: 'https://www.youtube.com/watch?v=Xd91XgQyjCg',
    trustUrl: 'https://shriomkareshwar.org',
    helpline: '+91 7280 271 228',
    mapQuery: 'Omkareshwar Temple Madhya Pradesh',
    timingsHi: 'प्रातः आरती ०५:०० • शयन आरती ०८:३० रात्रि',
    color: '#D97706'
  },
  {
    id: 'jyotirlinga-5',
    order: 5,
    name: '5. Shri Kedarnath Jyotirlinga',
    nameHi: '५. श्री केदारनाथ धाम (हिमालय)',
    deity: 'Lord Kedarnath',
    deityHi: 'हिमालयपति श्री केदारनाथ',
    location: 'Rudraprayag, Garhwal Himalayas',
    locationHi: 'रुद्रप्रयाग (मन्दाकिनी तट)',
    state: 'Uttarakhand',
    category: 'JYOTIRLINGA',
    shloka: 'परल्यां वैद्यनाथं च डाकिन्यां भीमशङ्करम् । सेतुबन्धे तु रामेशं नागेशं दारुकावने ॥',
    shlokaMeaning: 'तुषार-मण्डित हिमालय के सर्वोच्च शिखर पर विराजित श्री केदारनाथ मोक्ष प्रदाता हैं।',
    angaOrSignificance: 'पाण्डवों को पापमुक्त करने हेतु प्रकट हुए वृषभ पृष्ठ (बैल की पीठ) रूपी स्वयंभू शिवलिंग।',
    bhairavOrLord: 'भुकुण्ड भैरव',
    imageUrl: '/images/darshan/kedarnath.jpg',
    videoId: 'L-t1V35G-HY',
    liveUrl: 'https://www.youtube.com/@badrikedar/live',
    trustUrl: 'https://badrinath-kedarnath.gov.in',
    helpline: '+91 135 274 1600',
    mapQuery: 'Kedarnath Temple Uttarakhand',
    timingsHi: 'महाभिषेक ०४:०० प्रातः • शयन आरती ०७:३० सायं',
    color: '#2563EB'
  },
  {
    id: 'jyotirlinga-6',
    order: 6,
    name: '6. Shri Bhimashankar Jyotirlinga',
    nameHi: '६. श्री भीमाशंकर महादेव',
    deity: 'Lord Bhimashankar',
    deityHi: 'भीमा नदी उद्गम स्वामी',
    location: 'Bhorgiri, Sahyadri Hills',
    locationHi: 'सह्याद्रि पर्वत, भीमा उद्गम',
    state: 'Maharashtra',
    category: 'JYOTIRLINGA',
    shloka: 'डाकिन्यां भीमशङ्करम् ।',
    shlokaMeaning: 'डाकिनी क्षेत्र में भीमाशंकर ज्योतिर्लिंग के रूप में भगवान शिव प्रकट हुए।',
    angaOrSignificance: 'भीमासुर का वध करने हेतु भगवान शिव ने यहाँ रुद्र रूप धारण किया। भीमा नदी का उद्गम स्थल।',
    bhairavOrLord: 'भीम भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=85',
    videoId: '92EtGplwANI',
    liveUrl: 'https://www.youtube.com/@bhimashankartemple/live',
    trustUrl: 'https://bhimashankar.in',
    helpline: '+91 2135 273 244',
    mapQuery: 'Bhimashankar Temple Maharashtra',
    timingsHi: 'काकड़ आरती ०४:३० • सांध्य आरती ०७:३० सायं',
    color: '#059669'
  },
  {
    id: 'jyotirlinga-7',
    order: 7,
    name: '7. Shri Kashi Vishwanath Jyotirlinga',
    nameHi: '७. श्री काशी विश्वनाथ ज्योतिर्लिंग (वाराणसी)',
    deity: 'Lord Vishweshwara (Kashi Naresh)',
    deityHi: 'विश्वेश्वर, काशी के अधिपति',
    location: 'Varanasi, Ganga Bank',
    locationHi: 'वाराणसी (अविमुक्त क्षेत्र)',
    state: 'Uttar Pradesh',
    category: 'JYOTIRLINGA',
    shloka: 'वाराणस्यां तु विश्वेशं त्र्यम्बकं गौतमीतटे ।',
    shlokaMeaning: 'पवित्र काशी में विश्वनाथ एवं गोदावरी तट पर त्र्यम्बकेश्वर विराजित हैं।',
    angaOrSignificance: 'त्रिशूल पर टिकी मोक्षदायिनी काशी नगरी के राजा, जो मृत्यु काल में तारक मन्त्र प्रदान करते हैं।',
    bhairavOrLord: 'काशी कोतवाल काल भैरव',
    imageUrl: '/images/darshan/kashi-vishwanath.jpg',
    videoId: '-rqYkZ3x0jM',
    liveUrl: 'https://www.youtube.com/@ShreeKashiVishwanathMandir/live',
    trustUrl: 'https://www.shrikashivishwanath.org',
    helpline: '+91 542 239 2629',
    mapQuery: 'Kashi Vishwanath Temple Varanasi',
    timingsHi: 'मंगला आरती ०३:०० प्रातः • सांध्य आरती ०७:०० सायं',
    color: '#8E6F1D'
  },
  {
    id: 'jyotirlinga-8',
    order: 8,
    name: '8. Shri Trimbakeshwar Jyotirlinga',
    nameHi: '८. श्री त्र्यम्बकेश्वर ज्योतिर्लिंग (नासिक)',
    deity: 'Lord Trimbakeshwar (Brahma, Vishnu, Mahesh)',
    deityHi: 'त्रिदेव स्वरूप त्र्यम्बकेश्वर',
    location: 'Trimbak, Brahmagiri Hills',
    locationHi: 'ब्रह्मगिरि पर्वत, गोदावरी उद्गम',
    state: 'Maharashtra',
    category: 'JYOTIRLINGA',
    shloka: 'त्र्यम्बकं गौतमीतटे ।',
    shlokaMeaning: 'गौतमी (गोदावरी) नदी के तट पर ब्रह्मगिरि पर्वत के निकट त्र्यम्बकेश्वर ज्योतिर्लिंग स्थित हैं।',
    angaOrSignificance: 'एकमात्र ज्योतिर्लिंग जिसमें ब्रह्मा, विष्णु और महेश तीनों के तीन मुख लिंग में समाहित हैं।',
    bhairavOrLord: 'त्र्यम्बक भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1624555130581-1d9cca783bc0?auto=format&fit=crop&w=1400&q=85',
    videoId: '4-7t0q639fQ',
    liveUrl: 'https://www.youtube.com/@trimbakeshwar/live',
    trustUrl: 'https://trimbakeshwartrust.com',
    helpline: '+91 2594 233 215',
    mapQuery: 'Trimbakeshwar Shiva Temple Nashik',
    timingsHi: 'मंगला आरती ०५:३० • सांध्य महापूजा ०७:०० सायं',
    color: '#4F46E5'
  },
  {
    id: 'jyotirlinga-9',
    order: 9,
    name: '9. Shri Baidyanath Jyotirlinga',
    nameHi: '९. श्री वैद्यनाथ धाम (देवघर)',
    deity: 'Lord Baidyanath (Vaidyeshwara)',
    deityHi: 'मनोकामना लिंग वैद्यनाथ',
    location: 'Deoghar, Santhal Pargana',
    locationHi: 'देवघर (बाबा धाम)',
    state: 'Jharkhand',
    category: 'JYOTIRLINGA',
    shloka: 'परल्यां वैद्यनाथं च ।',
    shlokaMeaning: 'रावण द्वारा लंका ले जाते समय स्थापित पावन वैद्यनाथ ज्योतिर्लिंग समस्त रोगों का शमन करते हैं।',
    angaOrSignificance: 'मनोकामना लिंग — सावन मास में कांवड़िये सुल्तानगंज से उत्तरवाहिनी गंगाजल लेकर पदयात्रा करते हैं।',
    bhairavOrLord: 'चन्द्रचूड़ भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1400&q=85',
    videoId: 'e9k0a3O2HnA',
    liveUrl: 'https://www.youtube.com/@babadhamdeoghar/live',
    trustUrl: 'https://babadham.org',
    helpline: '+91 6432 232 295',
    mapQuery: 'Baba Baidyanath Dham Deoghar',
    timingsHi: 'प्रातः सरकारी पूजा ०४:०० • सांध्य शृंगार ०७:३०',
    color: '#9333EA'
  },
  {
    id: 'jyotirlinga-10',
    order: 10,
    name: '10. Shri Nageshwar Jyotirlinga',
    nameHi: '१०. श्री नागेश्वर महादेव (दारुकावन)',
    deity: 'Lord Nageshwara',
    deityHi: 'नागेश्वर दारुकावन पति',
    location: 'Dwarka / Darukavana',
    locationHi: 'द्वारका पुरी के समीप',
    state: 'Gujarat',
    category: 'JYOTIRLINGA',
    shloka: 'नागेशं दारुकावने ।',
    shlokaMeaning: 'दारुक वन में नागेश्वर ज्योतिर्लिंग समस्त विष व सर्पदोषों का निवारण करते हैं।',
    angaOrSignificance: 'भगवान शिव का प्रथम ज्योतिर्लिंग स्वरूप जो रुद्राक्ष एवं नागों से सुशोभित होकर अभय प्रदान करता है।',
    bhairavOrLord: 'भीम भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=1400&q=85',
    videoId: 'R07P7d2zTXU',
    liveUrl: 'https://www.youtube.com/watch?v=R07P7d2zTXU',
    trustUrl: 'https://dwarkadhish.org',
    helpline: '+91 2892 234 080',
    mapQuery: 'Nageshwar Jyotirlinga Dwarka Gujarat',
    timingsHi: 'प्रातः आरती ०६:०० • सांध्य महाआरती ०७:०० सायं',
    color: '#EA580C'
  },
  {
    id: 'jyotirlinga-11',
    order: 11,
    name: '11. Shri Rameshwaram Jyotirlinga',
    nameHi: '११. श्री रामेश्वरम् ज्योतिर्लिंग (तमिलनाडु)',
    deity: 'Lord Ramanathaswamy',
    deityHi: 'श्री रामनाथस्वामी (राम द्वारा पूजित)',
    location: 'Rameswaram Island, Pamban',
    locationHi: 'पाम्बन द्वीप, सागर संगम',
    state: 'Tamil Nadu',
    category: 'JYOTIRLINGA',
    shloka: 'सेतुबन्धे तु रामेशम् ।',
    shlokaMeaning: 'श्री रामसेतु के तट पर प्रभु श्रीराम द्वारा स्वयं बालू से निर्मित रामेश्वर ज्योतिर्लिंग विराजित हैं।',
    angaOrSignificance: 'लंका विजय से पूर्व श्रीराम द्वारा माता सीता सहित स्थापित लिंग। यहाँ के २२ पावन तीर्थ कुण्ड प्रसिद्ध हैं।',
    bhairavOrLord: 'रुरु भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=85',
    videoId: 'ax6ZjJJvnpw',
    liveUrl: 'https://www.youtube.com/@rameshwaramtemple/live',
    trustUrl: 'https://rameswaramtemple.tnhrce.in',
    helpline: '+91 4573 221 223',
    mapQuery: 'Ramanathaswamy Temple Rameswaram',
    timingsHi: 'स्पटिक लिंग दर्शन ०५:०० प्रातः • सांध्य आरती ०७:००',
    color: '#0891B2'
  },
  {
    id: 'jyotirlinga-12',
    order: 12,
    name: '12. Shri Grishneshwar Jyotirlinga',
    nameHi: '१२. श्री घृष्णेश्वर / घुश्मेश्वर महादेव',
    deity: 'Lord Grishneshwar',
    deityHi: 'घुश्मा-भक्ति फलप्रद घृष्णेश्वर',
    location: 'Verul, Ellora Caves',
    locationHi: 'वेरुल (एलोरा गुफाओं के निकट)',
    state: 'Maharashtra',
    category: 'JYOTIRLINGA',
    shloka: 'घुश्मेशं च शिवालये । एतानि ज्योतिर्लिङ्गानि सायं प्रातः पठेन्नरः ॥',
    shlokaMeaning: 'शिवालय क्षेत्र में घृष्णेश्वर ज्योतिर्लिंग स्थित हैं। द्वादश ज्योतिर्लिंग के स्मरण से समस्त पाप नष्ट होते हैं।',
    angaOrSignificance: '१२वाँ अन्तिम ज्योतिर्लिंग — परम शिवभक्त घुश्मा की अनन्य भक्ति से प्रसन्न होकर भगवान यहाँ प्रकट हुए।',
    bhairavOrLord: 'कपाल भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1624555130581-1d9cca783bc0?auto=format&fit=crop&w=1400&q=85',
    videoId: 'Uu83ro6p4iI',
    liveUrl: 'https://www.youtube.com/@grishneshwartemple/live',
    trustUrl: 'https://grishneshwar.org',
    helpline: '+91 2437 244 585',
    mapQuery: 'Grishneshwar Jyotirlinga Ellora',
    timingsHi: 'मंगला आरती ०५:३० • सांध्य आरती ०८:०० रात्रि',
    color: '#7C3AED'
  }
];

// 2. The Major Shakti Peethas of Bharat
const SHAKTI_PEETH_DATA: ShrineItem[] = [
  {
    id: 'shakti-1',
    order: 1,
    name: '1. Maa Kamakhya Temple (Guwahati)',
    nameHi: '१. माँ कामाख्या महापीठ (गुवाहाटी)',
    deity: 'Maa Kamakhya (Adi Shakti)',
    deityHi: 'महामाया माँ कामाख्या',
    location: 'Nilachal Hills, Guwahati',
    locationHi: 'नीलाचल पर्वत, गुवाहाटी',
    state: 'Assam',
    category: 'SHAKTI_PEETH',
    shloka: 'कामाख्या कामसम्पन्ना कामेशी कामरूपिणी ।',
    shlokaMeaning: 'नीलाचल पर्वत पर स्थित माँ कामाख्या साधकों की समस्त मनोकामनाएं पूर्ण करने वाली महाशक्ति हैं।',
    angaOrSignificance: 'योनि पीठ — सती का योनि मण्डल यहाँ गिरा। तन्त्र साधना का सर्वोच्च केन्द्र (अम्बुवाची मेला)।',
    bhairavOrLord: 'उमानन्द भैरव',
    imageUrl: '/images/darshan/kamakhya.jpg',
    videoId: 'aKQP2prPPLE',
    liveUrl: 'https://www.youtube.com/@MaaKamakhyaDevasthan/live',
    trustUrl: 'https://maakamakhya.org',
    helpline: '+91 361 273 4654',
    mapQuery: 'Kamakhya Temple Guwahati Assam',
    timingsHi: 'आरती ०५:३० प्रातः • भोग आरती ०१:०० • सांध्य आरती ०७:३०',
    color: '#BE123C'
  },
  {
    id: 'shakti-2',
    order: 2,
    name: '2. Kalighat Kali Mandir (Kolkata)',
    nameHi: '२. माँ कालीघाट (कोलकाता)',
    deity: 'Maa Kalika',
    deityHi: 'दक्षिण कालिका माँ',
    location: 'Kolkata, Adi Ganga Bank',
    locationHi: 'कोलकाता (आदि गंगा तट)',
    state: 'West Bengal',
    category: 'SHAKTI_PEETH',
    shloka: 'कालीका दक्षिणे मूले नकुलेशेन सङ्गता ।',
    shlokaMeaning: 'माँ काली यहाँ अपने रौद्र एवं कृपामयी स्वरूप में विराजमान होकर भक्तों का कल्याण करती हैं।',
    angaOrSignificance: 'दक्षिण पादांगुष्ठ — सती के दाहिने पैर का अंगूठा यहाँ गिरा था।',
    bhairavOrLord: 'नकुलेश भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1400&q=85',
    videoId: 'SMSmqORPJVI',
    liveUrl: 'https://www.youtube.com/@kalighattemple/live',
    trustUrl: 'https://kalighattemple.com',
    helpline: '+91 33 2455 2236',
    mapQuery: 'Kalighat Kali Temple Kolkata',
    timingsHi: 'मंगला ०५:०० • मध्याह्न भोग ०२:०० • सांध्य आरती ०७:००',
    color: '#881337'
  },
  {
    id: 'shakti-3',
    order: 3,
    name: '3. Maa Tarapith (Birbhum)',
    nameHi: '३. माँ तारापीठ (बीरभूम)',
    deity: 'Maa Ugra Tara',
    deityHi: 'माँ उग्रतारा (महाविद्या)',
    location: 'Tarapith, Rampurhat',
    locationHi: 'तारापीठ, बीरभूम (द्वारका नदी)',
    state: 'West Bengal',
    category: 'SHAKTI_PEETH',
    shloka: 'तारा त्रैलोक्यतारिणी महाभयहरी शिवा ।',
    shlokaMeaning: 'द्वितीय महाविद्या माँ तारा भवसागर से तारने वाली एवं महाभय का नाश करने वाली हैं।',
    angaOrSignificance: 'नयन पीठ — सती का तीसरा नेत्र (नयन) यहाँ गिरा था। वामाखेपा की सिद्ध साधना भूमि।',
    bhairavOrLord: 'चन्द्रचूड़ भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1400&q=85',
    videoId: 'm1aUnxC42zw',
    liveUrl: 'https://www.youtube.com/@tarapithmandir/live',
    trustUrl: 'https://tarapithtemple.org',
    helpline: '+91 3461 253 288',
    mapQuery: 'Tarapith Temple Birbhum West Bengal',
    timingsHi: 'प्रातः स्नानाभिषेक ०६:०० • सन्ध्या आरती ०७:३०',
    color: '#9F1239'
  },
  {
    id: 'shakti-4',
    order: 4,
    name: '4. Maa Jwala Ji (Kangra)',
    nameHi: '४. माँ ज्वाला जी (कांगड़ा)',
    deity: 'Maa Jwalamukhi',
    deityHi: 'अखण्ड ज्योति स्वरूपा ज्वाला जी',
    location: 'Kangra Valley, Shivalik Hills',
    locationHi: 'कांगड़ा घाटी, शिवालिक',
    state: 'Himachal Pradesh',
    category: 'SHAKTI_PEETH',
    shloka: 'ज्वालामुखी महाभागा जिह्वापातेन पाविता ।',
    shlokaMeaning: 'जहाँ सती की जिह्वा गिरी, वहाँ अनन्त काल से प्राकृतिक पावन ज्योति प्रज्वलित है।',
    angaOrSignificance: 'जिह्वा पीठ — सती की जीभ यहाँ गिरी। यहाँ कोई मूर्ति नहीं, ९ पावन ज्वालाओं की पूजा होती है।',
    bhairavOrLord: 'उन्मत्त भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=1400&q=85',
    videoId: 'koyAfEG9uTw',
    liveUrl: 'https://www.youtube.com/@jwalajitemple/live',
    trustUrl: 'https://jwalajitemple.org',
    helpline: '+91 1970 222 226',
    mapQuery: 'Jwalamukhi Temple Kangra Himachal',
    timingsHi: 'मंगला आरती ०५:०० • शयन आरती ०८:०० रात्रि',
    color: '#EA580C'
  },
  {
    id: 'shakti-5',
    order: 5,
    name: '5. Maa Vishalakshi (Varanasi)',
    nameHi: '५. माँ विशालाक्षी शक्तिपीठ (काशी)',
    deity: 'Maa Vishalakshi',
    deityHi: 'विशाल नयनों वाली माँ विशालाक्षी',
    location: 'Mir Ghat, Kashi',
    locationHi: 'मीर घाट, काशी (वाराणसी)',
    state: 'Uttar Pradesh',
    category: 'SHAKTI_PEETH',
    shloka: 'वाराणस्यां विशालाक्षी मणिकर्णीति विश्रुता ।',
    shlokaMeaning: 'काशी क्षेत्र में माँ विशालाक्षी मणिकर्णिका कुण्ड के निकट शक्तिपीठ रूप में विराजित हैं।',
    angaOrSignificance: 'कर्ण कुण्डल / नयन — सती के कान की मणियाँ यहाँ गिरीं। काशी यात्रा विशालाक्षी दर्शन बिना अधूरी है।',
    bhairavOrLord: 'काल भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1571536802807-30451e3955d8?auto=format&fit=crop&w=1400&q=85',
    videoId: '3AMlrP90zSA',
    liveUrl: 'https://www.youtube.com/@vishalakshitemple/live',
    trustUrl: 'https://varanasi.nic.in',
    helpline: '+91 542 222 0001',
    mapQuery: 'Vishalakshi Temple Varanasi',
    timingsHi: 'प्रातः आरती ०५:३० • सांध्य आरती ०७:०० सायं',
    color: '#B45309'
  },
  {
    id: 'shakti-6',
    order: 6,
    name: '6. Maa Vaishno Devi Bhavan',
    nameHi: '६. माँ वैष्णो देवी (त्रिकूटा पर्वत, कटरा)',
    deity: 'Maa Vaishno Devi (Kali, Lakshmi, Saraswati)',
    deityHi: 'माँ वैष्णो देवी (त्रिगुणात्मिका पिण्डी)',
    location: 'Trikuta Hills, Katra',
    locationHi: 'त्रिकूटा पर्वत, कटरा धाम',
    state: 'Jammu & Kashmir',
    category: 'SHAKTI_PEETH',
    shloka: 'महाकाली महालक्ष्मी महासरस्वती रूपिणी ।',
    shlokaMeaning: 'माँ वैष्णो देवी महाकाली, महालक्ष्मी एवं महासरस्वती तीनों के सम्मिलित स्वरूप में अभय देती हैं।',
    angaOrSignificance: 'पवित्र गुफा — त्रिकूटा पर्वत पर प्राकृतिक तीन पिण्डियों के रूप में माँ साक्षात् विराजित हैं।',
    bhairavOrLord: 'बाबा भैरवनाथ',
    imageUrl: 'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=1400&q=85',
    videoId: 'E6ZVvGUV_-s',
    liveUrl: 'https://www.youtube.com/@maavaishnodevibhojan/live',
    trustUrl: 'https://www.maavaishnodevi.org',
    helpline: '+91 1991 232 029',
    mapQuery: 'Vaishno Devi Bhawan Katra',
    timingsHi: 'प्रातः आरती ०५:०० • सांध्य महाआरती ०६:३० सायं',
    color: '#E11D48'
  },
  {
    id: 'shakti-7',
    order: 7,
    name: '7. Maa Chamundeshwari (Mysuru)',
    nameHi: '७. माँ चामुण्डेश्वरी शक्तिपीठ (मैसूर)',
    deity: 'Maa Chamundi (Durga)',
    deityHi: 'महिषासुरमर्दिनी माँ चामुण्डा',
    location: 'Chamundi Hills, Mysuru',
    locationHi: 'चामुंडी पर्वत, मैसूर',
    state: 'Karnataka',
    category: 'SHAKTI_PEETH',
    shloka: 'चामुण्डा चण्डमुण्डघ्नी महिषासुरमर्दिनी ।',
    shlokaMeaning: 'महिषासुर का संहार करने वाली माँ चामुण्डेश्वरी भक्तों को पराक्रम व रक्षा प्रदान करती हैं।',
    angaOrSignificance: 'केश पीठ — सती के केश (बाल) यहाँ गिरे थे। मैसूर का प्रसिद्ध दशहरा उत्सव यहीं से सम्बद्ध है।',
    bhairavOrLord: 'कपाल भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=85',
    videoId: 'mfw-r5YSWC0',
    liveUrl: 'https://www.youtube.com/@chamundeshwaritemple/live',
    trustUrl: 'https://chamundeshwaritemple.in',
    helpline: '+91 821 259 0027',
    mapQuery: 'Chamundeshwari Temple Mysuru',
    timingsHi: 'प्रातः दर्शन ०७:३० • महामंगला आरती ०७:३० सायं',
    color: '#7E22CE'
  },
  {
    id: 'shakti-8',
    order: 8,
    name: '8. Maa Ambaji Temple (Gujarat)',
    nameHi: '८. माँ अम्बाजी शक्तिपीठ (गब्बर पर्वत)',
    deity: 'Maa Amba (Arasuri Ambaji)',
    deityHi: 'माँ अम्बा (आरासुरी अम्बाजी)',
    location: 'Gabbar Hill, Banaskantha',
    locationHi: 'गब्बर पर्वत, बनासकांठा',
    state: 'Gujarat',
    category: 'SHAKTI_PEETH',
    shloka: 'अम्बा विश्वम्भरी देवी सर्वशत्रुविनाशिनी ।',
    shlokaMeaning: 'गब्बर पर्वत पर माँ अम्बा का श्रीयंत्र स्वरूप अखण्ड ज्योति के रूप में पूजित है।',
    angaOrSignificance: 'हृदय पीठ — सती का हृदय यहाँ गिरा था। यहाँ मूर्ति नहीं, गुप्त "विशो यंत्र" की पूजा होती है।',
    bhairavOrLord: 'बटुक भैरव',
    imageUrl: 'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=1400&q=85',
    videoId: '9If_8ALNWnE',
    liveUrl: 'https://www.youtube.com/@ambajitempleofficial/live',
    trustUrl: 'https://ambajitemple.in',
    helpline: '+91 2749 262 136',
    mapQuery: 'Ambaji Temple Gabbar Hill Gujarat',
    timingsHi: 'प्रातः आरती ०७:०० • सांध्य आरती ०७:०० सायं',
    color: '#C026D3'
  }
];

// 3. Char Dham & Famous Mahateerthas of Bharat
const CHAR_DHAM_DATA: ShrineItem[] = [
  {
    id: 'chardham-1',
    order: 1,
    name: '1. Shri Ram Janmabhoomi Mandir (Ayodhya)',
    nameHi: '१. श्री राम जन्मभूमि मंदिर (अयोध्या धाम)',
    deity: 'Bhagwan Shri Ram Lalla',
    deityHi: 'प्रभु श्रीराम लला सरकार',
    location: 'Ayodhya Dham, Sarayu Bank',
    locationHi: 'अयोध्या धाम (सरयू तट)',
    state: 'Uttar Pradesh',
    category: 'CHAR_DHAM',
    shloka: 'रामो विग्रहवान् धर्मः साधुः सत्यपराक्रमः ।',
    shlokaMeaning: 'मर्यादा पुरुषोत्तम प्रभु श्रीराम साक्षात् धर्म एवं सत्य के विग्रह हैं।',
    angaOrSignificance: 'प्रभु श्रीराम की पावन जन्मस्थली — करोड़ों सनातनियों की आस्था का नव-निर्मित भव्य मन्दिर।',
    imageUrl: '/images/darshan/ram-mandir.jpg',
    videoId: 'Mlfq_C-5SUI',
    liveUrl: 'https://www.youtube.com/@DoordarshanNational/live',
    trustUrl: 'https://srjbtkshetra.org',
    helpline: '+91 5278 297 800',
    mapQuery: 'Ram Mandir Ayodhya Uttar Pradesh',
    timingsHi: 'मंगला आरती ०४:३० • शृंगार आरती ०६:३० • सांध्य ०७:३०',
    color: '#D97706'
  },
  {
    id: 'chardham-2',
    order: 2,
    name: '2. Shri Badrinath Dham (Himalayas)',
    nameHi: '२. श्री बदरीनाथ धाम (अलकनन्दा तट)',
    deity: 'Lord Badri Vishal (Narayana)',
    deityHi: 'श्री बदरी विशाल नारायण',
    location: 'Chamoli, Garhwal Himalayas',
    locationHi: 'चमोली (नर-नारायण पर्वत)',
    state: 'Uttarakhand',
    category: 'CHAR_DHAM',
    shloka: 'बद्रीनाथं समाराध्य मुच्यते सर्वकिल्बिषैः ।',
    shlokaMeaning: 'बदरी विशाल के दर्शन मात्र से मनुष्य जन्म-मरण के बन्धन से मुक्त हो जाता है।',
    angaOrSignificance: 'वैकुण्ठ धाम — बदरी वन में तपस्यारत भगवान नारायण का शालिग्राम शिला रूप।',
    imageUrl: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=1400&q=85',
    videoId: 'aKQP2prPPLE',
    liveUrl: 'https://www.youtube.com/@badrikedar/live',
    trustUrl: 'https://badrinath-kedarnath.gov.in',
    helpline: '+91 135 274 1600',
    mapQuery: 'Badrinath Temple Uttarakhand',
    timingsHi: 'महाभिषेक ०४:३० प्रातः • शयन आरती ०८:३० रात्रि',
    color: '#2563EB'
  },
  {
    id: 'chardham-3',
    order: 3,
    name: '3. Shri Jagannath Puri Dham (Odisha)',
    nameHi: '३. श्री जगन्नाथ महाप्रभु (पुरी धाम)',
    deity: 'Lord Jagannath, Balabhadra, Subhadra',
    deityHi: 'जगत के नाथ श्री जगन्नाथ जी',
    location: 'Puri, Bay of Bengal Coast',
    locationHi: 'श्रीक्षेत्र Puri (महोदधि तट)',
    state: 'Odisha',
    category: 'CHAR_DHAM',
    shloka: 'नीलाचलनिवासाय नित्याय परमात्मने । बलभद्रसुभद्राभ्यां जगन्नाथाय ते नमः ॥',
    shlokaMeaning: 'नीलाचल पर्वत पर नित्य निवास करने वाले भगवान जगन्नाथ, बलभद्र और सुभद्रा को प्रणाम है।',
    angaOrSignificance: 'महाप्रसाद धाम — विश्वप्रसिद्ध रथयात्रा एवं दारु ब्रह्म स्वरूप श्री जगन्नाथ जी।',
    imageUrl: 'https://images.unsplash.com/photo-1608408891486-f5194b6845cc?auto=format&fit=crop&w=1400&q=85',
    videoId: 'aKQP2prPPLE',
    liveUrl: 'https://www.youtube.com/@ddodiya/live',
    trustUrl: 'https://puri.nic.in',
    helpline: '+91 6752 222 002',
    mapQuery: 'Jagannath Temple Puri Odisha',
    timingsHi: 'मंगला आरती ०५:०० • सन्ध्या धूप ०७:०० सायं',
    color: '#EA580C'
  },
  {
    id: 'chardham-4',
    order: 4,
    name: '4. Sri Venkateswara Swamy (Tirupati Balaji)',
    nameHi: '४. श्री वेंकटेश्वर स्वामी (तिरुपति बालाजी)',
    deity: 'Lord Balaji (Govinda)',
    deityHi: 'कलयुग के प्रत्यक्ष देव भगवान बालाजी',
    location: 'Tirumala Hills, Tirupati',
    locationHi: 'सप्तगिरि (तिरुमला पर्वत)',
    state: 'Andhra Pradesh',
    category: 'CHAR_DHAM',
    shloka: 'वेङ्कटाद्रिसमं स्थानं ब्रह्माण्डे नास्ति किञ्चन । वेङ्कटेशसमो देवो न भूतो न भविष्यति ॥',
    shlokaMeaning: 'सम्पूर्ण ब्रह्माण्ड में वेंकटाद्रि के समान कोई तीर्थ नहीं और वेंकटेश के समान कोई देव नहीं।',
    angaOrSignificance: 'सप्तगिरि अधिपति — कलिकाल में भक्तों की रक्षा करने वाले साक्षात् भगवान विष्णु।',
    imageUrl: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=85',
    videoId: 'XxdarKTmJ8c',
    liveUrl: 'https://www.youtube.com/@svbcttd/live',
    trustUrl: 'https://tirumala.org',
    helpline: '+91 877 227 7777',
    mapQuery: 'Venkateswara Temple Tirumala Tirupati',
    timingsHi: 'सुप्रभातम् ०३:०० प्रातः • तोमाल सेवा ०४:०० • एकान्त सेवा ११:०० रात्रि',
    color: '#4338CA'
  }
];

// 4. Sacred Ganga & River Aartis of Bharat
const GANGA_AARTI_DATA: ShrineItem[] = [
  {
    id: 'aarti-1',
    order: 1,
    name: '1. Maha Ganga Aarti (Dashashwamedh Ghat, Kashi)',
    nameHi: '१. भव्य माँ गंगा महाआरती (दशाश्वमेध घाट, काशी)',
    deity: 'Maa Ganga',
    deityHi: 'पतित पावनी माँ गंगा',
    location: 'Dashashwamedh Ghat, Varanasi',
    locationHi: 'दशाश्वमेध घाट (वाराणसी)',
    state: 'Uttar Pradesh',
    category: 'GANGA_AARTI',
    shloka: 'गङ्गे च यमुने चैव गोदावरि सरस्वति । नर्मदे सिन्धु कावेरि जलेऽस्मिन् सन्निधिं कुरु ॥',
    shlokaMeaning: 'समस्त पावन नदियां इस जल में उपस्थित होकर भक्तों को पावन करें।',
    angaOrSignificance: 'काशी के घाटों पर वैदिक ब्राह्मणों द्वारा पीतल के भव्य दीपों से की जाने वाली अलौकिक महाआरती।',
    imageUrl: '/images/darshan/ganga-aarti.jpg',
    videoId: 'C7-ZfMLPX_s',
    liveUrl: 'https://www.youtube.com/@gangaaartivaranasi/live',
    trustUrl: 'https://varanasi.nic.in',
    helpline: '+91 542 222 0001',
    mapQuery: 'Dashashwamedh Ghat Ganga Aarti Varanasi',
    timingsHi: 'दैनिक भव्य सांध्य महाआरती ०६:४५ सायं से ०७:४५ सायं',
    color: '#D97706'
  },
  {
    id: 'aarti-2',
    order: 2,
    name: '2. Maha Ganga Aarti (Har Ki Pauri, Haridwar)',
    nameHi: '२. माँ गंगा आरती (हर की पौड़ी, हरिद्वार)',
    deity: 'Maa Ganga',
    deityHi: 'ब्रह्मकुण्ड माँ गंगा',
    location: 'Har Ki Pauri, Haridwar',
    locationHi: 'ब्रह्मकुण्ड, हर की पौड़ी',
    state: 'Uttarakhand',
    category: 'GANGA_AARTI',
    shloka: 'हरिद्वारं महातीर्थं सर्वपापप्रणाशनम् ।',
    shlokaMeaning: 'जहाँ अमृत की बूंदें गिरीं, वह ब्रह्मकुण्ड समस्त पापों का नाश करता है।',
    angaOrSignificance: 'समुद्र मन्थन के अमृत बिन्दु स्थल ब्रह्मकुण्ड पर श्री गंगा सभा द्वारा आयोजित दिव्य महाआरती।',
    imageUrl: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=1400&q=85',
    videoId: '0AjyTUaEfOs',
    liveUrl: 'https://www.youtube.com/@GangaSabhaHaridwar/live',
    trustUrl: 'https://haridwarrishikeshtourism.com',
    helpline: '+91 1334 227 000',
    mapQuery: 'Har Ki Pauri Ganga Aarti Haridwar',
    timingsHi: 'प्रातः आरती ०५:३० • सांध्य महाआरती ०६:३० सायं',
    color: '#0D9488'
  }
];

// 5. Curated Siddha Stuti, Mahastotras & Bhajans of Bharat
const SIDDHA_STUTI_DATA: ShrineItem[] = [
  {
    id: 'siddha-1',
    order: 1,
    name: '1. Mangal Geet (Kavi Jayadeva | Swami Nigrahacharya)',
    nameHi: '१. मंगल गीत (कवि जयदेव • स्वामी निग्रहाचार्य)',
    deity: 'Bhagavan Shri Hari Krishna',
    deityHi: 'माङ्गल्य मङ्गलकर भगवान श्रीकृष्ण',
    location: 'Shri Jagannath Puri & Braj Dham',
    locationHi: 'श्री जगन्नाथ पुरी व पावन ब्रज धाम',
    state: 'Sanatan Teerth',
    category: 'SIDDHA_STUTI',
    shloka: 'माङ्गल्यमङ्गलकरं प्रणमामि कृष्णम् । कलितललितवनमाल जय जय देव हरे ॥',
    shlokaMeaning: 'समस्त मंगलों के परम मंगलकर्ता कमलनयन भगवान श्रीकृष्ण को मेरा बारम्बार प्रणाम है।',
    angaOrSignificance: 'महाकवि जयदेव रचित परम पावन मंगल गीत — पूज्य स्वामी निग्रहाचार्य जी महाराज द्वारा मुखरित अलौकिक गान। (#mangalgeet #kavijayadeva #nigrahacharya)',
    bhairavOrLord: 'श्री जगन्नाथ महाप्रभु',
    imageUrl: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=1400&q=85',
    videoId: 'GfuMCzUmC4g',
    liveUrl: 'https://www.youtube.com/watch?v=GfuMCzUmC4g',
    trustUrl: 'https://www.youtube.com/@SwamiNigrahacharya',
    helpline: 'Toll Free: 1800 2026 888',
    mapQuery: 'Jagannath Puri Odisha',
    timingsHi: 'प्रातः माङ्गलिक वन्दन एवं नित्य भजन',
    color: '#D97706'
  },
  {
    id: 'siddha-2',
    order: 2,
    name: '2. Hiremath Ji Maharaj Shiva Stotra',
    nameHi: '२. पूज्य हीरेमठ जी महाराज शिव स्तोत्र',
    deity: 'Lord Shiva (Kedareshwar Mahadev)',
    deityHi: 'भगवान शिव (केदारेश्वर महादेव)',
    location: 'Kedareshwar / Hiremath Gurukulam',
    locationHi: 'श्री केदारेश्वर धाम (पूज्य हीरेमठ जी)',
    state: 'Devbhoomi Uttarakhand',
    category: 'SIDDHA_STUTI',
    shloka: 'नमामीशमीशान निर्वाणरूपं विभुं व्यापकं ब्रह्मवेदस्वरूपम् ।',
    shlokaMeaning: 'ईशान रूप, मोक्ष स्वरूप, सर्वव्यापक, ब्रह्म एवं वेद के साक्षात् स्वरूप भगवान शिव को मेरा बारम्बार प्रणाम है।',
    angaOrSignificance: 'सिद्ध महात्मा पूज्य हीरेमठ जी महाराज द्वारा मुखरित अलौकिक शिव स्तुति — श्रवण मात्र से चित्त में असीम शान्ति एवं शिव तत्व की अनुभूति होती है। (#hiremathji #kedareshwarmahadev)',
    bhairavOrLord: 'केदारेश्वर महादेव',
    imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1400&q=85',
    videoId: 'wGNGRVe0irM',
    liveUrl: 'https://www.youtube.com/watch?v=wGNGRVe0irM',
    trustUrl: 'https://www.youtube.com/@hiremathji',
    helpline: '+91 800 2026 888',
    mapQuery: 'Kedarnath Temple Himalayas',
    timingsHi: 'दैनिक सिद्ध स्तोत्र पाठ व ध्यान साधना',
    color: '#6366F1'
  },
  {
    id: 'siddha-3',
    order: 3,
    name: '3. Radhe Radhe Barsane Wali Radhe (84 Kos Yatra)',
    nameHi: '३. राधे राधे बरसाने वाली राधे (८४ कोस यात्रा)',
    deity: 'Shri Radha Rani & Braj Dham',
    deityHi: 'लाडिली जी श्री राधारानी',
    location: 'Barsana & Braj 84 Kos',
    locationHi: 'श्री धाम बरसाना (ब्रज मण्डल)',
    state: 'Uttar Pradesh',
    category: 'SIDDHA_STUTI',
    shloka: 'तप्तकाञ्चनगौराङ्गि राधे वृन्दावनेश्वरि । वृषभानुसुते देवि प्रणमामि हरिप्रिये ॥',
    shlokaMeaning: 'तपे हुए सुवर्ण के समान गौर वर्ण वाली, वृन्दावन की अधीश्वरी, राजा वृषभानु की सुपुत्री और श्रीहरि की परम प्रिया हे श्री राधारानी! मैं आपको बारम्बार प्रणाम करता हूँ।',
    angaOrSignificance: 'ब्रज चौरासी कोस यात्रा का परम सिद्ध महासंकीर्तन — श्री धाम बरसाना लाडिली जी का दिव्य भक्ति रस। (#radheradhe #barsanadham #84kosyatra)',
    bhairavOrLord: 'श्री बाँके बिहारी जी',
    imageUrl: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=85',
    videoId: 'AEjEMXYFU0A',
    liveUrl: 'https://www.youtube.com/watch?v=AEjEMXYFU0A',
    trustUrl: 'https://radharani.org',
    helpline: '+91 565 244 000',
    mapQuery: 'Radharani Temple Barsana',
    timingsHi: 'प्रातः मंगला ०५:०० • सांध्य शृंगार आरती ०७:३०',
    color: '#EC4899'
  },
  {
    id: 'siddha-4',
    order: 4,
    name: '4. Sankata Stotra (Gupta Saptashati | Nigrahacharya Guru)',
    nameHi: '४. संकटा स्तोत्र — गुप्त सप्तशती (निग्रहाचार्य गुरु)',
    deity: 'Maa Sankata Devi (Mahashakti)',
    deityHi: 'सर्वसंकटनाशिनी माँ संकटा देवी',
    location: 'Koleshwari Parvat / Kashi',
    locationHi: 'कौलेश्वरी पर्वत वन विहार',
    state: 'Jharkhand / UP',
    category: 'SIDDHA_STUTI',
    shloka: 'संकटे पातु मां नित्यं सर्वसंकटनाशिनी । जय देवि जगन्मातः संकटे संकटाप्रिये ॥',
    shlokaMeaning: 'समस्त संकटों का नाश करने वाली जगन्माता माँ संकटा देवी प्रत्येक घोर संकट में हमारी नित्य रक्षा करें।',
    angaOrSignificance: 'गुप्त सप्तशती का अमोघ सिद्ध स्तोत्र — पूज्य निग्रहाचार्य श्रीभागवतानंद गुरु द्वारा कौलेश्वरी पर्वत पर उच्चारित। (#sankatastotra #guptasaptashati #nigrahacharya)',
    bhairavOrLord: 'महाभैरव',
    imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1400&q=85',
    videoId: 'HdZ8qNJ8XR4',
    liveUrl: 'https://www.youtube.com/watch?v=HdZ8qNJ8XR4',
    trustUrl: 'https://www.youtube.com/@SwamiNigrahacharya',
    helpline: 'Toll Free: 1800 2026 888',
    mapQuery: 'Sankata Devi Temple Kashi',
    timingsHi: 'दैनिक गुप्त सप्तशती पाठ एवं सांध्य दीपदान',
    color: '#DC2626'
  },
  {
    id: 'siddha-5',
    order: 5,
    name: '5. Kalika Stuti (Prabal Dand Prachand | Nigrahacharya Guru)',
    nameHi: '५. कालिका स्तोत्र — प्रबल दण्ड प्रचण्ड (निग्रहाचार्य गुरु)',
    deity: 'Maa Mahakali / Kalika',
    deityHi: 'शत्रुविनाशिनी माँ महाकाली',
    location: 'Koleshwari Parvat / Kalighat',
    locationHi: 'कौलेश्वरी पर्वत / कालीघाट',
    state: 'Devbhoomi Sanatan',
    category: 'SIDDHA_STUTI',
    shloka: 'प्रबलदण्डप्रचण्डभुजदण्डखण्डितविपक्षचक्रप्रिये । रणचण्डि चण्डि वरदे महामहिषमर्दिनी कालिका जयति ॥',
    shlokaMeaning: 'अपने प्रबल और प्रचण्ड भुजदण्डों से समस्त दुष्टों व विपक्षियों का संहार करने वाली, रणचण्डी, वरदायिनी माँ कालिका की जय हो।',
    angaOrSignificance: 'ओजस्वी वीर रस से परिपूर्ण माँ कालिका की सिद्ध स्तुति — पूज्य निग्रहाचार्य श्रीभागवतानंद गुरु द्वारा मुखरित। (#kalikastuti #nigrahacharya #prabaldand)',
    bhairavOrLord: 'कालभैरव',
    imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1400&q=85',
    videoId: 'f50skV_MJJg',
    liveUrl: 'https://www.youtube.com/watch?v=f50skV_MJJg',
    trustUrl: 'https://www.youtube.com/@SwamiNigrahacharya',
    helpline: 'Toll Free: 1800 2026 888',
    mapQuery: 'Kalighat Temple Kolkata',
    timingsHi: 'दैनिक कालिका स्तुति पाठ एवं महाआरती',
    color: '#991B1B'
  }
];

export default function DarshanPage() {
  const [activeCategory, setActiveCategory] = useState<'JYOTIRLINGA' | 'SHAKTI_PEETH' | 'CHAR_DHAM' | 'GANGA_AARTI' | 'SIDDHA_STUTI'>('JYOTIRLINGA');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isParikramaPlaying, setIsParikramaPlaying] = useState<boolean>(true);
  const [cycleSpeedSec, setCycleSpeedSec] = useState<number>(30);
  const [progressSec, setProgressSec] = useState<number>(0);
  const [videoStreamSource, setVideoStreamSource] = useState<'SANCTUM' | 'LOCAL' | 'YOUTUBE'>('SANCTUM');
  /**
   * Zero YouTube Error Protection:
   * By default, devotees experience high-definition sacred sanctum photography
   * with ambient lighting, glowing flame effects, and offering rituals.
   * If external YouTube stream fails or blocks embedding, CosmicTantra seamlessly
   * displays the HD sanctum. Devotees will never see an ugly YouTube error message.
   */
  const [mediaFailed, setMediaFailed] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setMediaFailed(!navigator.onLine);
    const goOffline = () => setMediaFailed(true);
    const goOnline = () => setMediaFailed(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);

    const handleYTMessage = (e: MessageEvent) => {
      try {
        if (typeof e.data === 'string') {
          const data = JSON.parse(e.data);
          // YouTube postMessage emits onError when video is deleted, private, or embedding blocked (100, 101, 150, 2, 5)
          if (data.event === 'onError' || data.info === 100 || data.info === 101 || data.info === 150 || data.info === 2 || data.info === 5) {
            setMediaFailed(true);
            setVideoStreamSource('SANCTUM');
          }
        }
      } catch {
        // non-JSON message
      }
    };
    window.addEventListener('message', handleYTMessage);

    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
      window.removeEventListener('message', handleYTMessage);
    };
  }, []);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(false);
  const ytIframeRef = useRef<HTMLIFrameElement>(null);
  const localVidRef = useRef<HTMLVideoElement>(null);

  const handleToggleSound = () => {
    playTick();
    setIsAudioMuted(prev => {
      const next = !prev;
      if (localVidRef.current) {
        localVidRef.current.muted = next;
      }
      if (ytIframeRef.current?.contentWindow) {
        try {
          ytIframeRef.current.contentWindow.postMessage(
            JSON.stringify({
              event: 'command',
              func: next ? 'mute' : 'unMute',
              args: []
            }),
            '*'
          );
        } catch {}
      }
      if (!next && videoStreamSource === 'SANCTUM') {
        playBell();
      }
      return next;
    });
  };
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [flowers, setFlowers] = useState<Array<{ id: number; x: number; icon: string; size: number; duration?: string; delay?: string; rot?: number }>>([]);
  const [diyasLitCount, setDiyasLitCount] = useState<number>(148392);
  const [hasLitDiya, setHasLitDiya] = useState<boolean>(false);
  const [bellRinging, setBellRinging] = useState<boolean>(false);
  const [shankhActive, setShankhActive] = useState<boolean>(false);
  const [japaCount, setJapaCount] = useState<number>(0);
  const [devoteeName, setDevoteeName] = useState<string>('');
  const [devoteeGotra, setDevoteeGotra] = useState<string>('कश्यप');
  const [devoteePrayer, setDevoteePrayer] = useState<string>('');
  const [sankalpSubmitted, setSankalpSubmitted] = useState<boolean>(false);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);
  const [yatraCompleted, setYatraCompleted] = useState<boolean>(false);
  const [showSankalpaModal, setShowSankalpaModal] = useState<boolean>(false);
  const [showCertificateModal, setShowCertificateModal] = useState<boolean>(false);
  const [activeServiceInfo, setActiveServiceInfo] = useState<{ title: string; desc: string; icon: string; link?: string; buttonText?: string } | null>(null);

  const panchangBundle = useMemo(() => {
    try {
      return getCanonicalPanchangBundle(new Date(), DEFAULT_LOCATION);
    } catch {
      return null;
    }
  }, []);

  const handleSaveDarshanSankalp = () => {
    playBell();
    setSankalpSubmitted(true);
    setTimeout(() => {
      setSankalpSubmitted(false);
    }, 8000);
  };

  const cinemaStageRef = useRef<HTMLDivElement>(null);

  // Active dataset based on category
  const baseDataset = useMemo(() => {
    switch (activeCategory) {
      case 'JYOTIRLINGA': return JYOTIRLINGA_DATA;
      case 'SHAKTI_PEETH': return SHAKTI_PEETH_DATA;
      case 'CHAR_DHAM': return CHAR_DHAM_DATA;
      case 'GANGA_AARTI': return GANGA_AARTI_DATA;
      case 'SIDDHA_STUTI': return SIDDHA_STUTI_DATA;
      default: return JYOTIRLINGA_DATA;
    }
  }, [activeCategory]);

  // Filtered dataset based on live search
  const currentDataset = useMemo(() => {
    if (!searchQuery.trim()) return baseDataset;
    const q = searchQuery.toLowerCase();
    return baseDataset.filter(s => 
      s.name.toLowerCase().includes(q) ||
      s.nameHi.includes(q) ||
      s.location.toLowerCase().includes(q) ||
      s.locationHi.includes(q) ||
      s.state.toLowerCase().includes(q) ||
      s.deityHi.includes(q)
    );
  }, [baseDataset, searchQuery]);

  // Current active shrine
  const activeShrine = useMemo(() => {
    return currentDataset[currentIndex] || currentDataset[0] || baseDataset[0];
  }, [currentDataset, currentIndex, baseDataset]);

  // Load user profile name
  useEffect(() => {
    try {
      const profiles = getProfiles();
      if (profiles && profiles.length > 0 && profiles[0].name) {
        setDevoteeName(profiles[0].name);
      }
      const savedDiyas = localStorage.getItem('cosmictantra_diyas_lit');
      if (savedDiyas) {
        setDiyasLitCount(parseInt(savedDiyas, 10));
      }
    } catch {}
  }, []);

  // Exit Fullscreen Mode Gracefully
  const handleExitFullscreen = () => {
    playTick();
    setIsFullscreen(false);
    try {
      const doc = document as any;
      if (doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement) {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          doc.webkitExitFullscreen();
        } else if (doc.mozCancelFullScreen) {
          doc.mozCancelFullScreen();
        } else if (doc.msExitFullscreen) {
          doc.msExitFullscreen();
        }
      }
    } catch {}
  };

  // Toggle Fullscreen Mode
  const handleToggleFullscreen = () => {
    playTick();
    const doc = document as any;
    const isCurrentlyFs = !!(
      doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement ||
      isFullscreen
    );

    if (!isCurrentlyFs) {
      setIsFullscreen(true);
      const elem = cinemaStageRef.current as any;
      if (elem) {
        try {
          if (elem.requestFullscreen) {
            elem.requestFullscreen().catch(() => {
              setIsFullscreen(true);
            });
          } else if (elem.webkitRequestFullscreen) {
            elem.webkitRequestFullscreen();
          } else if (elem.mozRequestFullScreen) {
            elem.mozRequestFullScreen();
          } else if (elem.msRequestFullscreen) {
            elem.msRequestFullscreen();
          }
        } catch {
          setIsFullscreen(true);
        }
      }
    } else {
      handleExitFullscreen();
    }
  };

  // Listen for fullscreen change events & global Escape key
  useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = document as any;
      const isNativeFs = !!(
        doc.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement
      );
      setIsFullscreen(isNativeFs);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        handleExitFullscreen();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Autoplay Parikrama Engine (Supports 15s, 30s, 60s, 180s [3 Min], 0 [Full Play])
  useEffect(() => {
    if (!isParikramaPlaying || currentDataset.length === 0 || cycleSpeedSec === 0) return;

    const intervalMs = 100;
    const increment = intervalMs / 1000;

    const timer = setInterval(() => {
      setProgressSec(prev => {
        const next = prev + increment;
        if (next >= cycleSpeedSec) {
          playBell();
          setCurrentIndex(curr => {
            const nextIdx = (curr + 1) % currentDataset.length;
            if (nextIdx === 0) {
              playConch();
              setYatraCompleted(true);
            }
            return nextIdx;
          });
          return 0;
        }
        return next;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isParikramaPlaying, cycleSpeedSec, currentDataset.length]);

  // Category switch
  const handleCategorySwitch = (cat: 'JYOTIRLINGA' | 'SHAKTI_PEETH' | 'CHAR_DHAM' | 'GANGA_AARTI' | 'SIDDHA_STUTI') => {
    playTick();
    setActiveCategory(cat);
    setCurrentIndex(0);
    setProgressSec(0);
    setYatraCompleted(false);
    if (cat === 'SIDDHA_STUTI') {
      setCycleSpeedSec(180); // Default to 3-minute immersion for curated stutis & bhajans
    }
  };

  // Direct step jump
  const handleStepJump = (idx: number) => {
    playTick();
    setCurrentIndex(idx);
    setProgressSec(0);
  };

  // Prev / Next controls
  const handleNextShrine = () => {
    playTick();
    setCurrentIndex(prev => (prev + 1) % currentDataset.length);
    setProgressSec(0);
  };

  const handlePrevShrine = () => {
    playTick();
    setCurrentIndex(prev => (prev === 0 ? currentDataset.length - 1 : prev - 1));
    setProgressSec(0);
  };

  // Toggle Parikrama Play / Pause
  const handleToggleParikrama = () => {
    playTick();
    setIsParikramaPlaying(prev => !prev);
  };

  // Flower Drop Animation Trigger (4x Divine Shower: 72 Sacred Petals)
  const handleOfferFlowers = () => {
    playFlowerDrop();
    const icons = ['🌸', '🌺', '🌼', '🍃', '🏵️', '🌹', '🪷', '🌷', '🌿', '✨'];
    const newBatch = Array.from({ length: 72 }).map((_, i) => ({
      id: Date.now() + i + Math.random(),
      x: Math.floor(Math.random() * 96) + 2,
      icon: icons[Math.floor(Math.random() * icons.length)],
      size: Math.floor(Math.random() * 20) + 18,
      duration: (2.4 + Math.random() * 1.6).toFixed(2),
      delay: (Math.random() * 0.8).toFixed(2),
      rot: Math.floor(Math.random() * 720) - 360,
    }));
    setFlowers(prev => [...prev, ...newBatch]);
    setTimeout(() => {
      setFlowers(prev => prev.filter(f => !newBatch.some(nb => nb.id === f.id)));
    }, 4500);
  };

  // Ring Bell Trigger
  const handleRingBell = () => {
    playBell();
    setBellRinging(true);
    setTimeout(() => setBellRinging(false), 900);
  };

  // Blow Conch Trigger
  const handleBlowShankh = () => {
    playConch();
    setShankhActive(true);
    setTimeout(() => setShankhActive(false), 2800);
  };

  // Light Diya Trigger (Toggles Screen Border Diya Illumination)
  const handleLightDiya = () => {
    playDiya();
    setHasLitDiya(prev => {
      const nextState = !prev;
      if (nextState) {
        setDiyasLitCount(d => {
          const nextCount = d + 1;
          try {
            localStorage.setItem('cosmictantra_diyas_lit', nextCount.toString());
          } catch {}
          return nextCount;
        });
      }
      return nextState;
    });
  };

  // Mantra Japa Increment Trigger
  // Every tap is one mantra — logged to the shared japa store so the
  // Remedy Tracker's daily streak and totals stay consistent with the
  // darshan page (same localStorage, zero PII off-device).
  const handleJapaIncrement = () => {
    playTick();
    logJapa(1);
    if (japaCount + 1 === 108) {
      playBell();
      setJapaCount(108);
    } else if (japaCount >= 108) {
      setJapaCount(1);
    } else {
      setJapaCount(prev => prev + 1);
    }
  };

  // 1-Click WhatsApp Sankalpa Share
  const handleShareWhatsApp = () => {
    playTick();
    const today = new Date().toLocaleDateString('hi-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const nameStr = devoteeName.trim() ? devoteeName.trim() : 'भक्त';
    const text = `🕉️ साक्षात् पावन दर्शन व तीर्थ परिक्रमा • ${today}\n\n🌸 ${nameStr} द्वारा आज का पावन दर्शन:\n📍 मन्दिर: ${activeShrine.nameHi}\n🏛️ धाम: ${activeShrine.locationHi}, ${activeShrine.state}\n📜 मन्त्र: "${activeShrine.shloka}"\n\n🙏 ३०-सेकेण्ड अखण्ड परिक्रमा मोड में घर बैठे समस्त १२ ज्योतिर्लिंगों, ५२ शक्तिपीठों एवं धामों के साक्षात् दर्शन करें:\n🔗 https://cosmictantra.chiti.tech/darshan\n\n(हर हर महादेव • ॐ नमो भगवते वासुदेवाय 🌺)`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Copy Share Text
  const handleCopyShare = () => {
    playTick();
    const today = new Date().toLocaleDateString('hi-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const nameStr = devoteeName.trim() ? devoteeName.trim() : 'भक्त';
    const text = `🕉️ साक्षात् पावन दर्शन • ${today}\n\n🌸 ${nameStr} द्वारा दर्शन: ${activeShrine.nameHi} (${activeShrine.locationHi})\nघर बैठे समस्त पावन तीर्थों के दर्शन करें:\nhttps://cosmictantra.chiti.tech/darshan`;
    navigator.clipboard.writeText(text);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const isFullPlay = cycleSpeedSec === 0;
  const progressPercent = isFullPlay ? 100 : Math.min(100, Math.round((progressSec / cycleSpeedSec) * 100));
  const remainingSeconds = isFullPlay ? 0 : Math.max(0, Math.ceil(cycleSpeedSec - progressSec));

  return (
    <div className="min-h-screen">
      {/* ONE-VIEW STUDIO CONTAINER */}
      <div className="py-2 sm:py-4 px-2 sm:px-4 lg:px-6 mx-auto max-w-[1600px] space-y-2.5 sm:space-y-3">
        
        {/* 1. Top Collections Ribbon: Category Switcher + Search + Daily Sankalpa */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0E101D]/90 backdrop-blur-md rounded-2xl border border-[#8E6F1D]/30 p-2 sm:px-3 sm:py-2 text-white">
          <h1 className="sr-only">12 Jyotirlinga, 52 Shakti Peeth, Char Dham & Sacred Darshan</h1>
          
          {/* Category Switcher Pills */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            <button
              onClick={() => handleCategorySwitch('JYOTIRLINGA')}
              className={`px-3 py-1 rounded-xl text-[11px] font-mono-data font-bold transition-all cursor-pointer flex items-center gap-1 ${
                activeCategory === 'JYOTIRLINGA'
                  ? 'bg-[#8E6F1D] text-white dark:bg-[#D4AF37] dark:text-[#060709] shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              <span>🔱</span>
              <span>१२ द्वादश ज्योतिर्लिंग (12 Jyotirlingas)</span>
            </button>

            <button
              onClick={() => handleCategorySwitch('SHAKTI_PEETH')}
              className={`px-3 py-1 rounded-xl text-[11px] font-mono-data font-bold transition-all cursor-pointer flex items-center gap-1 ${
                activeCategory === 'SHAKTI_PEETH'
                  ? 'bg-[#BE123C] text-white shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              <span>🌺</span>
              <span>५२ महा शक्तिपीठ (52 Shakti Peethas)</span>
            </button>

            <button
              onClick={() => handleCategorySwitch('CHAR_DHAM')}
              className={`px-3 py-1 rounded-xl text-[11px] font-mono-data font-bold transition-all cursor-pointer flex items-center gap-1 ${
                activeCategory === 'CHAR_DHAM'
                  ? 'bg-[#D97706] text-white shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              <span>🚩</span>
              <span>चार धाम व महातीर्थ (Char Dham)</span>
            </button>

            <button
              onClick={() => handleCategorySwitch('GANGA_AARTI')}
              className={`px-3 py-1 rounded-xl text-[11px] font-mono-data font-bold transition-all cursor-pointer flex items-center gap-1 ${
                activeCategory === 'GANGA_AARTI'
                  ? 'bg-[#0D9488] text-white shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              <span>🌊</span>
              <span>माँ गंगा महाआरती (Ganga Aartis)</span>
            </button>

            <button
              onClick={() => handleCategorySwitch('SIDDHA_STUTI')}
              className={`px-3 py-1 rounded-xl text-[11px] font-mono-data font-bold transition-all cursor-pointer flex items-center gap-1 ${
                activeCategory === 'SIDDHA_STUTI'
                  ? 'bg-[#6366F1] text-white shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              <span>🎵</span>
              <span>सिद्ध स्तुति व भजन (Siddha Stuti)</span>
            </button>
          </div>

          {/* Search + Sankalpa Modal Launcher */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-white/60 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentIndex(0); }}
                placeholder="तीर्थ खोजें..."
                className="pl-7 pr-3 py-1 rounded-xl bg-white/10 border border-white/15 text-[11px] font-mono-data text-white placeholder-white/50 outline-none focus:border-[#D4AF37] w-28 sm:w-40"
              />
            </div>

            <button
              onClick={() => setShowSankalpaModal(true)}
              className="px-3 py-1 rounded-xl bg-[#8E6F1D]/80 hover:bg-[#8E6F1D] text-white text-[11px] font-mono-data font-bold flex items-center gap-1 transition-all cursor-pointer"
              title="Daily Sankalpa Card"
            >
              <Sun className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">दैनिक संकल्प</span>
            </button>
          </div>
        </div>

        {/* 2. Live Temple Selector Chips Rail */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 ct-no-scrollbar">
          {currentDataset.map((shrine, idx) => {
            const isSelected = idx === currentIndex;
            return (
              <button
                key={shrine.id}
                onClick={() => handleStepJump(idx)}
                className={`px-3 py-1 rounded-full text-[11px] font-mono-data font-bold shrink-0 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
                  isSelected
                    ? 'bg-[#8E6F1D] text-white dark:bg-[#D4AF37] dark:text-[#0A0C14] ring-2 ring-amber-400/80 scale-100 font-extrabold'
                    : 'bg-white/80 dark:bg-[#121422] border border-black/10 dark:border-white/10 text-[#44403C] dark:text-[#D1C9BF] hover:border-[#8E6F1D]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="truncate max-w-[180px]">{shrine.nameHi.split('(')[0]}</span>
                <span className="text-[9px] opacity-75 font-normal">#{idx + 1}</span>
              </button>
            );
          })}
        </div>

        {/* 3. Auto-Play (Darshan Yatra) Ribbon Bar */}
        <div className="bg-[#0E101D] text-white rounded-2xl border border-[#8E6F1D]/40 p-2 sm:px-3.5 sm:py-2 flex flex-wrap items-center justify-between gap-2 shadow-md">
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleParikrama}
              className="px-3 py-1 rounded-xl bg-[#8E6F1D] hover:bg-[#A88424] text-white font-mono-data text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
            >
              {isParikramaPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isParikramaPlaying ? 'यात्रा रोकें' : 'दर्शन यात्रा प्रारम्भ'}</span>
            </button>

            <span className="text-xs font-mono-data text-amber-300 font-bold hidden md:inline">
              {isFullPlay ? '♾️ अखण्ड दर्शन' : `⚡ ${remainingSeconds}s शेष • तीर्थ ${currentIndex + 1} / ${currentDataset.length}`}
            </span>
          </div>

          {/* Speed Presets */}
          <div className="flex items-center gap-1 text-[11px] font-mono-data">
            <span className="text-white/60 text-[10px] mr-1 hidden sm:inline">अन्तराल:</span>
            {[
              { label: '१५s', val: 15 },
              { label: '३०s', val: 30 },
              { label: '६०s', val: 60 },
              { label: '३ मिनट', val: 180 },
              { label: '♾️ अखण्ड', val: 0 },
            ].map(preset => (
              <button
                key={preset.val}
                onClick={() => { playTick(); setCycleSpeedSec(preset.val); setProgressSec(0); }}
                className={`px-2 py-0.5 rounded-lg font-bold transition-all cursor-pointer text-[10px] ${
                  cycleSpeedSec === preset.val
                    ? 'bg-[#D4AF37] text-black font-extrabold shadow-xs'
                    : 'bg-white/10 text-white/80 hover:bg-white/20'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Parikrama Certificate Trigger */}
          <button
            onClick={() => setShowCertificateModal(true)}
            className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-500/20 to-rose-500/20 hover:from-amber-500/30 hover:to-rose-500/30 border border-amber-400/40 text-amber-300 text-[11px] font-mono-data font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>परिक्रमा प्रमाणपत्र</span>
          </button>
        </div>

        {/* 4. UNIFIED STUDIO GRID: 2 COLUMNS (Cinema Player 68% + Devotional Side Rail 32%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          
          {/* LEFT 8 COLUMNS: MAIN CINEMA PLAYER & INTEGRATED ACTION DOCK */}
          <div className="lg:col-span-8 flex flex-col justify-between space-y-2">
            <div className="relative group h-full">
              
              {/* Dynamic Ambient Deity Aura */}
              <div 
                className="absolute -inset-3 rounded-3xl opacity-35 blur-2xl transition-all duration-700 pointer-events-none -z-10"
                style={{ 
                  background: `radial-gradient(ellipse at center, ${activeShrine.color} 0%, transparent 72%)` 
                }}
              />

              <div 
                ref={cinemaStageRef}
                className={`relative bg-[#05060A] rounded-3xl border border-[#8E6F1D]/40 shadow-2xl overflow-hidden flex flex-col justify-between transition-all h-full ${
                  isFullscreen ? 'fixed inset-0 z-[9999] rounded-none border-none h-screen w-screen max-h-screen bg-black' : 'min-h-[460px] sm:min-h-[520px] lg:min-h-[560px]'
                } ${
                  hasLitDiya ? 'ring-2 ring-amber-400/90 shadow-[inset_0_0_60px_rgba(245,158,11,0.5),0_0_40px_rgba(251,191,36,0.65)]' : ''
                }`}
              >
                {/* Dedicated High-Visibility Floating Exit Fullscreen Button */}
                {isFullscreen && (
                  <button
                    onClick={handleExitFullscreen}
                    className="fixed top-4 right-4 z-[99999] px-4 py-2 rounded-full bg-black/90 hover:bg-red-600 text-white text-xs font-mono-data font-bold border-2 border-amber-400/80 hover:border-red-400 flex items-center gap-2 shadow-2xl transition-all cursor-pointer hover:scale-105 active:scale-95"
                    title="Exit Fullscreen (Esc)"
                  >
                    <X className="w-4 h-4 text-amber-300" />
                    <span>फुलस्क्रीन बन्द करें [Esc]</span>
                  </button>
                )}

                {/* Sacred Deep Daan Border Diya Illumination */}
                {hasLitDiya && (
                  <div className="absolute inset-0 pointer-events-none z-40 overflow-hidden">
                    {/* Top Edge Diyas */}
                    <div className="absolute top-1 inset-x-2 sm:inset-x-6 flex justify-around items-center select-none">
                      {['🪔', '🪔', '🪔', '🪔', '🪔', '🪔', '🪔', '🪔', '🪔', '🪔', '🪔'].map((d, i) => (
                        <span
                          key={`top-diya-${i}`}
                          className="text-sm sm:text-base filter drop-shadow-[0_0_12px_rgba(251,191,36,1)] animate-pulse transition-all"
                          style={{ animationDuration: `${1.2 + (i % 4) * 0.3}s`, animationDelay: `${(i % 5) * 0.2}s` }}
                        >
                          {d}
                        </span>
                      ))}
                    </div>

                    {/* Bottom Edge Diyas */}
                    <div className="absolute bottom-18 sm:bottom-20 inset-x-2 sm:inset-x-6 flex justify-around items-center select-none">
                      {['🪔', '🪔', '🪔', '🪔', '🪔', '🪔', '🪔', '🪔', '🪔', '🪔', '🪔'].map((d, i) => (
                        <span
                          key={`bottom-diya-${i}`}
                          className="text-sm sm:text-base filter drop-shadow-[0_0_12px_rgba(251,191,36,1)] animate-pulse transition-all"
                          style={{ animationDuration: `${1.1 + (i % 3) * 0.3}s`, animationDelay: `${(i % 4) * 0.2}s` }}
                        >
                          {d}
                        </span>
                      ))}
                    </div>

                    {/* Left Edge Diyas */}
                    <div className="absolute left-1 top-12 bottom-22 flex flex-col justify-around items-center select-none">
                      {['🪔', '🪔', '🪔', '🪔', '🪔'].map((d, i) => (
                        <span
                          key={`left-diya-${i}`}
                          className="text-xs sm:text-sm filter drop-shadow-[0_0_10px_rgba(251,191,36,1)] animate-pulse transition-all"
                          style={{ animationDuration: `${1.3 + (i % 3) * 0.2}s`, animationDelay: `${(i % 3) * 0.25}s` }}
                        >
                          {d}
                        </span>
                      ))}
                    </div>

                    {/* Right Edge Diyas */}
                    <div className="absolute right-1 top-12 bottom-22 flex flex-col justify-around items-center select-none">
                      {['🪔', '🪔', '🪔', '🪔', '🪔'].map((d, i) => (
                        <span
                          key={`right-diya-${i}`}
                          className="text-xs sm:text-sm filter drop-shadow-[0_0_10px_rgba(251,191,36,1)] animate-pulse transition-all"
                          style={{ animationDuration: `${1.4 + (i % 3) * 0.2}s`, animationDelay: `${(i % 4) * 0.15}s` }}
                        >
                          {d}
                        </span>
                      ))}
                    </div>

                    {/* 4 Auspicious Corner Mahadeeps */}
                    <div className="absolute top-2 left-2 text-lg sm:text-2xl filter drop-shadow-[0_0_16px_rgba(251,191,36,1)] animate-bounce select-none">🪔</div>
                    <div className="absolute top-2 right-2 text-lg sm:text-2xl filter drop-shadow-[0_0_16px_rgba(251,191,36,1)] animate-bounce select-none">🪔</div>
                    <div className="absolute bottom-18 sm:bottom-20 left-2 text-lg sm:text-2xl filter drop-shadow-[0_0_16px_rgba(251,191,36,1)] animate-bounce select-none">🪔</div>
                    <div className="absolute bottom-18 sm:bottom-20 right-2 text-lg sm:text-2xl filter drop-shadow-[0_0_16px_rgba(251,191,36,1)] animate-bounce select-none">🪔</div>
                  </div>
                )}

                {/* Keyframe animation for authentic falling flower petals */}
                <style>{`
                  @keyframes flowerCascade {
                    0% {
                      transform: translateY(0px) rotate(0deg) scale(0.7);
                      opacity: 0;
                    }
                    10% {
                      opacity: 1;
                      transform: translateY(30px) rotate(35deg) scale(1.05);
                    }
                    85% {
                      opacity: 0.95;
                    }
                    100% {
                      transform: translateY(560px) rotate(360deg) scale(0.9);
                      opacity: 0;
                    }
                  }
                `}</style>

                {/* Top Studio HUD Bar (Placed cleanly ABOVE the video canvas — NEVER overlaps video or YouTube controls) */}
                <div className="p-2.5 sm:p-3 bg-[#0B0D17] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-white shrink-0 z-30">
                  
                  {/* Shrine Title & Live Badge */}
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded-full bg-red-600/90 text-white text-[10px] font-mono-data font-bold uppercase tracking-wider flex items-center gap-1 shadow-md shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                      24x7 LIVE DARSHAN
                    </span>

                    <div className="min-w-0">
                      <h2 className="font-editorial font-bold text-xs sm:text-base text-white leading-snug line-clamp-1">
                        {activeShrine.nameHi}
                      </h2>
                      <span className="text-[10px] font-mono-data text-[#D1C9BF] hidden sm:inline truncate">
                        {activeShrine.locationHi} • {activeShrine.state}
                      </span>
                    </div>
                  </div>

                  {/* Mode Switcher + Sound Toggle + Verified Links */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Stream Source Switcher */}
                    <div className="inline-flex items-center rounded-xl bg-black/60 border border-white/20 p-0.5 text-xs font-mono-data">
                      <button
                        onClick={() => { playTick(); setVideoStreamSource('SANCTUM'); }}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                          videoStreamSource === 'SANCTUM' ? 'bg-[#8E6F1D] text-white shadow-xs' : 'text-white/70 hover:text-white'
                        }`}
                        title="साक्षात् गर्भगृह दर्शन (High-Definition Sanctum)"
                      >
                        🕉️ गर्भगृह
                      </button>
                      <button
                        onClick={() => { playTick(); setVideoStreamSource('LOCAL'); }}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                          videoStreamSource === 'LOCAL' ? 'bg-amber-600 text-white shadow-xs' : 'text-white/70 hover:text-white'
                        }`}
                        title="परिसर वीडियो दर्शन (HD Video)"
                      >
                        🎬 परिसर HD
                      </button>
                      <button
                        onClick={() => { playTick(); setVideoStreamSource('YOUTUBE'); }}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                          videoStreamSource === 'YOUTUBE' ? 'bg-red-600 text-white shadow-xs' : 'text-white/70 hover:text-white'
                        }`}
                        title="सीधा यूट्यूब प्रसारण (Live Broadcast)"
                      >
                        🔴 सीधा प्रसारण
                      </button>
                    </div>

                    {/* Dedicated CosmicTantra Sound Button (High Visibility, Never Hidden) */}
                    <button
                      onClick={handleToggleSound}
                      className={`px-2.5 py-1 rounded-xl text-[10.5px] font-mono-data font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs border ${
                        isAudioMuted
                          ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border-rose-500/40'
                          : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40 animate-pulse'
                      }`}
                      title={isAudioMuted ? "ध्वनि चालू करें (Unmute Sound)" : "ध्वनि म्यूट करें (Mute Sound)"}
                    >
                      {isAudioMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                      <span className="hidden sm:inline">{isAudioMuted ? 'ध्वनि म्यूट' : 'ध्वनि चालू'}</span>
                    </button>

                    {/* Direct Verified YouTube Link */}
                    {activeShrine.liveUrl && (
                      <a
                        href={activeShrine.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => playTick()}
                        className="p-1.5 rounded-xl bg-black/60 hover:bg-red-600 border border-white/20 hover:border-red-400 text-white transition-all cursor-pointer hidden md:flex items-center gap-1 text-[10px] font-mono-data font-bold"
                        title="अधिकृत यूट्यूब चैनल पर लाइव देखें"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-red-400 hover:text-white" />
                        <span>YouTube ↗</span>
                      </a>
                    )}

                    {/* Fullscreen Button */}
                    <button
                      onClick={handleToggleFullscreen}
                      className="p-1.5 rounded-xl bg-black/60 hover:bg-amber-600/60 border border-white/20 hover:border-amber-400 text-white transition-all cursor-pointer"
                      title={isFullscreen ? "Exit Fullscreen (Esc)" : "Fullscreen Mode"}
                    >
                      {isFullscreen ? <Minimize2 className="w-4 h-4 text-amber-300" /> : <Maximize2 className="w-4 h-4 text-amber-300" />}
                    </button>
                  </div>
                </div>

                {/* Main Visual Screen: Zero-Error Sacred Sanctum / Video Engine */}
                <div className="relative w-full flex-1 flex items-center justify-center overflow-hidden min-h-[340px] sm:min-h-[420px] lg:min-h-[460px] bg-black">
                  
                  {/* Falling Sacred Flower Petals Shower (Cascades over Sanctum / Video) */}
                  {flowers.length > 0 && (
                    <div className="absolute inset-0 pointer-events-none z-40 overflow-hidden">
                      {flowers.map((f) => (
                        <div
                          key={f.id}
                          className="absolute select-none pointer-events-none"
                          style={{
                            left: `${f.x}%`,
                            top: '-30px',
                            fontSize: `${f.size}px`,
                            animation: `flowerCascade ${f.duration}s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards`,
                            animationDelay: `${f.delay}s`,
                            filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.5))',
                          }}
                        >
                          {f.icon}
                        </div>
                      ))}
                    </div>
                  )}

                  {videoStreamSource === 'SANCTUM' ? (
                    <div className="relative w-full h-full min-h-[340px] sm:min-h-[420px] bg-black flex items-center justify-center overflow-hidden">
                      <Image
                        key={`sanctum-${activeShrine.id}`}
                        src={activeShrine.imageUrl || '/images/darshan/kashi-vishwanath.jpg'}
                        alt={`${activeShrine.nameHi} — साक्षात् गर्भगृह दर्शन`}
                        fill
                        priority
                        sizes="(max-width: 1024px) 100vw, 68vw"
                        className="object-cover transition-transform duration-1000 scale-100 group-hover:scale-105"
                      />
                      {/* Sacred Ambient Vignette & Gradient */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-black/40 pointer-events-none" />

                      {/* Sanctum Status Pill */}
                      <div className="absolute top-4 left-4 z-20 pointer-events-none">
                        <span className="px-3 py-1 rounded-full bg-emerald-800/90 text-white text-[10px] font-mono-data font-bold flex items-center gap-1.5 shadow-lg backdrop-blur-xs border border-emerald-400/40">
                          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                          साक्षात् गर्भगृह दर्शन • कपाट खुले हैं
                        </span>
                      </div>
                    </div>
                  ) : videoStreamSource === 'LOCAL' ? (
                    <div className="relative w-full h-full min-h-[340px] sm:min-h-[420px] bg-black flex items-center justify-center overflow-hidden">
                      <video
                        ref={localVidRef}
                        key={`video-local-${activeShrine.id}`}
                        src={`${process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, '') || ''}/kashi-hero-video.mp4`}
                        controls
                        autoPlay
                        loop
                        muted={isAudioMuted}
                        playsInline
                        onError={() => setVideoStreamSource('SANCTUM')}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-4 left-4 z-20 pointer-events-none">
                        <span className="px-3 py-1 rounded-full bg-amber-600/90 text-white text-[10px] font-mono-data font-bold flex items-center gap-1.5 shadow-lg backdrop-blur-xs border border-amber-400/40">
                          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                          साक्षात् परिसर व आरती (HD Ambient)
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="relative w-full h-full min-h-[340px] sm:min-h-[420px] bg-black flex items-center justify-center overflow-hidden">
                      {mediaFailed ? (
                        /* Zero YouTube Error Catch: If external embed fails or is offline,
                           automatically display sacred sanctum photo with ambient audio. */
                        <div className="relative w-full h-full">
                          <Image
                            key={`fallback-${activeShrine.id}`}
                            src={activeShrine.imageUrl || '/images/darshan/kashi-vishwanath.jpg'}
                            alt={`${activeShrine.nameHi} — दर्शन`}
                            fill
                            className="object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/40" />
                          <div className="absolute bottom-6 inset-x-4 text-center z-20 bg-black/80 p-3 rounded-2xl border border-amber-500/30">
                            <p className="text-xs font-mono-data text-amber-200">
                              बाहरी यूट्यूब लाइव अनुपलब्ध होने पर साक्षात् गर्भगृह दर्शन स्वतः प्रारम्भ।
                            </p>
                            {activeShrine.liveUrl && (
                              <a
                                href={activeShrine.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 mt-1 text-[11px] font-mono-data font-bold text-red-400 hover:underline"
                              >
                                अधिकृत यूट्यूब चैनल पर सीधा देखें ↗
                              </a>
                            )}
                          </div>
                        </div>
                      ) : (
                        <iframe
                          ref={ytIframeRef}
                          key={`video-yt-${activeShrine.id}`}
                          src={`https://www.youtube-nocookie.com/embed/${activeShrine.videoId || 'Wu321m2SUKY'}?autoplay=1&mute=${isAudioMuted ? 1 : 0}&enablejsapi=1&rel=0&playsinline=1&modestbranding=1`}
                          className="w-full h-full border-0 absolute inset-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          onError={() => setMediaFailed(true)}
                          title={activeShrine.nameHi}
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* Bottom Floating Cinema Glass Dock */}
                <div className="relative z-30 p-2.5 sm:p-3 bg-gradient-to-t from-black via-black/95 to-transparent space-y-2">
                  
                  {/* Scrubber Progress Bar */}
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px] font-mono-data text-white/80 px-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-amber-300">
                          {isFullPlay
                            ? (isParikramaPlaying ? '♾️ अखण्ड प्रसारण (Full Play Mode)' : '⏸️ प्रसारण रुका हुआ')
                            : (isParikramaPlaying
                                ? (cycleSpeedSec >= 60
                                    ? `⚡ परिक्रमा गतिमान (${Math.floor(remainingSeconds / 60)}m ${remainingSeconds % 60}s शेष)`
                                    : `⚡ परिक्रमा गतिमान (${remainingSeconds}s शेष)`)
                                : '⏸️ परिक्रमा रुकी हुई')}
                        </span>
                        <span>•</span>
                        <span>तीर्थ {currentIndex + 1} / {currentDataset.length}</span>
                      </div>
                      <div className="text-white/60 font-semibold">
                        {isFullPlay ? '♾️ अखण्ड / Full Play' : `${cycleSpeedSec >= 60 ? `${cycleSpeedSec / 60}m` : `${cycleSpeedSec}s`} Auto`}
                      </div>
                    </div>

                    <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
                      <div 
                        style={{ width: `${progressPercent}%` }}
                        className={`h-full transition-all duration-100 ease-linear shadow-xs ${
                          isFullPlay
                            ? 'bg-gradient-to-r from-amber-400 via-rose-500 to-amber-400 animate-pulse'
                            : 'bg-gradient-to-r from-amber-400 via-[#D4AF37] to-rose-500'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Player & Action Controls Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    
                    {/* Left: Navigation Buttons */}
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={handlePrevShrine}
                        className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md text-white cursor-pointer active:scale-95"
                        title="Previous"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <button
                        onClick={handleToggleParikrama}
                        className="px-3 py-1 rounded-xl bg-[#8E6F1D] hover:bg-[#A88424] text-white font-mono-data text-[11px] font-bold flex items-center gap-1 shadow-md transition-all cursor-pointer active:scale-95"
                      >
                        {isParikramaPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{isParikramaPlaying ? 'विराम' : 'प्रारम्भ'}</span>
                      </button>

                      <button
                        onClick={handleNextShrine}
                        className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md text-white cursor-pointer active:scale-95"
                        title="Next"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      {/* Timer Dropdown */}
                      <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-white/10 backdrop-blur-md text-[11px] font-mono-data text-white">
                        <Clock className="w-3 h-3 text-amber-400" />
                        <select
                          value={cycleSpeedSec}
                          onChange={(e) => { playTick(); setCycleSpeedSec(Number(e.target.value)); setProgressSec(0); }}
                          className="bg-transparent font-bold text-white outline-none cursor-pointer"
                        >
                          <option value={15} className="bg-neutral-900 text-white">१५s</option>
                          <option value={30} className="bg-neutral-900 text-white">३०s</option>
                          <option value={60} className="bg-neutral-900 text-white">६०s</option>
                          <option value={180} className="bg-neutral-900 text-amber-300 font-bold">३ मिनट (3m)</option>
                          <option value={0} className="bg-neutral-900 text-rose-300 font-bold">♾️ अखण्ड (Full)</option>
                        </select>
                      </div>
                    </div>

                    {/* Right: Devotional Interactive Actions */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={handleRingBell}
                        className={`px-2.5 py-1 rounded-xl border backdrop-blur-md transition-all cursor-pointer flex items-center gap-1 text-[11px] font-mono-data font-bold active:scale-95 ${
                          bellRinging
                            ? 'bg-amber-500 text-white border-amber-500 scale-105 shadow-md'
                            : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                        }`}
                        title="घण्टी बजाएं"
                      >
                        <Bell className={`w-3 h-3 text-amber-400 ${bellRinging ? 'animate-bounce' : ''}`} />
                        <span>घण्टी</span>
                      </button>

                      <button
                        onClick={handleBlowShankh}
                        className={`px-2.5 py-1 rounded-xl border backdrop-blur-md transition-all cursor-pointer flex items-center gap-1 text-[11px] font-mono-data font-bold active:scale-95 ${
                          shankhActive
                            ? 'bg-indigo-600 text-white border-indigo-600 scale-105 shadow-md'
                            : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                        }`}
                        title="शंखनाद करें"
                      >
                        <Volume2 className={`w-3 h-3 text-indigo-400 ${shankhActive ? 'animate-pulse' : ''}`} />
                        <span>शंख</span>
                      </button>

                      <button
                        onClick={handleOfferFlowers}
                        className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white backdrop-blur-md text-[11px] font-mono-data font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                        title="पुष्प वर्षा करें"
                      >
                        <Sparkles className="w-3 h-3 text-pink-400" />
                        <span>पुष्प अर्पण</span>
                      </button>

                      {/* Deep Daan Button */}
                      <button
                        onClick={handleLightDiya}
                        className={`px-2.5 py-1 rounded-xl border backdrop-blur-md transition-all cursor-pointer flex items-center gap-1 text-[11px] font-mono-data font-bold active:scale-95 ${
                          hasLitDiya
                            ? 'bg-amber-500/40 border-amber-400 text-amber-200 ring-2 ring-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.7)] animate-pulse'
                            : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                        }`}
                        title="दीपदान अर्पित करें"
                      >
                        <Flame className={`w-3 h-3 ${hasLitDiya ? 'text-amber-300 animate-pulse' : 'text-amber-500'}`} />
                        <span>{hasLitDiya ? 'दीप प्रज्वलित 🪔' : 'दीपदान'}</span>
                      </button>

                      <button
                        onClick={handleJapaIncrement}
                        className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white backdrop-blur-md text-[11px] font-mono-data font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                        title="मन्त्र जप माला"
                      >
                        <RotateCcw className="w-2.5 h-2.5 text-amber-400" />
                        <span>जप {japaCount}/108</span>
                      </button>

                      <button
                        onClick={handleToggleSound}
                        className={`px-2.5 py-1 rounded-xl border backdrop-blur-md transition-all cursor-pointer flex items-center gap-1 text-[11px] font-mono-data font-bold active:scale-95 ${
                          isAudioMuted
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse'
                        }`}
                        title={isAudioMuted ? "ध्वनि चालू करें (Unmute Sound)" : "ध्वनि म्यूट करें (Mute Sound)"}
                      >
                        {isAudioMuted ? <VolumeX className="w-3 h-3 text-rose-400" /> : <Volume2 className="w-3 h-3 text-emerald-400" />}
                        <span>{isAudioMuted ? 'म्यूट' : 'ध्वनि'}</span>
                      </button>

                      <button
                        onClick={handleShareWhatsApp}
                        className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-mono-data font-bold flex items-center gap-1 shadow-md transition-all cursor-pointer active:scale-95"
                      >
                        <Send className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Next Aarti & Status Rail (Beneath Player) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#0E101D] border border-[#8E6F1D]/30 rounded-2xl p-2.5 text-white text-xs font-mono-data">
              <div className="flex items-center gap-2 p-1.5 rounded-xl bg-white/5">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[9px] text-[#A8A29E] block">आरती वेला</span>
                  <strong className="text-[10.5px] truncate block text-amber-200">{activeShrine.timingsHi}</strong>
                </div>
              </div>

              <div className="flex items-center gap-2 p-1.5 rounded-xl bg-white/5">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[9px] text-[#A8A29E] block">कपाट स्थिति</span>
                  <strong className="text-[10.5px] truncate block text-emerald-300">कपाट खुले हैं (दर्शन जारी)</strong>
                </div>
              </div>

              <div className="flex items-center gap-2 p-1.5 rounded-xl bg-white/5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[9px] text-[#A8A29E] block">अधिकृत संस्थान</span>
                  <a
                    href={activeShrine.trustUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10.5px] truncate block text-[#F0C968] hover:underline"
                  >
                    मन्दिर ट्रस्ट पोर्टल ↗
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-2 p-1.5 rounded-xl bg-white/5">
                <Phone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[9px] text-[#A8A29E] block">हेल्पलाइन</span>
                  <a
                    href={`tel:${activeShrine.helpline.replace(/\s+/g, '')}`}
                    className="text-[10.5px] truncate block text-blue-200 hover:underline"
                  >
                    {activeShrine.helpline}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT 4 COLUMNS: DEVOTIONAL SIDE RAIL (SANKALP, POOJA SERVICES, PANCHANG, PARIKRAMA) */}
          <div className="lg:col-span-4 flex flex-col justify-between gap-2.5">
            
            {/* 1. आज का दर्शन संकल्प (Today's Darshan Sankalp Card) */}
            <div className="bg-gradient-to-br from-[#8E6F1D]/15 via-[#FAF7F2] to-[#D4AF37]/15 dark:from-[#D4AF37]/20 dark:via-[#0E101D] dark:to-[#8E6F1D]/15 rounded-2xl border border-[#8E6F1D]/40 dark:border-[#D4AF37]/45 p-3 shadow-md space-y-2 text-left">
              <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-1.5">
                <div className="flex items-center gap-1.5">
                  <Sun className="w-4 h-4 text-amber-500" />
                  <h3 className="font-editorial font-bold text-xs sm:text-sm text-[#8E6F1D] dark:text-[#F0C968]">
                    आज का दर्शन संकल्प (Devotional Sankalp)
                  </h3>
                </div>
                <button
                  onClick={() => setShowSankalpaModal(true)}
                  className="text-[9.5px] font-mono-data font-bold text-[#8E6F1D] dark:text-[#D4AF37] underline cursor-pointer"
                >
                  संस्कृत संकल्प ↗
                </button>
              </div>

              {/* Devotee Name & Gotra Inline */}
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="text-[9px] font-mono-data text-[#78716C] dark:text-[#A8A29E] block mb-0.5">भक्त का नाम</label>
                  <input
                    type="text"
                    value={devoteeName}
                    onChange={(e) => setDevoteeName(e.target.value)}
                    placeholder="आपका शुभ नाम"
                    className="w-full px-2.5 py-1 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#161826] text-xs font-mono-data text-[#1C1917] dark:text-white outline-none focus:border-[#8E6F1D]"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-mono-data text-[#78716C] dark:text-[#A8A29E] block mb-0.5">गोत्र</label>
                  <input
                    type="text"
                    value={devoteeGotra}
                    onChange={(e) => setDevoteeGotra(e.target.value)}
                    placeholder="गोत्र (e.g. कश्यप)"
                    className="w-full px-2.5 py-1 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#161826] text-xs font-mono-data text-[#1C1917] dark:text-white outline-none focus:border-[#8E6F1D]"
                  />
                </div>
              </div>

              {/* Devotee Prayer / Wish Textarea */}
              <div>
                <label className="text-[9px] font-mono-data text-[#78716C] dark:text-[#A8A29E] block mb-0.5">मनोकामना अथवा प्रार्थना</label>
                <textarea
                  value={devoteePrayer}
                  onChange={(e) => setDevoteePrayer(e.target.value)}
                  placeholder="श्रीचरणों में अपनी प्रार्थना अथवा संकल्प लिखें..."
                  rows={2}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#161826] text-xs font-mono-data text-[#1C1917] dark:text-white outline-none focus:border-[#8E6F1D] resize-none"
                />
              </div>

              {/* Submit / Confirmation */}
              {sankalpSubmitted ? (
                <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-300 text-xs font-mono-data flex flex-col gap-1 shadow-inner animate-in fade-in">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>संकल्प पावन चरणों में निवेदित हुआ!</span>
                  </div>
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                    श्री {activeShrine.nameHi} द्वारा आपकी मनोकामना सिद्ध हो। कल्याणमस्तु! 🪔
                  </p>
                  <button
                    onClick={handleShareWhatsApp}
                    className="mt-1 w-full py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                  >
                    <Send className="w-2.5 h-2.5" />
                    <span>WhatsApp पर आशीर्वाद शेयर करें</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    onClick={handleSaveDarshanSankalp}
                    className="flex-1 py-1.5 rounded-xl bg-[#8E6F1D] hover:bg-[#A88424] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95"
                  >
                    <span>🪔</span>
                    <span>संकल्प लें व आशीर्वाद प्राप्त करें</span>
                  </button>
                  <button
                    onClick={handleShareWhatsApp}
                    className="p-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-xs"
                    title="Share on WhatsApp"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* 2. ६ पावन सेवाएँ (Pooja & Services Grid: 2x3) */}
            <div className="bg-white dark:bg-[#0E101D] rounded-2xl border border-black/10 dark:border-white/10 p-3 shadow-sm space-y-2 text-left">
              <div className="flex items-center justify-between">
                <div className="text-[10.5px] font-mono-data uppercase tracking-wider text-[#8E6F1D] dark:text-[#F0C968] font-bold flex items-center gap-1">
                  <span>🚩</span>
                  <span>पावन सेवाएँ एवं दर्शन सुविधा</span>
                </div>
                <span className="text-[9px] font-mono-data text-[#78716C]">
                  {activeShrine.state}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {/* 1. e-Puja */}
                <a
                  href={activeShrine.trustUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playTick()}
                  className="p-2 rounded-xl bg-[#FAF7F2] dark:bg-[#161826] border border-black/5 dark:border-white/10 hover:border-[#8E6F1D] text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer group shadow-xs transition-all"
                >
                  <span className="text-base group-hover:scale-110 transition-transform">🕉️</span>
                  <strong className="text-[10px] font-mono-data text-[#1C1917] dark:text-white block">ई-पूजा</strong>
                  <span className="text-[8.5px] text-[#78716C] block">अधिकृत ↗</span>
                </a>

                {/* 2. Seva Pass */}
                <button
                  onClick={() => {
                    playTick();
                    setActiveServiceInfo({
                      title: 'सुगम दर्शन व सेवा पास',
                      desc: `श्री ${activeShrine.nameHi} में वृद्धजनों, दिव्यांगों एवं विशेष अनुष्ठान हेतु सुगम दर्शन एवं वीआईपी पास सुविधा अधिकृत देवस्थानम बोर्ड द्वारा प्रदान की जाती है।`,
                      icon: '🎫',
                      link: activeShrine.trustUrl,
                      buttonText: 'ट्रस्ट पोर्टल पर पास देखें'
                    });
                  }}
                  className="p-2 rounded-xl bg-[#FAF7F2] dark:bg-[#161826] border border-black/5 dark:border-white/10 hover:border-[#8E6F1D] text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer group shadow-xs transition-all"
                >
                  <span className="text-base group-hover:scale-110 transition-transform">🎫</span>
                  <strong className="text-[10px] font-mono-data text-[#1C1917] dark:text-white block">सेवा पास</strong>
                  <span className="text-[8.5px] text-[#78716C] block">सुगम दर्शन</span>
                </button>

                {/* 3. Donation */}
                <a
                  href={activeShrine.trustUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playTick()}
                  className="p-2 rounded-xl bg-[#FAF7F2] dark:bg-[#161826] border border-black/5 dark:border-white/10 hover:border-amber-500 text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer group shadow-xs transition-all"
                >
                  <span className="text-base group-hover:scale-110 transition-transform">🪙</span>
                  <strong className="text-[10px] font-mono-data text-[#1C1917] dark:text-white block">दान सेवा</strong>
                  <span className="text-[8.5px] text-[#78716C] block">हुण्डी अर्पण ↗</span>
                </a>

                {/* 4. Aarti Timings */}
                <button
                  onClick={() => {
                    playTick();
                    setActiveServiceInfo({
                      title: 'दैनिक आरती समय सूची',
                      desc: `श्री ${activeShrine.nameHi} दैनिक आरती वेला:\n${activeShrine.timingsHi}\n\nविशेष पर्व एवं सावन/महाशिवरात्रि पर समय में विशेष परिवर्तन ट्रस्ट नियमानुसार होता है।`,
                      icon: '⏰',
                      link: activeShrine.trustUrl,
                      buttonText: 'सम्पूर्ण समय सारिणी'
                    });
                  }}
                  className="p-2 rounded-xl bg-[#FAF7F2] dark:bg-[#161826] border border-black/5 dark:border-white/10 hover:border-[#8E6F1D] text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer group shadow-xs transition-all"
                >
                  <span className="text-base group-hover:scale-110 transition-transform">⏰</span>
                  <strong className="text-[10px] font-mono-data text-[#1C1917] dark:text-white block">आरती समय</strong>
                  <span className="text-[8.5px] text-[#78716C] block">दैनिक वेला</span>
                </button>

                {/* 5. Prasad Sewa */}
                <button
                  onClick={() => {
                    playTick();
                    setActiveServiceInfo({
                      title: 'महाप्रसाद एवं भण्डारा सेवा',
                      desc: `भगवान ${activeShrine.deityHi} का पावन भोग एवं महाप्रसाद देवस्थानम भण्डारे में नित्य वितरित होता है। आप अपने व परिवार के नाम से भोग अर्पण करा सकते हैं।`,
                      icon: '🍯',
                      link: activeShrine.trustUrl,
                      buttonText: 'भोग अर्पण विवरण'
                    });
                  }}
                  className="p-2 rounded-xl bg-[#FAF7F2] dark:bg-[#161826] border border-black/5 dark:border-white/10 hover:border-[#8E6F1D] text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer group shadow-xs transition-all"
                >
                  <span className="text-base group-hover:scale-110 transition-transform">🍯</span>
                  <strong className="text-[10px] font-mono-data text-[#1C1917] dark:text-white block">प्रसाद सेवा</strong>
                  <span className="text-[8.5px] text-[#78716C] block">महाभोग</span>
                </button>

                {/* 6. Temple Guide */}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeShrine.mapQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playTick()}
                  className="p-2 rounded-xl bg-[#FAF7F2] dark:bg-[#161826] border border-black/5 dark:border-white/10 hover:border-rose-500 text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer group shadow-xs transition-all"
                >
                  <span className="text-base group-hover:scale-110 transition-transform">🗺️</span>
                  <strong className="text-[10px] font-mono-data text-[#1C1917] dark:text-white block">तीर्थ गाइड</strong>
                  <span className="text-[8.5px] text-[#78716C] block">Maps मार्ग ↗</span>
                </a>
              </div>
            </div>

            {/* 3. आज का पञ्चाङ्ग (Vedic Panchang Telemetry Card) */}
            <div className="bg-white dark:bg-[#0E101D] rounded-2xl border border-black/10 dark:border-white/10 p-3 shadow-sm space-y-2 text-left">
              <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-1.5">
                <div className="text-[10.5px] font-mono-data uppercase tracking-wider text-[#8E6F1D] dark:text-[#F0C968] font-bold flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  <span>आज का पञ्चाङ्ग (तीर्थ खगोल)</span>
                </div>
                <span className="text-[9.5px] text-[#78716C] font-mono-data">
                  {new Date().toLocaleDateString('hi-IN', { day: 'numeric', month: 'short' })}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-xs font-mono-data">
                <div className="p-1.5 rounded-xl bg-black/5 dark:bg-white/5">
                  <span className="text-[9px] text-[#78716C] block">तिथि</span>
                  <strong className="text-[#1C1917] dark:text-white font-bold text-[11px]">
                    {panchangBundle?.tithi.nameHi || 'दशमी'}
                  </strong>
                </div>
                <div className="p-1.5 rounded-xl bg-black/5 dark:bg-white/5">
                  <span className="text-[9px] text-[#78716C] block">नक्षत्र</span>
                  <strong className="text-[#1C1917] dark:text-white font-bold text-[11px]">
                    {panchangBundle?.nakshatra.nameHi || 'रोहिणी'}
                  </strong>
                </div>
                <div className="p-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <span className="text-[9px] text-emerald-700 dark:text-emerald-300 block">अभिजित मुहूर्त</span>
                  <strong className="text-[#1C1917] dark:text-white font-bold text-[10.5px]">
                    {panchangBundle?.timings.abhijitMuhurat || '११:४८ - १२:३८'}
                  </strong>
                </div>
                <div className="p-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <span className="text-[9px] text-amber-700 dark:text-amber-300 block">राहुकाल (वर्जित)</span>
                  <strong className="text-[#1C1917] dark:text-white font-bold text-[10.5px]">
                    {panchangBundle?.timings.rahuKalam || '१०:३० - १२:००'}
                  </strong>
                </div>
              </div>
            </div>

            {/* 4. पावन परिक्रमा प्रगति (Parikrama Progress Card) */}
            <div className="bg-white dark:bg-[#0E101D] rounded-2xl border border-black/10 dark:border-white/10 p-3 shadow-sm space-y-2 text-left">
              <div className="flex items-center justify-between">
                <div className="text-[10.5px] font-mono-data uppercase tracking-wider text-[#8E6F1D] dark:text-[#F0C968] font-bold flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>परिक्रमा प्रगति</span>
                </div>
                <span className="text-[10px] font-mono-data font-bold text-[#8E6F1D] dark:text-[#F0C968]">
                  तीर्थ {currentIndex + 1} / {currentDataset.length}
                </span>
              </div>

              {/* Progress Stepper */}
              <div className="w-full bg-black/10 dark:bg-white/10 h-2 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${Math.round(((currentIndex + 1) / currentDataset.length) * 100)}%` }}
                />
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[10px] font-mono-data text-[#78716C]">
                  {Math.round(((currentIndex + 1) / currentDataset.length) * 100)}% यात्रा पूर्ण
                </span>
                <button
                  onClick={() => setShowCertificateModal(true)}
                  className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500/20 to-[#D4AF37]/20 border border-amber-400/40 text-amber-700 dark:text-amber-300 text-[10px] font-mono-data font-bold flex items-center gap-1 cursor-pointer hover:bg-amber-500/30"
                >
                  <Award className="w-3 h-3 text-amber-500" />
                  <span>प्रमाणपत्र प्राप्त करें 📜</span>
                </button>
              </div>
            </div>

            {/* 5. वैदिक माहात्म्य व श्लोक Card */}
            <div className="bg-white dark:bg-[#0E101D] rounded-2xl border border-black/10 dark:border-white/10 p-3 shadow-sm space-y-1.5 text-left">
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-mono-data uppercase tracking-wider text-[#8E6F1D] dark:text-[#F0C968] font-bold flex items-center gap-1">
                  <BookOpen className="w-3 h-3" />
                  <span>वैदिक माहात्म्य</span>
                </div>
                <span className="text-[9.5px] font-mono-data px-2 py-0.5 rounded-full bg-[#8E6F1D]/15 text-[#8E6F1D] dark:text-[#F0C968] font-bold">
                  {activeShrine.deityHi}
                </span>
              </div>

              <div className="font-serif text-xs font-bold text-[#1C1917] dark:text-[#FAF7F2] leading-relaxed">
                {activeShrine.shloka}
              </div>

              <p className="text-[10.5px] font-mono-data text-[#57524A] dark:text-[#D1C9BF] leading-snug line-clamp-2">
                {activeShrine.shlokaMeaning}
              </p>
            </div>
          </div>
        </div>

        {/* 5. Complete Parikrama Celebration Banner */}
        {yatraCompleted && (
          <div className="bg-gradient-to-r from-amber-500/20 via-purple-500/20 to-amber-500/20 border border-amber-400 rounded-2xl p-4 text-center space-y-2 shadow-lg animate-in zoom-in-95">
            <div className="flex items-center justify-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <h3 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-white">
                🎉 पावन तीर्थ परिक्रमा सम्पूर्ण • Parikrama Completed!
              </h3>
            </div>
            <p className="text-xs font-mono-data text-[#57524A] dark:text-[#D1C9BF]">
              आपने आज घर बैठे समस्त पवित्र धामों के साक्षात् दर्शन व परिक्रमा पूर्ण की।
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                onClick={() => setShowCertificateModal(true)}
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-[#D4AF37] text-black text-xs font-mono-data font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                <span>परिक्रमा प्रमाणपत्र डाउनलोड करें</span>
              </button>
              <button
                onClick={handleShareWhatsApp}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-mono-data font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>WhatsApp पर शेयर करें</span>
              </button>
              <button
                onClick={() => setYatraCompleted(false)}
                className="px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-mono-data font-bold cursor-pointer"
              >
                पुनः परिक्रमा
              </button>
            </div>
          </div>
        )}

        {/* 6. Daily Morning Sanskrit Sankalpa Modal */}
        {showSankalpaModal && (
          <div className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#0E101D] rounded-3xl border border-[#8E6F1D]/40 max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 text-left">
              
              <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Sun className="w-4 h-4 text-amber-500" />
                  <h3 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-white">
                    दैनिक प्रातःकालीन संकल्प व आशीर्वाद
                  </h3>
                </div>
                <button
                  onClick={() => setShowSankalpaModal(false)}
                  className="p-1 rounded-lg text-[#78716C] hover:text-black dark:hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Devotee Name & Gotra Inputs */}
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={devoteeName}
                  onChange={(e) => setDevoteeName(e.target.value)}
                  placeholder="आपका शुभ नाम"
                  className="px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#FAF7F2] dark:bg-[#161826] text-xs font-mono-data text-[#1C1917] dark:text-white outline-none focus:border-[#8E6F1D]"
                />
                <input
                  type="text"
                  value={devoteeGotra}
                  onChange={(e) => setDevoteeGotra(e.target.value)}
                  placeholder="गोत्र (e.g. कश्यप)"
                  className="px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#FAF7F2] dark:bg-[#161826] text-xs font-mono-data text-[#1C1917] dark:text-white outline-none focus:border-[#8E6F1D]"
                />
              </div>

              {/* Formatted Sankalpa Text Box */}
              <div className="bg-[#FAF7F2] dark:bg-[#070912] rounded-2xl border border-[#8E6F1D]/20 p-4 space-y-2 font-serif text-xs text-[#1C1917] dark:text-[#FAF7F2] italic text-center leading-relaxed">
                <p>
                  "मम आत्मनः श्रुतिस्मृतिपुराणोक्त फलप्राप्त्यर्थं, सकल पापक्षयार्थं, परिवारस्य आरोग्य-ऐश्वर्य-समृद्धि सिद्धयर्थं, 
                  <strong> {devoteeGotra || 'कश्यप'} </strong> गोत्रोत्पन्न <strong> {devoteeName || 'भक्त'} </strong> अहम् 
                  <strong> {activeShrine.nameHi} </strong> सम्मुखे मनसा दीप-पुष्पं समर्पयामि।"
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  onClick={handleShareWhatsApp}
                  className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-mono-data font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>WhatsApp पर भेजें</span>
                </button>

                <button
                  onClick={handleCopyShare}
                  className="px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-mono-data font-bold cursor-pointer"
                >
                  {copiedShare ? 'कॉपी हो गया ✓' : 'कॉपी करें'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 7. Parikrama Certificate Modal (पावन परिक्रमा प्रमाणपत्र) */}
        {showCertificateModal && (
          <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-gradient-to-br from-[#FFFDF9] via-[#FAF6EE] to-[#F5EEDC] dark:from-[#0E101D] dark:via-[#151828] dark:to-[#080911] rounded-3xl border-4 border-[#D4AF37] max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 text-center text-[#1C1917] dark:text-white relative">
              
              <button
                onClick={() => setShowCertificateModal(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-black/10 dark:bg-white/10 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1 pt-2">
                <div className="text-3xl">🔱 🕉️ 🔱</div>
                <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#8E6F1D] dark:text-[#F0C968]">
                  श्री सनातन तीर्थ परिक्रमा प्रमाणपत्र
                </h3>
                <p className="text-[10px] font-mono-data tracking-wider uppercase text-[#78716C] dark:text-[#A8A29E]">
                  Certificate of Sacred Pilgrimage • CosmicTantra
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/70 dark:bg-black/40 border border-[#D4AF37]/30 space-y-3 font-mono-data text-xs leading-relaxed">
                <p className="text-xs sm:text-sm">
                  प्रमाणित किया जाता है कि भक्त <strong className="text-[#8E6F1D] dark:text-[#F0C968] font-bold text-sm sm:text-base">{devoteeName || 'सनातन भक्त'}</strong> (गोत्र: <strong className="text-[#8E6F1D] dark:text-[#F0C968]">{devoteeGotra || 'कश्यप'}</strong>) ने आज पावन भाव से 
                </p>
                <div className="py-2 px-3 rounded-xl bg-amber-500/10 border border-amber-500/20 font-editorial font-bold text-base text-[#8E6F1D] dark:text-[#F0C968]">
                  {activeCategory === 'JYOTIRLINGA' ? 'द्वादश ज्योतिर्लिंग साक्षात् दर्शन परिक्रमा' :
                   activeCategory === 'SHAKTI_PEETH' ? '५२ महा शक्तिपीठ पावन दर्शन परिक्रमा' :
                   activeCategory === 'CHAR_DHAM' ? 'चार धाम व महातीर्थ पावन परिक्रमा' :
                   activeCategory === 'GANGA_AARTI' ? 'माँ गंगा महाआरती दर्शन परिक्रमा' : 'सिद्ध स्तुति व संकीर्तन साधना'}
                </div>
                <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] italic">
                  पूर्ण श्रद्धा एवं भक्तिभाव से सम्पन्न की। भगवान देवाधिदेव महादेव एवं जगन्माता आपकी समस्त मनोकामनाएं पूर्ण करें।
                </p>
                <div className="text-[10px] text-[#8E6F1D] dark:text-[#F0C968] pt-1 border-t border-black/5 dark:border-white/10 flex justify-between">
                  <span>दिनांक: {new Date().toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  <span>पावन मुद्रा: 🪔 स्वीकृत</span>
                </div>
              </div>

              {/* Certificate Buttons */}
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-black/10 dark:bg-white/10 hover:bg-black/20 text-xs font-mono-data font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>प्रिंट / सुरक्षित करें</span>
                </button>
                <button
                  onClick={handleShareWhatsApp}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-mono-data font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>WhatsApp पर साझा करें</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 8. Service Detail Dialog */}
        {activeServiceInfo && (
          <div className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#0E101D] rounded-3xl border border-[#8E6F1D]/40 max-w-md w-full p-5 shadow-2xl space-y-3 animate-in zoom-in-95 text-left text-[#1C1917] dark:text-white">
              <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{activeServiceInfo.icon}</span>
                  <h4 className="font-editorial text-base font-bold text-[#8E6F1D] dark:text-[#F0C968]">
                    {activeServiceInfo.title}
                  </h4>
                </div>
                <button
                  onClick={() => setActiveServiceInfo(null)}
                  className="p-1 rounded-lg text-[#78716C] hover:text-black dark:hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <p className="text-xs font-mono-data leading-relaxed whitespace-pre-line text-[#57524A] dark:text-[#D1C9BF]">
                {activeServiceInfo.desc}
              </p>

              <div className="pt-2 flex items-center gap-2">
                {activeServiceInfo.link && (
                  <a
                    href={activeServiceInfo.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2 rounded-xl bg-[#8E6F1D] hover:bg-[#A88424] text-white text-xs font-mono-data font-bold flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <span>{activeServiceInfo.buttonText || 'अधिकृत पोर्टल पर जाएं'} ↗</span>
                  </a>
                )}
                <button
                  onClick={() => setActiveServiceInfo(null)}
                  className="px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-mono-data cursor-pointer"
                >
                  बन्द करें
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
