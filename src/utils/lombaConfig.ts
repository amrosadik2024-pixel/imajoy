import type { LombaColorId, LombaTrackId } from '../types/game.ts';

export interface LombaColorDef {
  id: LombaColorId;
  nameId: string;
  nameAr: string;
  hex: string;
  secondaryHex: string;
  glowHex: string;
}

export const LOMBA_COLORS: Record<LombaColorId, LombaColorDef> = {
  red: {
    id: 'red',
    nameId: 'Merah',
    nameAr: 'أحمر',
    hex: '#EF4444',
    secondaryHex: '#991B1B',
    glowHex: '#FCA5A5',
  },
  blue: {
    id: 'blue',
    nameId: 'Biru',
    nameAr: 'أزرق',
    hex: '#0284C7',
    secondaryHex: '#075985',
    glowHex: '#7DD3FC',
  },
  green: {
    id: 'green',
    nameId: 'Hijau',
    nameAr: 'أخضر',
    hex: '#10B981',
    secondaryHex: '#047857',
    glowHex: '#6EE7B7',
  },
  pink: {
    id: 'pink',
    nameId: 'Merah Muda',
    nameAr: 'وردي',
    hex: '#EC4899',
    secondaryHex: '#9D174D',
    glowHex: '#F9A8D4',
  },
};

export type LombaSceneryType =
  | 'desert'
  | 'ocean'
  | 'neon'
  | 'mountain'
  | 'sunset'
  | 'palace'
  | 'rainforest'
  | 'canyon'
  | 'ice'
  | 'midnight';

export interface LombaTrackDef {
  id: LombaTrackId;
  nameId: string;
  nameAr: string;
  difficulty: 'easy' | 'medium' | 'hard';
  lengthMeters: number;
  sceneryType: LombaSceneryType;
  skyColor: number;
  groundColor: number;
  soilColor: number;
  waterColor: number | null;
  waterLevel: number;
  fogColor: number;
  roadColor: number;
  kerbColor: number;
  kerbAltColor: number;
  sunColor: number;
  ambientIntensity: number;
  points: Array<[number, number, number]>;
  speedPadProgresses: Array<{ progress: number; lateral: number }>;
  bonusCrateProgresses: Array<{
    progress: number;
    lateral: number;
    kind: 'rocket' | 'trap' | 'boost';
  }>;
}

export const LOMBA_TRACKS: LombaTrackDef[] = [
  {
    id: 1,
    nameId: 'Gurun Oasis',
    nameAr: 'صحراء الواحة',
    difficulty: 'easy',
    lengthMeters: 2500,
    sceneryType: 'desert',
    skyColor: 0xffdfad,
    groundColor: 0xd9a15b,
    soilColor: 0xb97a38,
    waterColor: 0x0ea5e9,
    waterLevel: -0.6,
    fogColor: 0xf4cd96,
    roadColor: 0x2c2a27,
    kerbColor: 0xf59e0b,
    kerbAltColor: 0xffffff,
    sunColor: 0xfff3d1,
    ambientIntensity: 0.85,
    // Sweeping dunes, uphill climb, wide U-turn around oasis, downhill sprint
    points: [
      [0, 0, 0],
      [18, 1, 160],
      [95, 7, 340],
      [210, 15, 510],
      [285, 11, 690],
      [240, 3, 860], // U-turn apex
      [110, 2, 900],
      [-20, 6, 820],
      [-140, 14, 960],
      [-210, 18, 1150],
      [-150, 9, 1340],
      [-20, 3, 1490],
      [95, 6, 1660],
      [150, 11, 1850],
      [75, 4, 2040],
      [10, 0, 2220],
    ],
    speedPadProgresses: [
      { progress: 0.1, lateral: 0.0 },
      { progress: 0.28, lateral: 0.35 },
      { progress: 0.48, lateral: -0.35 },
      { progress: 0.68, lateral: 0.0 },
      { progress: 0.88, lateral: 0.25 },
    ],
    bonusCrateProgresses: [
      { progress: 0.18, lateral: -0.35, kind: 'rocket' },
      { progress: 0.36, lateral: 0.4, kind: 'trap' },
      { progress: 0.56, lateral: 0.0, kind: 'boost' },
      { progress: 0.76, lateral: -0.35, kind: 'rocket' },
      { progress: 0.91, lateral: 0.3, kind: 'trap' },
    ],
  },
  {
    id: 2,
    nameId: 'Pantai Samudra',
    nameAr: 'ساحل المحيط',
    difficulty: 'easy',
    lengthMeters: 2650,
    sceneryType: 'ocean',
    skyColor: 0x8ad8ff,
    groundColor: 0xe6c88a,
    soilColor: 0x8d6e4e,
    waterColor: 0x0284c7,
    waterLevel: -0.45,
    fogColor: 0xb7e8ff,
    roadColor: 0x242830,
    kerbColor: 0x0284c7,
    kerbAltColor: 0xffffff,
    sunColor: 0xffffff,
    ambientIntensity: 0.9,
    // Coastal road + elevated sea viaduct + hairpin bay U-turn
    points: [
      [0, 0.4, 0],
      [-40, 2, 170],
      [-130, 8, 360],
      [-180, 14, 560],
      [-110, 10, 740],
      [25, 5, 860],
      [175, 8, 980],
      [260, 4, 1140], // Seaside U-turn
      [215, 2, 1300],
      [90, 6, 1360],
      [-45, 13, 1480],
      [-160, 17, 1660],
      [-120, 9, 1860],
      [-10, 3, 2030],
      [60, 1, 2200],
      [15, 0.4, 2360],
    ],
    speedPadProgresses: [
      { progress: 0.12, lateral: 0.2 },
      { progress: 0.34, lateral: -0.3 },
      { progress: 0.55, lateral: 0.0 },
      { progress: 0.75, lateral: 0.3 },
      { progress: 0.9, lateral: -0.2 },
    ],
    bonusCrateProgresses: [
      { progress: 0.21, lateral: 0.0, kind: 'boost' },
      { progress: 0.43, lateral: -0.4, kind: 'rocket' },
      { progress: 0.64, lateral: 0.35, kind: 'trap' },
      { progress: 0.83, lateral: 0.0, kind: 'rocket' },
    ],
  },
  {
    id: 3,
    nameId: 'Kota Neon',
    nameAr: 'مدينة النيون',
    difficulty: 'medium',
    lengthMeters: 2800,
    sceneryType: 'neon',
    skyColor: 0x090d1e,
    groundColor: 0x0b1020,
    soilColor: 0x161c33,
    waterColor: 0x082f49,
    waterLevel: -0.7,
    fogColor: 0x121836,
    roadColor: 0x131620,
    kerbColor: 0x06b6d4,
    kerbAltColor: 0xec4899,
    sunColor: 0x38bdf8,
    ambientIntensity: 0.75,
    // Downtown skyscrapers, highway ramp climb, double U-turn chicane
    points: [
      [0, 0, 0],
      [35, 2, 180],
      [130, 10, 360],
      [210, 18, 550],
      [140, 20, 720], // Skybridge U-turn
      [10, 14, 760],
      [-115, 6, 860],
      [-190, 2, 1030],
      [-120, 4, 1210],
      [30, 10, 1360],
      [165, 16, 1520],
      [215, 9, 1700],
      [100, 3, 1860],
      [-55, 5, 2010],
      [-85, 2, 2200],
      [0, 0, 2380],
    ],
    speedPadProgresses: [
      { progress: 0.11, lateral: -0.25 },
      { progress: 0.31, lateral: 0.4 },
      { progress: 0.52, lateral: 0.0 },
      { progress: 0.73, lateral: -0.35 },
      { progress: 0.91, lateral: 0.2 },
    ],
    bonusCrateProgresses: [
      { progress: 0.2, lateral: 0.3, kind: 'rocket' },
      { progress: 0.41, lateral: -0.4, kind: 'trap' },
      { progress: 0.61, lateral: 0.0, kind: 'boost' },
      { progress: 0.81, lateral: 0.35, kind: 'rocket' },
      { progress: 0.94, lateral: -0.25, kind: 'boost' },
    ],
  },
  {
    id: 4,
    nameId: 'Gunung Salju',
    nameAr: 'قمة الجليد',
    difficulty: 'hard',
    lengthMeters: 3100,
    sceneryType: 'mountain',
    skyColor: 0xcbe4fa,
    groundColor: 0xe2edf7,
    soilColor: 0x5f6b78,
    waterColor: 0x1d6fa5,
    waterLevel: -0.8,
    fogColor: 0xd9ebfa,
    roadColor: 0x2c3138,
    kerbColor: 0xef4444,
    kerbAltColor: 0xffffff,
    sunColor: 0xf4f9ff,
    ambientIntensity: 0.85,
    // Steep alpine switchbacks, twin hairpins, mountain pass crest (38m!) and fast descent
    points: [
      [0, 0, 0],
      [-45, 5, 180],
      [-155, 14, 370],
      [-235, 24, 570],
      [-150, 32, 740], // Hairpin 1
      [-15, 36, 780],
      [135, 38, 910],
      [245, 31, 1110],
      [185, 22, 1300], // Hairpin 2
      [45, 16, 1350],
      [-95, 12, 1490],
      [-190, 20, 1690],
      [-115, 26, 1900],
      [25, 18, 2080],
      [110, 8, 2280],
      [30, 2, 2470],
      [0, 0, 2620],
    ],
    speedPadProgresses: [
      { progress: 0.12, lateral: 0.0 },
      { progress: 0.34, lateral: 0.35 },
      { progress: 0.56, lateral: -0.35 },
      { progress: 0.77, lateral: 0.25 },
      { progress: 0.92, lateral: 0.0 },
    ],
    bonusCrateProgresses: [
      { progress: 0.22, lateral: -0.35, kind: 'rocket' },
      { progress: 0.45, lateral: 0.4, kind: 'trap' },
      { progress: 0.67, lateral: -0.25, kind: 'boost' },
      { progress: 0.86, lateral: 0.35, kind: 'rocket' },
    ],
  },
  {
    id: 5,
    nameId: 'Lembah Senja',
    nameAr: 'وادي الغروب',
    difficulty: 'medium',
    lengthMeters: 2750,
    sceneryType: 'sunset',
    skyColor: 0xf97316,
    groundColor: 0x7c4a26,
    soilColor: 0x5c3419,
    waterColor: 0xc2410c,
    waterLevel: -0.5,
    fogColor: 0xfb923c,
    roadColor: 0x2b221e,
    kerbColor: 0xf59e0b,
    kerbAltColor: 0xf43f5e,
    sunColor: 0xfef08a,
    ambientIntensity: 0.82,
    // Rolling golden hills, valley river crossing, windmill S-curves & horseshoe U-turn
    points: [
      [0, 0, 0],
      [60, 4, 170],
      [155, 12, 360],
      [210, 19, 560],
      [120, 14, 760],
      [-30, 5, 920],
      [-160, 3, 1080],
      [-225, 10, 1270], // Horseshoe U-turn
      [-160, 15, 1440],
      [-20, 9, 1520],
      [125, 4, 1660],
      [195, 11, 1860],
      [110, 16, 2060],
      [-25, 8, 2240],
      [15, 2, 2400],
      [0, 0, 2520],
    ],
    speedPadProgresses: [
      { progress: 0.14, lateral: 0.25 },
      { progress: 0.36, lateral: -0.3 },
      { progress: 0.58, lateral: 0.0 },
      { progress: 0.79, lateral: 0.35 },
      { progress: 0.92, lateral: -0.2 },
    ],
    bonusCrateProgresses: [
      { progress: 0.24, lateral: 0.0, kind: 'boost' },
      { progress: 0.47, lateral: 0.35, kind: 'rocket' },
      { progress: 0.69, lateral: -0.4, kind: 'trap' },
      { progress: 0.87, lateral: 0.25, kind: 'boost' },
    ],
  },
  {
    id: 6,
    nameId: 'Istana Emas',
    nameAr: 'القصر الملكي',
    difficulty: 'easy',
    lengthMeters: 2600,
    sceneryType: 'palace',
    skyColor: 0x8ad0f5,
    groundColor: 0x4d7c4f,
    soilColor: 0x9c8259,
    waterColor: 0x0ea5e9,
    waterLevel: -0.4,
    fogColor: 0xbae3fa,
    roadColor: 0x262930,
    kerbColor: 0xeab308,
    kerbAltColor: 0xffffff,
    sunColor: 0xfffbec,
    ambientIntensity: 0.92,
    // Grand royal boulevard, reflecting fountain plaza U-turn, arched garden climb
    points: [
      [0, 0, 0],
      [25, 1, 180],
      [95, 6, 370],
      [175, 12, 560],
      [125, 14, 740], // Royal Plaza U-turn
      [-10, 9, 790],
      [-140, 4, 910],
      [-205, 8, 1100],
      [-130, 14, 1290],
      [15, 10, 1460],
      [145, 5, 1650],
      [185, 9, 1850],
      [90, 4, 2040],
      [-10, 1, 2220],
      [0, 0, 2380],
    ],
    speedPadProgresses: [
      { progress: 0.11, lateral: 0.0 },
      { progress: 0.33, lateral: 0.3 },
      { progress: 0.56, lateral: -0.3 },
      { progress: 0.78, lateral: 0.2 },
      { progress: 0.91, lateral: 0.0 },
    ],
    bonusCrateProgresses: [
      { progress: 0.21, lateral: -0.35, kind: 'rocket' },
      { progress: 0.44, lateral: 0.35, kind: 'boost' },
      { progress: 0.67, lateral: 0.0, kind: 'trap' },
      { progress: 0.85, lateral: -0.3, kind: 'rocket' },
    ],
  },
  {
    id: 7,
    nameId: 'Hutan Tropis',
    nameAr: 'الغابة المطيرة',
    difficulty: 'medium',
    lengthMeters: 2900,
    sceneryType: 'rainforest',
    skyColor: 0x5c8b66,
    groundColor: 0x26482a,
    soilColor: 0x4b3826,
    waterColor: 0x0f766e,
    waterLevel: -0.55,
    fogColor: 0x466d4d,
    roadColor: 0x222622,
    kerbColor: 0x10b981,
    kerbAltColor: 0xffffff,
    sunColor: 0xecfdf5,
    ambientIntensity: 0.78,
    // Winding jungle river gorge, temple ridge climb, deep rainforest hairpin U-turn
    points: [
      [0, 0, 0],
      [-45, 3, 180],
      [-140, 10, 380],
      [-195, 17, 580],
      [-95, 22, 770],
      [55, 15, 940],
      [190, 7, 1100],
      [250, 3, 1270], // Jungle lagoon U-turn
      [185, 5, 1430],
      [45, 12, 1510],
      [-90, 19, 1660],
      [-185, 14, 1860],
      [-120, 6, 2060],
      [15, 4, 2250],
      [80, 2, 2440],
      [0, 0, 2610],
    ],
    speedPadProgresses: [
      { progress: 0.13, lateral: -0.3 },
      { progress: 0.35, lateral: 0.25 },
      { progress: 0.58, lateral: 0.0 },
      { progress: 0.79, lateral: 0.3 },
      { progress: 0.92, lateral: -0.25 },
    ],
    bonusCrateProgresses: [
      { progress: 0.23, lateral: 0.35, kind: 'trap' },
      { progress: 0.46, lateral: -0.35, kind: 'rocket' },
      { progress: 0.68, lateral: 0.0, kind: 'boost' },
      { progress: 0.87, lateral: 0.3, kind: 'rocket' },
    ],
  },
  {
    id: 8,
    nameId: 'Kanyon Merah',
    nameAr: 'الوادي الأحمر',
    difficulty: 'hard',
    lengthMeters: 3200,
    sceneryType: 'canyon',
    skyColor: 0xe38b29,
    groundColor: 0x8f391b,
    soilColor: 0x6b2812,
    waterColor: 0x0369a1,
    waterLevel: -0.9,
    fogColor: 0xc2611b,
    roadColor: 0x2b221f,
    kerbColor: 0xd97706,
    kerbAltColor: 0xef4444,
    sunColor: 0xfef08a,
    ambientIntensity: 0.82,
    // Dramatic mesa climb, steel bridge over canyon river, twin canyon U-turns
    points: [
      [0, 0, 0],
      [55, 4, 190],
      [165, 14, 390],
      [250, 25, 600],
      [180, 32, 790], // Mesa U-turn
      [35, 29, 840],
      [-110, 18, 970],
      [-225, 8, 1170],
      [-175, 4, 1360], // Gorge U-turn
      [-35, 9, 1440],
      [115, 19, 1600],
      [215, 27, 1810],
      [130, 18, 2020],
      [-25, 10, 2220],
      [-95, 5, 2420],
      [0, 0, 2660],
    ],
    speedPadProgresses: [
      { progress: 0.14, lateral: 0.0 },
      { progress: 0.36, lateral: -0.35 },
      { progress: 0.59, lateral: 0.35 },
      { progress: 0.8, lateral: 0.0 },
      { progress: 0.93, lateral: -0.2 },
    ],
    bonusCrateProgresses: [
      { progress: 0.25, lateral: 0.4, kind: 'rocket' },
      { progress: 0.48, lateral: -0.35, kind: 'trap' },
      { progress: 0.7, lateral: 0.0, kind: 'boost' },
      { progress: 0.88, lateral: 0.3, kind: 'rocket' },
    ],
  },
  {
    id: 9,
    nameId: 'Danau Kristal',
    nameAr: 'بحيرة الجليد',
    difficulty: 'hard',
    lengthMeters: 2950,
    sceneryType: 'ice',
    skyColor: 0xa5f3fc,
    groundColor: 0xe0f7fa,
    soilColor: 0x387a96,
    waterColor: 0x06b6d4,
    waterLevel: -0.45,
    fogColor: 0xcffafe,
    roadColor: 0x1e293b,
    kerbColor: 0x06b6d4,
    kerbAltColor: 0xffffff,
    sunColor: 0xe0f2fe,
    ambientIntensity: 0.9,
    // Frozen lake bridge, crystal glacier climb, icy hairpin U-turns
    points: [
      [0, 0.3, 0],
      [-55, 3, 180],
      [-150, 9, 380],
      [-210, 16, 590],
      [-125, 22, 780],
      [20, 17, 940],
      [165, 9, 1110],
      [230, 3, 1290], // Frozen Bay U-turn
      [155, 6, 1450],
      [15, 14, 1550],
      [-125, 20, 1710],
      [-180, 12, 1920],
      [-75, 5, 2120],
      [55, 3, 2310],
      [15, 0.3, 2500],
    ],
    speedPadProgresses: [
      { progress: 0.12, lateral: 0.25 },
      { progress: 0.35, lateral: -0.35 },
      { progress: 0.58, lateral: 0.35 },
      { progress: 0.78, lateral: 0.0 },
      { progress: 0.91, lateral: -0.25 },
    ],
    bonusCrateProgresses: [
      { progress: 0.22, lateral: -0.25, kind: 'boost' },
      { progress: 0.45, lateral: 0.4, kind: 'rocket' },
      { progress: 0.67, lateral: -0.4, kind: 'trap' },
      { progress: 0.86, lateral: 0.25, kind: 'boost' },
    ],
  },
  {
    id: 10,
    nameId: 'Kota Galaksi',
    nameAr: 'حلبة المجرة',
    difficulty: 'medium',
    lengthMeters: 3350,
    sceneryType: 'midnight',
    skyColor: 0x030712,
    groundColor: 0x0f172a,
    soilColor: 0x1e293b,
    waterColor: 0x1e1b4b,
    waterLevel: -0.65,
    fogColor: 0x0f172a,
    roadColor: 0x111827,
    kerbColor: 0xa855f7,
    kerbAltColor: 0x38bdf8,
    sunColor: 0xc084fc,
    ambientIntensity: 0.8,
    // Grand Finale: elevated orbital sky-ramps, double galactic U-turns, rolling hills
    points: [
      [0, 0, 0],
      [65, 3, 200],
      [185, 14, 420],
      [270, 26, 650],
      [190, 30, 840], // Orbital U-turn 1
      [40, 22, 890],
      [-115, 11, 1030],
      [-235, 4, 1240],
      [-185, 8, 1440], // Orbital U-turn 2
      [-40, 18, 1520],
      [120, 28, 1690],
      [225, 22, 1910],
      [140, 12, 2130],
      [-20, 6, 2340],
      [-95, 2, 2550],
      [0, 0, 2780],
    ],
    speedPadProgresses: [
      { progress: 0.13, lateral: 0.0 },
      { progress: 0.34, lateral: 0.35 },
      { progress: 0.56, lateral: -0.35 },
      { progress: 0.77, lateral: 0.25 },
      { progress: 0.92, lateral: 0.0 },
    ],
    bonusCrateProgresses: [
      { progress: 0.23, lateral: 0.35, kind: 'rocket' },
      { progress: 0.45, lateral: -0.35, kind: 'boost' },
      { progress: 0.67, lateral: 0.4, kind: 'trap' },
      { progress: 0.84, lateral: -0.3, kind: 'rocket' },
      { progress: 0.95, lateral: 0.0, kind: 'boost' },
    ],
  },
];
