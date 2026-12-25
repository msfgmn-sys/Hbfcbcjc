export type LocationId =
  | 'tal_kebir'
  | 'mahsama'
  | 'qassassin_old'
  | 'qassassin_new'
  | 'abu_suweir'
  | 'ismailia'
  | 'qantara_west'
  | 'qantara_east'
  | 'serapeum'
  | 'fayed';

export interface Vec2 {
  x: number;
  z: number;
}

export interface WorldLocation {
  id: LocationId;
  nameAr: string;
  nameEn: string;
  x: number;
  z: number;
  /** Station bay offset from town center where passengers board */
  stopX: number;
  stopZ: number;
  stopHeading: number;
  type: 'city' | 'town' | 'village';
  landmarkAr: string;
  landmarkEn: string;
}

export interface RoadSegment {
  id: string;
  from: LocationId;
  to: LocationId;
  width: number;
  surface: 'highway' | 'city' | 'rural' | 'bridge';
  points: Vec2[];
  speedLimitKmh: number;
  hasBump?: boolean;
  hasTrafficLight?: boolean;
}

export interface FuelStation {
  id: string;
  x: number;
  z: number;
  heading: number;
  nameAr: string;
  nameEn: string;
}

export interface SpeedBump {
  id: string;
  x: number;
  z: number;
  heading: number;
  width: number;
}

export interface RailwayCrossing {
  id: string;
  x: number;
  z: number;
  heading: number;
}

export interface TransitRoute {
  id: string;
  from: LocationId;
  to: LocationId;
  nameAr: string;
  nameEn: string;
  distanceKm: number;
  baseFareEgp: number;
  maxPassengers: number;
  waypoints: LocationId[];
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface VehicleSpec {
  id: string;
  nameAr: string;
  nameEn: string;
  style: 'hiace' | 'sprinter' | 'kinglong' | 'van';
  price: number;
  maxSpeedKmh: number;
  acceleration: number;
  braking: number;
  handling: number;
  fuelCapacity: number;
  seatCount: number;
  fareMultiplier: number;
  length: number;
  width: number;
  height: number;
}

export interface LiverySpec {
  id: string;
  nameAr: string;
  nameEn: string;
  bodyColor: number;
  stripeColor: number;
  accentColor: number;
  cssSwatch: string;
}

export interface MissionSpec {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  target: number;
  rewardEgp: number;
  metric: 'trips' | 'passengers' | 'earnings' | 'routes';
}

export const WORLD_BOUNDS = {
  minX: -950,
  maxX: 950,
  minZ: -800,
  maxZ: 920,
};

export const LOCATIONS: WorldLocation[] = [
  {
    id: 'tal_kebir',
    nameAr: 'التل الكبير',
    nameEn: 'El-Tal El-Kebir',
    x: -680,
    z: -40,
    stopX: -660,
    stopZ: -28,
    stopHeading: -Math.PI / 2,
    type: 'town',
    landmarkAr: 'موقف التل الكبير الرئيسي',
    landmarkEn: 'El-Tal El-Kebir Main Stop',
  },
  {
    id: 'mahsama',
    nameAr: 'المحسمة',
    nameEn: 'El-Mahsama',
    x: -440,
    z: 95,
    stopX: -432,
    stopZ: 108,
    stopHeading: -Math.PI / 2,
    type: 'village',
    landmarkAr: 'كوبري المحسمة الزراعي',
    landmarkEn: 'El-Mahsama Rural Bridge',
  },
  {
    id: 'qassassin_old',
    nameAr: 'القصاصين القديمة',
    nameEn: 'Old Qassassin',
    x: -360,
    z: -165,
    stopX: -348,
    stopZ: -152,
    stopHeading: -Math.PI / 2,
    type: 'village',
    landmarkAr: 'السوق القديم',
    landmarkEn: 'Old Qassassin Market',
  },
  {
    id: 'qassassin_new',
    nameAr: 'القصاصين الجديدة',
    nameEn: 'New Qassassin',
    x: -210,
    z: -10,
    stopX: -195,
    stopZ: -6,
    stopHeading: -Math.PI / 2,
    type: 'town',
    landmarkAr: 'موقف القصاصين الجديدة',
    landmarkEn: 'New Qassassin Station',
  },
  {
    id: 'abu_suweir',
    nameAr: 'أبو صوير',
    nameEn: 'Abu Suweir',
    x: 40,
    z: -10,
    stopX: 55,
    stopZ: -6,
    stopHeading: -Math.PI / 2,
    type: 'town',
    landmarkAr: 'ميدان أبو صوير',
    landmarkEn: 'Abu Suweir Square',
  },
  {
    id: 'ismailia',
    nameAr: 'الإسماعيلية',
    nameEn: 'Ismailia',
    x: 310,
    z: -10,
    stopX: 292,
    stopZ: -6,
    stopHeading: -Math.PI / 2,
    type: 'city',
    landmarkAr: 'موقف الإسماعيلية العمومي',
    landmarkEn: 'Ismailia Central Station',
  },
  {
    id: 'qantara_west',
    nameAr: 'القنطرة غرب',
    nameEn: 'Qantara West',
    x: 335,
    z: -540,
    stopX: 322,
    stopZ: -522,
    stopHeading: Math.PI,
    type: 'town',
    landmarkAr: 'مدخل كوبري السلام',
    landmarkEn: 'Qantara Ferry & Bridge Plaza',
  },
  {
    id: 'qantara_east',
    nameAr: 'القنطرة شرق',
    nameEn: 'Qantara East',
    x: 645,
    z: -535,
    stopX: 645,
    stopZ: -518,
    stopHeading: -Math.PI / 2,
    type: 'town',
    landmarkAr: 'موقف سيناء - القنطرة شرق',
    landmarkEn: 'Qantara East Sinai Stop',
  },
  {
    id: 'serapeum',
    nameAr: 'سرابيوم',
    nameEn: 'Serapeum',
    x: 295,
    z: 330,
    stopX: 282,
    stopZ: 330,
    stopHeading: Math.PI,
    type: 'village',
    landmarkAr: 'معبر سرابيوم',
    landmarkEn: 'Serapeum Canal Road',
  },
  {
    id: 'fayed',
    nameAr: 'فايد',
    nameEn: 'Fayed',
    x: 285,
    z: 675,
    stopX: 272,
    stopZ: 660,
    stopHeading: 0,
    type: 'town',
    landmarkAr: 'كورنيش فايد - البحيرات المرة',
    landmarkEn: 'Fayed Bitter Lakes Corniche',
  },
];

export const LOCATION_BY_ID: Record<LocationId, WorldLocation> = Object.fromEntries(
  LOCATIONS.map((loc) => [loc.id, loc]),
) as Record<LocationId, WorldLocation>;

export const ROADS: RoadSegment[] = [
  {
    id: 'tal_qassassin_new',
    from: 'tal_kebir',
    to: 'qassassin_new',
    width: 14,
    surface: 'highway',
    speedLimitKmh: 90,
    points: [
      { x: -680, z: -40 },
      { x: -530, z: -32 },
      { x: -370, z: -18 },
      { x: -210, z: -10 },
    ],
  },
  {
    id: 'qassassin_new_abu',
    from: 'qassassin_new',
    to: 'abu_suweir',
    width: 14,
    surface: 'highway',
    speedLimitKmh: 100,
    points: [
      { x: -210, z: -10 },
      { x: -85, z: -10 },
      { x: 40, z: -10 },
    ],
  },
  {
    id: 'abu_ismailia',
    from: 'abu_suweir',
    to: 'ismailia',
    width: 15,
    surface: 'highway',
    speedLimitKmh: 100,
    points: [
      { x: 40, z: -10 },
      { x: 175, z: -10 },
      { x: 310, z: -10 },
    ],
  },
  {
    id: 'tal_mahsama',
    from: 'tal_kebir',
    to: 'mahsama',
    width: 10,
    surface: 'rural',
    speedLimitKmh: 60,
    points: [
      { x: -680, z: -40 },
      { x: -610, z: 62 },
      { x: -520, z: 92 },
      { x: -440, z: 95 },
    ],
  },
  {
    id: 'mahsama_qassassin_new',
    from: 'mahsama',
    to: 'qassassin_new',
    width: 10,
    surface: 'rural',
    speedLimitKmh: 65,
    points: [
      { x: -440, z: 95 },
      { x: -315, z: 85 },
      { x: -245, z: 38 },
      { x: -210, z: -10 },
    ],
  },
  {
    id: 'mahsama_abu',
    from: 'mahsama',
    to: 'abu_suweir',
    width: 10,
    surface: 'rural',
    speedLimitKmh: 65,
    points: [
      { x: -440, z: 95 },
      { x: -220, z: 120 },
      { x: -50, z: 90 },
      { x: 40, z: -10 },
    ],
  },
  {
    id: 'tal_qassassin_old',
    from: 'tal_kebir',
    to: 'qassassin_old',
    width: 10,
    surface: 'rural',
    speedLimitKmh: 65,
    points: [
      { x: -680, z: -40 },
      { x: -560, z: -145 },
      { x: -450, z: -168 },
      { x: -360, z: -165 },
    ],
  },
  {
    id: 'qassassin_old_new',
    from: 'qassassin_old',
    to: 'qassassin_new',
    width: 11,
    surface: 'city',
    speedLimitKmh: 60,
    points: [
      { x: -360, z: -165 },
      { x: -275, z: -110 },
      { x: -225, z: -55 },
      { x: -210, z: -10 },
    ],
  },
  {
    id: 'qassassin_old_abu',
    from: 'qassassin_old',
    to: 'abu_suweir',
    width: 11,
    surface: 'rural',
    speedLimitKmh: 75,
    points: [
      { x: -360, z: -165 },
      { x: -160, z: -170 },
      { x: -20, z: -120 },
      { x: 40, z: -10 },
    ],
  },
  {
    id: 'ismailia_qantara_west',
    from: 'ismailia',
    to: 'qantara_west',
    width: 14,
    surface: 'highway',
    speedLimitKmh: 100,
    points: [
      { x: 310, z: -10 },
      { x: 320, z: -180 },
      { x: 328, z: -360 },
      { x: 335, z: -540 },
    ],
  },
  {
    id: 'qantara_bridge',
    from: 'qantara_west',
    to: 'qantara_east',
    width: 13,
    surface: 'bridge',
    speedLimitKmh: 70,
    points: [
      { x: 335, z: -540 },
      { x: 420, z: -540 },
      { x: 500, z: -538 },
      { x: 570, z: -536 },
      { x: 645, z: -535 },
    ],
  },
  {
    id: 'ismailia_serapeum',
    from: 'ismailia',
    to: 'serapeum',
    width: 14,
    surface: 'highway',
    speedLimitKmh: 95,
    points: [
      { x: 310, z: -10 },
      { x: 305, z: 100 },
      { x: 300, z: 220 },
      { x: 295, z: 330 },
    ],
  },
  {
    id: 'serapeum_fayed',
    from: 'serapeum',
    to: 'fayed',
    width: 13,
    surface: 'highway',
    speedLimitKmh: 95,
    points: [
      { x: 295, z: 330 },
      { x: 292, z: 455 },
      { x: 288, z: 575 },
      { x: 285, z: 675 },
    ],
  },
];

/** Suez Canal centerline running north-south east of Ismailia */
export const SUEZ_CANAL_POINTS: Vec2[] = [
  { x: 480, z: -860 },
  { x: 482, z: -540 },
  { x: 472, z: -260 },
  { x: 456, z: -20 },
  { x: 468, z: 240 },
  { x: 475, z: 500 },
  { x: 465, z: 880 },
];

/** Ismailia Sweetwater Canal (ترعة الإسماعيلية) */
export const SWEETWATER_CANAL_POINTS: Vec2[] = [
  { x: -860, z: 148 },
  { x: -610, z: 142 },
  { x: -390, z: 150 },
  { x: -160, z: 154 },
  { x: 90, z: 130 },
  { x: 260, z: 80 },
  { x: 430, z: 40 },
];

/** Egyptian National Railways line */
export const RAILWAY_POINTS: Vec2[] = [
  { x: -860, z: -86 },
  { x: -600, z: -84 },
  { x: -340, z: -78 },
  { x: -80, z: -74 },
  { x: 180, z: -72 },
  { x: 280, z: -110 },
  { x: 294, z: -320 },
  { x: 300, z: -560 },
  { x: 308, z: -790 },
];

export const FUEL_STATIONS: FuelStation[] = [
  { id: 'fuel_qassassin', x: -125, z: -28, heading: -Math.PI / 2, nameAr: 'بنزينة القصاصين', nameEn: 'Qassassin Gas' },
  { id: 'fuel_abu', x: 118, z: 10, heading: -Math.PI / 2, nameAr: 'محطة أبو صوير', nameEn: 'Abu Suweir Fuel' },
  { id: 'fuel_ismailia', x: 292, z: -145, heading: Math.PI, nameAr: 'محطة التعاون الإسماعيلية', nameEn: 'Ismailia Fuel' },
  { id: 'fuel_serapeum', x: 314, z: 245, heading: 0, nameAr: 'بنزينة سرابيوم', nameEn: 'Serapeum Fuel' },
  { id: 'fuel_qantara', x: 318, z: -410, heading: 0, nameAr: 'بنزينة القنطرة', nameEn: 'Qantara Fuel' },
];

export const SPEED_BUMPS: SpeedBump[] = [
  { id: 'bump_1', x: -245, z: -12, heading: -Math.PI / 2, width: 14 },
  { id: 'bump_2', x: -165, z: -10, heading: -Math.PI / 2, width: 14 },
  { id: 'bump_3', x: 10, z: -10, heading: -Math.PI / 2, width: 14 },
  { id: 'bump_4', x: 75, z: -10, heading: -Math.PI / 2, width: 14 },
  { id: 'bump_5', x: 268, z: -10, heading: -Math.PI / 2, width: 15 },
  { id: 'bump_6', x: -415, z: 93, heading: -Math.PI / 2, width: 10 },
  { id: 'bump_7', x: -335, z: -152, heading: -Math.PI / 2, width: 11 },
  { id: 'bump_8', x: 300, z: 295, heading: Math.PI, width: 14 },
  { id: 'bump_9', x: 288, z: 625, heading: Math.PI, width: 13 },
  { id: 'bump_10', x: 332, z: -495, heading: 0, width: 14 },
];

export const RAILWAY_CROSSINGS: RailwayCrossing[] = [
  { id: 'cross_old_q', x: -232, z: -69, heading: -Math.PI / 6 },
  { id: 'cross_abu', x: 12, z: -74, heading: 0.45 },
  { id: 'cross_qantara', x: 312, z: -535, heading: -Math.PI / 2 },
];

export const TRANSIT_ROUTES: TransitRoute[] = [
  {
    id: 'qassassin_ismailia',
    from: 'qassassin_new',
    to: 'ismailia',
    nameAr: 'القصاصين الجديدة ← الإسماعيلية',
    nameEn: 'New Qassassin → Ismailia',
    distanceKm: 28,
    baseFareEgp: 180,
    maxPassengers: 14,
    waypoints: ['qassassin_new', 'abu_suweir', 'ismailia'],
    difficulty: 'easy',
  },
  {
    id: 'abu_tal',
    from: 'abu_suweir',
    to: 'tal_kebir',
    nameAr: 'أبو صوير ← التل الكبير',
    nameEn: 'Abu Suweir → El-Tal El-Kebir',
    distanceKm: 36,
    baseFareEgp: 240,
    maxPassengers: 14,
    waypoints: ['abu_suweir', 'qassassin_new', 'tal_kebir'],
    difficulty: 'medium',
  },
  {
    id: 'ismailia_qantara_east',
    from: 'ismailia',
    to: 'qantara_east',
    nameAr: 'الإسماعيلية ← القنطرة شرق',
    nameEn: 'Ismailia → Qantara East',
    distanceKm: 44,
    baseFareEgp: 360,
    maxPassengers: 14,
    waypoints: ['ismailia', 'qantara_west', 'qantara_east'],
    difficulty: 'hard',
  },
  {
    id: 'ismailia_fayed',
    from: 'ismailia',
    to: 'fayed',
    nameAr: 'الإسماعيلية ← فايد',
    nameEn: 'Ismailia → Fayed',
    distanceKm: 38,
    baseFareEgp: 310,
    maxPassengers: 14,
    waypoints: ['ismailia', 'serapeum', 'fayed'],
    difficulty: 'medium',
  },
  {
    id: 'mahsama_qassassin_old',
    from: 'mahsama',
    to: 'qassassin_old',
    nameAr: 'المحسمة ← القصاصين القديمة',
    nameEn: 'El-Mahsama → Old Qassassin',
    distanceKm: 22,
    baseFareEgp: 190,
    maxPassengers: 12,
    waypoints: ['mahsama', 'qassassin_new', 'qassassin_old'],
    difficulty: 'easy',
  },
  {
    id: 'qantara_west_serapeum',
    from: 'qantara_west',
    to: 'serapeum',
    nameAr: 'القنطرة غرب ← سرابيوم',
    nameEn: 'Qantara West → Serapeum',
    distanceKm: 48,
    baseFareEgp: 420,
    maxPassengers: 16,
    waypoints: ['qantara_west', 'ismailia', 'serapeum'],
    difficulty: 'hard',
  },
  {
    id: 'tal_ismailia_express',
    from: 'tal_kebir',
    to: 'ismailia',
    nameAr: 'التل الكبير ← الإسماعيلية (سريع)',
    nameEn: 'El-Tal El-Kebir → Ismailia Express',
    distanceKm: 52,
    baseFareEgp: 480,
    maxPassengers: 16,
    waypoints: ['tal_kebir', 'qassassin_new', 'abu_suweir', 'ismailia'],
    difficulty: 'hard',
  },
];

export const VEHICLES: VehicleSpec[] = [
  {
    id: 'hiace_classic',
    nameAr: 'تويوتا هاي إس (الميكروباص الأصيل)',
    nameEn: 'Toyota HiAce Microbus',
    style: 'hiace',
    price: 0,
    maxSpeedKmh: 112,
    acceleration: 13.5,
    braking: 22,
    handling: 1.0,
    fuelCapacity: 70,
    seatCount: 14,
    fareMultiplier: 1.0,
    length: 4.9,
    width: 2.0,
    height: 2.15,
  },
  {
    id: 'van_rural',
    nameAr: 'فان الأقاليم السريع',
    nameEn: 'Ismailia Express Van',
    style: 'van',
    price: 650,
    maxSpeedKmh: 120,
    acceleration: 15.2,
    braking: 24,
    handling: 1.12,
    fuelCapacity: 75,
    seatCount: 12,
    fareMultiplier: 1.15,
    length: 4.6,
    width: 1.92,
    height: 2.0,
  },
  {
    id: 'mercedes_sprinter',
    nameAr: 'ميكروباص مرسيدس سبرنتر',
    nameEn: 'Mercedes-Benz Sprinter',
    style: 'sprinter',
    price: 1600,
    maxSpeedKmh: 128,
    acceleration: 16.0,
    braking: 26,
    handling: 1.06,
    fuelCapacity: 95,
    seatCount: 18,
    fareMultiplier: 1.45,
    length: 5.8,
    width: 2.12,
    height: 2.55,
  },
  {
    id: 'kinglong_vip',
    nameAr: 'كينج لونج سياحي فاخر',
    nameEn: 'King Long Tourist Minibus',
    style: 'kinglong',
    price: 2900,
    maxSpeedKmh: 134,
    acceleration: 17.5,
    braking: 28,
    handling: 1.02,
    fuelCapacity: 110,
    seatCount: 22,
    fareMultiplier: 1.75,
    length: 6.2,
    width: 2.18,
    height: 2.6,
  },
];

export const LIVERIES: LiverySpec[] = [
  {
    id: 'ismailia_blue',
    nameAr: 'أبيض بخط أزرق إسماعيلية',
    nameEn: 'Ismailia Blue Stripe',
    bodyColor: 0xf4f5f7,
    stripeColor: 0x1d4ed8,
    accentColor: 0xf59e0b,
    cssSwatch: 'linear-gradient(135deg, #f4f5f7 52%, #1d4ed8 52%)',
  },
  {
    id: 'egypt_red',
    nameAr: 'أبيض بخط أحمر سريع',
    nameEn: 'Express Red Stripe',
    bodyColor: 0xf5f5f2,
    stripeColor: 0xc81e1e,
    accentColor: 0x111827,
    cssSwatch: 'linear-gradient(135deg, #f5f5f2 52%, #c81e1e 52%)',
  },
  {
    id: 'sinai_green',
    nameAr: 'أخضر سيناوي هادي',
    nameEn: 'Sinai Emerald',
    bodyColor: 0xeef3f0,
    stripeColor: 0x0f766e,
    accentColor: 0xd97706,
    cssSwatch: 'linear-gradient(135deg, #eef3f0 52%, #0f766e 52%)',
  },
  {
    id: 'desert_gold',
    nameAr: 'ذهبي صحراوي',
    nameEn: 'Canal Gold',
    bodyColor: 0xefe7d5,
    stripeColor: 0xb45309,
    accentColor: 0x1e293b,
    cssSwatch: 'linear-gradient(135deg, #efe7d5 52%, #b45309 52%)',
  },
  {
    id: 'taxi_amber',
    nameAr: 'كهرماني مميز',
    nameEn: 'Amber Fleet',
    bodyColor: 0x1f2937,
    stripeColor: 0xf59e0b,
    accentColor: 0xfef3c7,
    cssSwatch: 'linear-gradient(135deg, #1f2937 52%, #f59e0b 52%)',
  },
];

export const MISSIONS: MissionSpec[] = [
  {
    id: 'first_trip',
    titleAr: 'أول مشوار على الخط',
    titleEn: 'First Line Shift',
    descAr: 'أكمل رحلة واحدة بين أي موقفين في الإسماعيلية',
    descEn: 'Complete 1 trip between any two Ismailia stops',
    target: 1,
    rewardEgp: 250,
    metric: 'trips',
  },
  {
    id: 'carry_40',
    titleAr: 'سائق محبوب',
    titleEn: 'Trusted Driver',
    descAr: 'اوصل 40 راكباً بأمان لمحطاتهم',
    descEn: 'Deliver 40 passengers safely',
    target: 40,
    rewardEgp: 400,
    metric: 'passengers',
  },
  {
    id: 'earn_1500',
    titleAr: 'يومية ممتازة',
    titleEn: 'Solid Daily Fare',
    descAr: 'اجمع 1500 ج.م من أرباح الخطوط',
    descEn: 'Earn 1,500 EGP in total fares',
    target: 1500,
    rewardEgp: 500,
    metric: 'earnings',
  },
  {
    id: 'routes_4',
    titleAr: 'خبير طرق الإسماعيلية',
    titleEn: 'Ismailia Navigator',
    descAr: 'أكمل 4 خطوط نقل مختلفة',
    descEn: 'Complete 4 different transit routes',
    target: 4,
    rewardEgp: 750,
    metric: 'routes',
  },
];

/** Sample a polyline at evenly spaced points or find closest distance */
export function samplePolyline(points: Vec2[], t: number): { x: number; z: number; tx: number; tz: number } {
  const clamped = Math.max(0, Math.min(1, t));
  if (points.length < 2) {
    return { x: points[0]?.x ?? 0, z: points[0]?.z ?? 0, tx: 1, tz: 0 };
  }
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x;
    const dz = points[i + 1].z - points[i].z;
    const len = Math.hypot(dx, dz);
    segLengths.push(len);
    total += len;
  }
  const target = clamped * total;
  let acc = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i];
    if (acc + len >= target || i === segLengths.length - 1) {
      const localT = len > 0.0001 ? (target - acc) / len : 0;
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const inv = len > 0.0001 ? 1 / len : 1;
      return {
        x: a.x + dx * localT,
        z: a.z + dz * localT,
        tx: dx * inv,
        tz: dz * inv,
      };
    }
    acc += len;
  }
  const last = points[points.length - 1];
  return { x: last.x, z: last.z, tx: 1, tz: 0 };
}

export function getPolylineLength(points: Vec2[]): number {
  let len = 0;
  for (let i = 0; i < points.length - 1; i++) {
    len += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z);
  }
  return len;
}

/** Check BFS graph connectivity across all 10 locations */
export function areAllLocationsConnected(): boolean {
  const adj = new Map<LocationId, Set<LocationId>>();
  for (const loc of LOCATIONS) adj.set(loc.id, new Set());
  for (const r of ROADS) {
    adj.get(r.from)?.add(r.to);
    adj.get(r.to)?.add(r.from);
  }
  const visited = new Set<LocationId>();
  const queue: LocationId[] = [LOCATIONS[0].id];
  visited.add(LOCATIONS[0].id);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of adj.get(cur) ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited.size === LOCATIONS.length;
}
