export interface SubService {
  name: string;
  priceRange: string;
  duration: string;
  description: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  shortDesc: string;
  description: string;
  priceRange: string;
  baseEstimatePkr: number;
  duration: string;
  image: string;
  highlights: string[];
  subServices: SubService[];
  faqs: { q: string; a: string }[];
}

export const SERVICE_CATEGORIES = [
  'All Services',
  'Paint Protection Film (PPF)',
  'Car Detailing & Ceramic',
  'Engine Overhaul & Services',
  'Inspection & Diagnostics',
  'Maintenance & Servicing',
  'Brake, Suspension & Steering',
  'Transmission & Drivetrain',
  'Vehicle Wrap & Color',
  'Body Repair & Paint',
  'Body Kit & Modification',
  'AC Repair & Electrical Specialist',
] as const;

export const SERVICES: ServiceItem[] = [
  {
    id: 'ppf',
    slug: 'paint-protection-film-ppf',
    title: 'Paint Protection Film (PPF)',
    category: 'Paint Protection Film (PPF)',
    shortDesc: 'Self-healing 8.5–10 mil optical TPU film against rock chips, sandblasting, and UV yellowing.',
    description: 'Installed in our dust-controlled climate studio in Sector O-9, Islamabad using precision plotter-cut patterns and wrapped edges for an invisible factory finish.',
    priceRange: 'PKR 165,000 - 380,000',
    baseEstimatePkr: 185000,
    duration: '2 - 4 Days',
    image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'Genuine Aliphatic TPU (7 to 10-year warranty)',
      'Heat-activated self-healing top coat',
      'Gloss, Matte/Stealth, and Black-roof options',
      'Wrapped edges with zero blade marks on paint',
    ],
    subServices: [
      { name: 'Full Body Gloss TPU PPF (8.5 Mil)', priceRange: 'PKR 240,000 - 340,000', duration: '3 - 4 Days', description: 'Complete exterior coverage with hydrophobic topcoat.' },
      { name: 'Full Body Matte / Stealth PPF (10 Mil)', priceRange: 'PKR 275,000 - 380,000', duration: '3 - 4 Days', description: 'Transforms factory gloss paint into satin stealth finish.' },
      { name: 'High-Impact Front Package', priceRange: 'PKR 115,000 - 165,000', duration: '1 - 2 Days', description: 'Front bumper, full hood, fenders, mirrors & headlights.' },
    ],
    faqs: [
      { q: 'Does PPF turn yellow in Islamabad summers?', a: 'No. We exclusively use non-yellowing aliphatic TPU films engineered for high-UV climates.' },
      { q: 'Can PPF be safely removed later?', a: 'Yes, OEM-grade adhesive lifts cleanly without damaging original factory clear coat.' },
    ],
  },
  {
    id: 'detailing',
    slug: 'car-detailing-ceramic-coating',
    title: 'Car Detailing & Ceramic',
    category: 'Car Detailing & Ceramic',
    shortDesc: 'Multi-stage paint correction, 9H/10H graphene ceramic coating, and deep interior sanitization.',
    description: 'Restore mirror-depth gloss by eliminating swirl marks, oxidation, and hard-water etching, locked in with 3–5 year SiO2 / Graphene ceramic protection.',
    priceRange: 'PKR 25,000 - 95,000',
    baseEstimatePkr: 45000,
    duration: '1 - 2 Days',
    image: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=900&q=80',
    highlights: [
      '3-Stage rotary & dual-action paint correction',
      '9H Ceramic & Graphene coatings (3–5 year durability)',
      'Steam interior sanitization & leather ceramic shield',
      'Wheel barrel, caliper & glass hydrophobic coating',
    ],
    subServices: [
      { name: '3-Stage Paint Correction + 9H Ceramic', priceRange: 'PKR 45,000 - 75,000', duration: '2 Days', description: 'Removes 90%+ swirls & seals paint with 3-year SiO2 ceramic.' },
      { name: 'Graphene Matrix Flagship Coating', priceRange: 'PKR 65,000 - 95,000', duration: '2 Days', description: '5-year extreme gloss, water-spot resistance & UV protection.' },
      { name: 'Signature Deep Interior & Engine Bay Detail', priceRange: 'PKR 18,000 - 28,000', duration: '1 Day', description: 'Dry-steam sterilization, leather conditioning & engine dressing.' },
    ],
    faqs: [
      { q: 'How long does ceramic coating last?', a: 'Between 3 to 5 years with proper pH-neutral two-bucket washing.' },
      { q: 'Is paint correction included?', a: 'Yes, every ceramic package includes multi-stage machine polishing before coating.' },
    ],
  },
  {
    id: 'engine-overhaul',
    slug: 'engine-overhaul-services',
    title: 'Engine Overhaul & Services',
    category: 'Engine Overhaul & Services',
    shortDesc: 'Complete top & bottom-end engine rebuilds, timing chains, head gaskets, and turbo restoration.',
    description: 'Clean-room engine assembly using calibrated torque wrenches, plastigauge bearing checks, and OEM gaskets for petrol, diesel, and hybrid powertrains.',
    priceRange: 'PKR 85,000 - 450,000',
    baseEstimatePkr: 145000,
    duration: '4 - 7 Days',
    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'Cylinder head pressure testing & CNC valve-seat work',
      'OEM piston rings, main/rod bearings & timing kits',
      'GDI / Turbo carbon walnut blasting & injector flow test',
      'Post-rebuild break-in oil & compression warranty',
    ],
    subServices: [
      { name: 'Complete Engine Rebuild (Japanese / Korean)', priceRange: 'PKR 85,000 - 180,000', duration: '4 - 5 Days', description: 'Full teardown, machining, OEM gaskets, rings & bearings.' },
      { name: 'European / Luxury Engine Overhaul', priceRange: 'PKR 220,000 - 450,000', duration: '5 - 7 Days', description: 'BMW, Mercedes, Audi & Range Rover precision rebuilds.' },
      { name: 'Timing Chain & Head Gasket Service', priceRange: 'PKR 45,000 - 120,000', duration: '2 - 3 Days', description: 'Fixes cold-start rattle, coolant mixing & compression loss.' },
    ],
    faqs: [
      { q: 'Do you provide warranty on engine overhauls?', a: 'Yes, we offer a 6-month / 10,000 km workmanship warranty when break-in intervals are followed.' },
    ],
  },
  {
    id: 'diagnostics',
    slug: 'inspection-diagnostics',
    title: 'Inspection & Diagnostics',
    category: 'Inspection & Diagnostics',
    shortDesc: 'Dealer-level OBD-II / CAN-BUS scanning, hybrid battery health, and 150-point pre-purchase inspection.',
    description: 'Eliminate guesswork with factory diagnostic interfaces (ISTA+, XENTRY, Techstream, HDS, ODIS), smoke leak testing, and digital paint-thickness reports.',
    priceRange: 'PKR 4,500 - 18,000',
    baseEstimatePkr: 6500,
    duration: '1 - 2 Hours',
    image: 'https://images.unsplash.com/photo-1625047509168-a7026f36de04?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'OEM factory scanners for 28+ brands',
      'Hybrid HV battery cell-by-cell load & resistance test',
      '150-point pre-purchase car inspection with paint meter',
      'EVAP/vacuum smoke leak & oscilloscope waveform testing',
    ],
    subServices: [
      { name: 'Computerized Factory Fault Scan & Live Data', priceRange: 'PKR 4,500 - 7,500', duration: '45 Mins', description: 'Full ECU, TCU, ABS, SRS & BCM fault diagnosis.' },
      { name: '150-Point Pre-Purchase Buyer Inspection', priceRange: 'PKR 8,500 - 15,000', duration: '90 Mins', description: 'Paint depth gauge, chassis, engine compression & road test.' },
      { name: 'Prius / Aqua / HEV Battery Health Audit', priceRange: 'PKR 5,500 - 12,000', duration: '1 Hour', description: 'Module voltage delta, internal resistance & blower cleaning.' },
    ],
    faqs: [
      { q: 'Can you detect rolled-back odometers?', a: 'On most modern German, Japanese, and Korean vehicles, our factory scanners check secondary ECU/TCU mileage logs.' },
    ],
  },
  {
    id: 'maintenance',
    slug: 'maintenance-servicing',
    title: 'Maintenance & Servicing',
    category: 'Maintenance & Servicing',
    shortDesc: 'Scheduled oil changes, genuine filters, catalytic cleaning, and complete fluid flushes.',
    description: 'Keep your warranty and fuel economy intact with 100% genuine synthetic oils (Liqui Moly, Mobil 1, Toyota/Honda OEM) and multi-point safety checks.',
    priceRange: 'PKR 8,500 - 38,000',
    baseEstimatePkr: 14500,
    duration: '1 - 3 Hours',
    image: 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=900&q=80',
    highlights: [
      '100% authentic API SP / ACEA C3 synthetic engine oils',
      'Spark plugs, throttle body & fuel injector ultrasonic service',
      'Coolant vacuum flush & brake fluid moisture bleed',
      'Digital service history logged for your vehicle',
    ],
    subServices: [
      { name: 'Express Synthetic Oil & Filter Service', priceRange: 'PKR 8,500 - 22,000', duration: '45 Mins', description: 'Full-synthetic oil, OEM filter, air/cabin check & top-ups.' },
      { name: 'Major 40,000 / 80,000 km Tune-Up', priceRange: 'PKR 22,000 - 38,000', duration: '3 Hours', description: 'Iridium plugs, injector cleaning, throttle relearn & fluids.' },
    ],
    faqs: [
      { q: 'Are your engine oils genuine?', a: 'Yes, sourced directly from authorized distributors with verifiable batch seals.' },
    ],
  },
  {
    id: 'brakes-suspension',
    slug: 'brake-suspension-steering',
    title: 'Brake, Suspension & Steering',
    category: 'Brake, Suspension & Steering',
    shortDesc: 'Ceramic brake pads, rotor skimming, Airmatic struts, EPS steering rack repair & 3D alignment.',
    description: 'Eliminate steering vibrations, suspension knocks, and brake squeal with precision shock absorbers, control-arm bushings, and laser wheel alignment.',
    priceRange: 'PKR 12,000 - 160,000',
    baseEstimatePkr: 24000,
    duration: '2 - 6 Hours',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'Low-dust ceramic brake pad & on-car disc skimming',
      'EPS electric steering rack & column coupler rebuilds',
      'Airmatic / ABC air-strut leak repair & calibration',
      'Computerized 4-wheel laser alignment & road-force balance',
    ],
    subServices: [
      { name: 'Brake Pad Replacement & Rotor Resurfacing', priceRange: 'PKR 12,000 - 35,000', duration: '2 Hours', description: 'Front/rear pads, caliper pin lubrication & DOT4 bleed.' },
      { name: 'Complete Front Suspension Overhaul', priceRange: 'PKR 28,000 - 75,000', duration: '4 - 6 Hours', description: 'Lower arms, ball joints, link rods, shock mounts & alignment.' },
    ],
    faqs: [
      { q: 'Do you repair Civic X / XI steering rack knock?', a: 'Yes, we rebuild EPS racks with upgraded bushings and calibrate steering angle sensors.' },
    ],
  },
  {
    id: 'transmission',
    slug: 'transmission-drivetrain',
    title: 'Transmission & Drivetrain',
    category: 'Transmission & Drivetrain',
    shortDesc: 'CVT, DCT/DSG mechatronics, AGS calibration, ATF fluid exchange, and 4x4 transfer cases.',
    description: 'Smooth shifting restored for CVT, wet/dry DCT, ZF 8HP, 7G/9G-Tronic, and 4WD transfer cases using exact OEM transmission fluids.',
    priceRange: 'PKR 18,000 - 185,000',
    baseEstimatePkr: 28000,
    duration: '2 Hours - 3 Days',
    image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'Machine-assisted ATF / CVT-FE / DCTF fluid exchange',
      'DSG / S-Tronic & Changan/Haval DCT clutch adaptation',
      'Suzuki AGS & Honda Vezel i-DCD actuator bleeding',
      '4x4 differential, transfer case & axle boot service',
    ],
    subServices: [
      { name: 'CVT / ATF Transmission Fluid & Filter Service', priceRange: 'PKR 18,000 - 45,000', duration: '2 Hours', description: 'Pan drop, strainer replacement, OEM fluid & temp-level set.' },
      { name: 'DSG / DCT Mechatronic & Clutch Rebuild', priceRange: 'PKR 75,000 - 185,000', duration: '2 - 3 Days', description: 'Fixes gear slip, limp mode & jerky takeoff.' },
    ],
    faqs: [
      { q: 'How often should CVT fluid be changed in Pakistan?', a: 'Every 40,000 km due to high ambient heat and stop-and-go traffic.' },
    ],
  },
  {
    id: 'vehicle-wrap',
    slug: 'vehicle-wrap-color',
    title: 'Vehicle Wrap & Color',
    category: 'Vehicle Wrap & Color',
    shortDesc: '3M / Avery Dennison / Inozetek full color-change vinyl wraps, chrome delete & racing stripes.',
    description: 'Transform your vehicle’s appearance reversibly with cast-vinyl wraps, satin metallics, gloss piano-black roofs, and precision de-chroming.',
    priceRange: 'PKR 95,000 - 290,000',
    baseEstimatePkr: 140000,
    duration: '3 - 5 Days',
    image: 'https://images.unsplash.com/photo-1611821064430-0d40291d0f0b?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'Premium cast vinyls (3M 2080, Avery Dennison, Inozetek)',
      'Zero paint damage — 100% reversible color change',
      'Window trim & grille chrome delete packages',
      'Post-heat edge sealing for extreme durability',
    ],
    subServices: [
      { name: 'Full Vehicle Color Change Wrap', priceRange: 'PKR 135,000 - 290,000', duration: '4 - 5 Days', description: 'Complete exterior wrap with door-jamb options.' },
      { name: 'Blackout / Chrome Delete Package', priceRange: 'PKR 22,000 - 45,000', duration: '1 Day', description: 'Grille, window trims, roof rails & emblems in gloss/satin black.' },
    ],
    faqs: [
      { q: 'How long does a vinyl wrap last?', a: 'Typically 4 to 6 years with proper care and covered parking.' },
    ],
  },
  {
    id: 'body-repair',
    slug: 'body-repair-paint',
    title: 'Body Repair & Paint',
    category: 'Body Repair & Paint',
    shortDesc: 'Downdraft paint-booth refinishing, computerized color matching, denting & hail-damage PDR.',
    description: 'Factory-grade accident restoration, baked clear-coat painting (PPG / Glasurit), and paintless dent removal (PDR) with seamless color blending.',
    priceRange: 'PKR 15,000 - 240,000',
    baseEstimatePkr: 35000,
    duration: '1 - 6 Days',
    image: 'https://images.unsplash.com/photo-1599256872237-5dcc0fbe9668?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'Dust-free heated downdraft spray booth',
      'Spectrophotometer digital paint color matching',
      'Paintless Dent Removal (PDR) for hail & door dings',
      'Alloy wheel refurbishment & caliper custom paint',
    ],
    subServices: [
      { name: 'Per-Panel Oven Paint & Denting', priceRange: 'PKR 15,000 - 28,000', duration: '1 - 2 Days', description: 'Computerized color match, 2K clear coat & wet-sand polish.' },
      { name: 'Full Body Oven Repaint (Showroom)', priceRange: 'PKR 130,000 - 240,000', duration: '5 - 7 Days', description: 'Complete strip, primer, base & baked ceramic clear coat.' },
    ],
    faqs: [
      { q: 'Will the repainted panel match my factory color?', a: 'Yes, we use digital spectrophotometer scanning and blend adjacent panels if needed.' },
    ],
  },
  {
    id: 'body-kit',
    slug: 'body-kit-modification',
    title: 'Body Kit & Modification',
    category: 'Body Kit & Modification',
    shortDesc: 'OEM+ facelifts, M-Sport / AMG / RS / TRD body kits, ambient lighting & exhaust upgrades.',
    description: 'Precision fitment of PP/ABS body kits, carbon-fiber lips, spoilers, 64-color OEM-style ambient lighting, and valvetronic exhaust systems.',
    priceRange: 'PKR 35,000 - 350,000',
    baseEstimatePkr: 65000,
    duration: '1 - 4 Days',
    image: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'OEM-grade PP/ABS body kit fitment & panel-gap alignment',
      'Land Cruiser / Prado / BMW / Mercedes facelift conversions',
      '64-color synchronized interior ambient lighting',
      'Carbon-fiber spoilers, diffusers & exhaust tips',
    ],
    subServices: [
      { name: 'Full Facelift / Sport Body Kit + Paint', priceRange: 'PKR 95,000 - 350,000', duration: '3 - 4 Days', description: 'Complete kit test-fit, oven paint & sensor integration.' },
      { name: '64-Color Interior Ambient Lighting', priceRange: 'PKR 35,000 - 65,000', duration: '1 Day', description: 'OEM-integrated acrylic strips with app/screen control.' },
    ],
    faqs: [
      { q: 'Do parking sensors and radars still work after a body kit?', a: 'Yes, we transfer and calibrate all PDC sensors and radar brackets.' },
    ],
  },
  {
    id: 'ac-electrical',
    slug: 'ac-repair-electrical-specialist',
    title: 'AC Repair & Electrical Specialist',
    category: 'AC Repair & Electrical Specialist',
    shortDesc: 'Ice-cold AC overhauls, R134a/R1234yf machine recovery, CAN-BUS wiring & module coding.',
    description: 'Beat 45°C Islamabad summers with ultrasonic evaporator cleaning, compressor rebuilds, leak detection, and factory-level ECU/wiring diagnostics.',
    priceRange: 'PKR 6,500 - 65,000',
    baseEstimatePkr: 12000,
    duration: '2 - 6 Hours',
    image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'Automated AC gas recovery, vacuum & UV leak test',
      'Dashboard-out evaporator coil & expansion valve service',
      'Hybrid/EV electric AC compressor & dielectric oil care',
      'Alternator, starter, parasitic drain & CAN-BUS wiring repair',
    ],
    subServices: [
      { name: 'Complete AC Service, Vacuum & Gas Recharge', priceRange: 'PKR 6,500 - 12,000', duration: '90 Mins', description: 'Condenser wash, compressor oil top-up & genuine refrigerant.' },
      { name: 'Full Dashboard-Out Evaporator & Condenser Overhaul', priceRange: 'PKR 22,000 - 55,000', duration: '4 - 6 Hours', description: 'OEM evaporator replacement, clean rattle-free reassembly.' },
    ],
    faqs: [
      { q: 'Why does my car AC stop cooling when idling in traffic?', a: 'Usually a weak condenser fan, clogged condenser fins, or low refrigerant charge—all tested in 20 minutes.' },
    ],
  },
];
