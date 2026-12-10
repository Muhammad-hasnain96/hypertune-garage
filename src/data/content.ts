export interface GalleryItem {
  id: string;
  title: string;
  vehicle: string;
  category: 'PPF Studio' | 'Ceramic & Detailing' | 'Engine & Mechanical' | 'Wraps & Body Kits';
  image: string;
  summary: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  readTime: string;
  date: string;
  image: string;
  excerpt: string;
  content: string[];
}

export interface Testimonial {
  id: string;
  name: string;
  vehicle: string;
  service: string;
  rating: number;
  quote: string;
  date: string;
}

export interface FaqItem {
  category: string;
  q: string;
  a: string;
}

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'g1',
    title: 'Full Body 10-Mil Stealth PPF',
    vehicle: 'Porsche Cayenne Turbo',
    category: 'PPF Studio',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80',
    summary: 'Complete wrapped-edge matte TPU conversion in our climate-controlled Sector O-9 PPF bay.',
  },
  {
    id: 'g2',
    title: '3-Stage Correction & Graphene Ceramic',
    vehicle: 'BMW 530i M-Sport (G30)',
    category: 'Ceramic & Detailing',
    image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=900&q=80',
    summary: 'Deep swirl removal and 5-year Graphene Matrix coating with caliper & wheel ceramic.',
  },
  {
    id: 'g3',
    title: 'Airmatic Calibration & Major Service',
    vehicle: 'Mercedes-Benz S-Class (W222)',
    category: 'Engine & Mechanical',
    image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=900&q=80',
    summary: 'Front air-strut replacement, XENTRY level calibration, and 9G-Tronic transmission service.',
  },
  {
    id: 'g4',
    title: 'Inozetek Midnight Gloss Wrap + Blackout',
    vehicle: 'Range Rover Sport',
    category: 'Wraps & Body Kits',
    image: 'https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&w=900&q=80',
    summary: 'Full color-change wrap with gloss-black roof and brake caliper refinishing.',
  },
  {
    id: 'g5',
    title: 'Full Front TPU PPF & Hybrid Check',
    vehicle: 'Haval H6 HEV',
    category: 'PPF Studio',
    image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=80',
    summary: 'High-impact front protection plus dual-loop hybrid inverter coolant inspection.',
  },
  {
    id: 'g6',
    title: 'B58 Timing & Cooling Overhaul',
    vehicle: 'Toyota Supra / BMW Z4',
    category: 'Engine & Mechanical',
    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=80',
    summary: 'Aluminum coolant housing upgrade, ISTA+ diagnostics, and Liqui Moly 5W-30 service.',
  },
];

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'b1',
    slug: 'ppf-vs-ceramic-coating-islamabad-climate',
    title: 'PPF vs Ceramic Coating in Islamabad: Which Does Your Car Actually Need?',
    category: 'Paint Protection',
    readTime: '5 min read',
    date: 'Dec 2026',
    image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=900&q=80',
    excerpt: 'Motorway rock chips, Margalla dust, and 45°C UV rays test every car’s clear coat. Here is how TPU PPF and Ceramic Coating compare.',
    content: [
      'Car owners in Islamabad and Rawalpindi often ask whether Paint Protection Film (PPF) or Ceramic Coating is the better investment. The short answer: they solve two different problems.',
      'TPU PPF is a physical 8.5 to 10-mil urethane barrier that absorbs stone chips on the M-1/M-2 Motorways, minor parking scrapes, and sandblasting. Its self-healing top coat erases light swirls with sunlight or warm water.',
      'Ceramic Coating (SiO2 or Graphene) is a liquid chemical bond that enhances gloss, repels water and bird droppings, and makes washing effortless—but it cannot stop physical rock chips.',
      'For maximum protection, many HyperTune Garage clients combine High-Impact Front PPF (bumper, hood, fenders, mirrors) with 9H Ceramic Coating on the rest of the vehicle.',
    ],
  },
  {
    id: 'b2',
    slug: 'hybrid-battery-maintenance-prius-aqua-haval-hev',
    title: 'How to Double Your Hybrid Battery Life in Pakistani Summers',
    category: 'Hybrid & EV Care',
    readTime: '4 min read',
    date: 'Nov 2026',
    image: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=900&q=80',
    excerpt: 'Heat is the #1 enemy of Toyota Prius, Aqua, Honda Vezel, and Haval HEV batteries. Follow these 4 preventive steps.',
    content: [
      'Most hybrid battery failures (like the infamous P0A80 code on Toyota Prius and Aqua) are caused by thermal stress rather than mileage alone.',
      '1. Clean the HV battery cooling blower fan every 20,000 km—pet hair, dust, and lint block airflow under the rear seat.',
      '2. Never ignore weak AC cooling: your hybrid battery relies on cool cabin air drawn from inside the car.',
      '3. Run a cell-by-cell voltage delta & internal resistance test before summer peaks so weak modules can be balanced early.',
    ],
  },
  {
    id: 'b3',
    slug: 'dct-cvt-transmission-care-changan-haval-honda',
    title: 'DCT & CVT Transmission Care: Avoiding Expensive Gearbox Repairs',
    category: 'Mechanical Guide',
    readTime: '6 min read',
    date: 'Oct 2026',
    image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=900&q=80',
    excerpt: 'Why "lifetime" transmission fluid is a myth in stop-and-go traffic—and when to service your Civic, Sportage, Oshan X7, or Haval.',
    content: [
      'Modern Dual-Clutch Transmissions (DCT) and CVTs operate under intense heat in congested city traffic and steep climbs like Murree or Margalla Hills.',
      'Replacing your CVT-FE or DCTF fluid every 40,000 km keeps hydraulic pressures stable, prevents clutch judder, and protects expensive mechatronic solenoids.',
      'At HyperTune Garage, we use exact OEM fluid specs and perform factory scanner temperature-level checks and clutch kiss-point adaptations.',
    ],
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 't1',
    name: 'Usman Tariq',
    vehicle: 'BMW 530i (G30)',
    service: 'ISTA+ Diagnostics & Cooling Overhaul',
    rating: 5,
    quote: 'Other workshops wanted to replace half my engine. HyperTune traced the coolant leak with a pressure test, fixed the housing cleanly, and coded out my warning lights.',
    date: '2 weeks ago',
  },
  {
    id: 't2',
    name: 'Hamza Qureshi',
    vehicle: 'Haval H6 HEV',
    service: 'Full Body 10-Mil Gloss PPF',
    rating: 5,
    quote: 'Zero visible seams and super clean edges around the badges. Their Sector O-9 studio is genuinely dust-free and professional.',
    date: '1 month ago',
  },
  {
    id: 't3',
    name: 'Dr. Ayesha Mahmood',
    vehicle: 'Toyota Prius 1.8',
    service: 'Hybrid Battery & AC Service',
    rating: 5,
    quote: 'Transparent pricing in PKR before starting work. They cleaned my hybrid fan, balanced two weak cells, and my AC is freezing cold again.',
    date: '1 month ago',
  },
  {
    id: 't4',
    name: 'Saadullah Khan',
    vehicle: 'Range Rover Sport',
    service: 'Air Suspension & Ceramic Coating',
    rating: 5,
    quote: 'Finally a workshop in Islamabad that understands JLR Pathfinder diagnostics without guesswork. Highly recommended.',
    date: '2 months ago',
  },
];

export const FAQS: FaqItem[] = [
  {
    category: 'Workshop & Booking',
    q: 'Where is HyperTune Garage located and what are your timings?',
    a: 'Our Flagship Hub is located at Plot 14, Main Service Road, Sector O-9, Islamabad. We are open Saturday to Thursday from 10:00 AM to 10:00 PM (Friday Off). Our Rawalpindi Hub is coming soon.',
  },
  {
    category: 'Workshop & Booking',
    q: 'Do I need an appointment or can I walk in?',
    a: 'Walk-ins are welcome for quick diagnostics and oil changes, but we recommend booking online or via WhatsApp (+92 333 0177717) to reserve a dedicated bay for PPF, detailing, or major mechanical work.',
  },
  {
    category: 'PPF & Detailing',
    q: 'How long does a full-body PPF installation take?',
    a: 'A full-body TPU PPF installation takes 3 to 4 days, including decontamination, multi-stage paint correction, wrapped-edge installation, and 24-hour curing inspection.',
  },
  {
    category: 'Mechanical & Diagnostics',
    q: 'Do you use genuine OEM parts and fluids?',
    a: 'Yes. We source OEM parts and authentic fluids (Liqui Moly, Mobil 1, Toyota/Honda/BMW/Mercedes OEM) and show all replaced parts to the owner upon delivery.',
  },
  {
    category: 'Mechanical & Diagnostics',
    q: 'Is there a warranty on your services?',
    a: 'Yes—our TPU PPF carries a 7 to 10-year manufacturer warranty against yellowing/peeling, Ceramic Coatings carry 3 to 5-year durability guarantees, and mechanical rebuilds include workmanship warranty.',
  },
];
