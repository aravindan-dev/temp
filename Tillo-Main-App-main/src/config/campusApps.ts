export interface CampusAppConfig {
  id: string;
  name: string;
  fullName: string;
  badge?: string;
  badgeColor?: string;
  categoryBadge: string;
  subtitle: string;
  url: string;
  urlLabel: string;
  highlights: string[];
  isInApp?: boolean;
}

const env = import.meta.env ?? {};

export const CAMPUS_APPS: CampusAppConfig[] = [
  {
    id: 'food',
    name: 'Food',
    fullName: 'Canteen Ordering',
    categoryBadge: 'Campus Dining',
    subtitle: 'Browse campus stalls, customize your meal, and pick it up fresh without waiting in line.',
    url: env.VITE_CANTEEN_URL || 'https://canteen.rit-services.in',
    urlLabel: 'RIT ONE Canteen Ordering',
    highlights: [
      'Instant order tokens & QR pickup pass',
      'Live menu availability across campus stalls',
      'Pay via RITZ wallet, UPI, or cards',
    ],
    isInApp: true,
  },
  {
    id: 'smartprint',
    name: 'Smart Print',
    fullName: 'SmartPrint Campus Kiosk',
    badge: '15 mins',
    badgeColor: '#0070f3',
    categoryBadge: 'Campus Printing',
    subtitle: 'Autonomous self-service document printing kiosks across campus. Upload PDFs or docs, pay online, and print instantly.',
    url: env.VITE_SMARTPRINT_URL || 'https://smartprint.rit-services.in',
    urlLabel: 'smartprint.rit-services.in',
    highlights: [
      'Upload PDF, DOC, or images from any device',
      'Instant UPI & digital payment checkout',
      'Collect prints using a PIN or QR at the kiosk',
    ],
  },
  {
    id: 'gatepass',
    name: 'Gate Pass',
    fullName: 'RIT Digital Gate Pass',
    badge: 'e-Pass',
    badgeColor: '#7c3aed',
    categoryBadge: 'Campus Clearance',
    subtitle: 'Digital student outpass, entry authorization, and gate clearance verification portal.',
    url: env.VITE_GATEPASS_URL || 'https://www.ritchennai.org',
    urlLabel: env.VITE_GATEPASS_URL ? 'Gate Pass Portal' : 'ritchennai.org (Campus Portal)',
    highlights: [
      'Digital e-Pass request & approval status',
      'QR verification at campus security gates',
      'Unified student clearance records',
    ],
  },
  {
    id: 'complix',
    name: 'Complix',
    fullName: 'Complix Campus Care',
    badge: '24/7',
    badgeColor: '#ea580c',
    categoryBadge: 'Campus Services',
    subtitle: '24/7 campus maintenance, grievance redressal, and facility complaint resolution portal.',
    url: env.VITE_COMPLIX_URL || 'https://www.ritchennai.org',
    urlLabel: env.VITE_COMPLIX_URL ? 'Complix Portal' : 'ritchennai.org (Campus Services)',
    highlights: [
      'Submit classroom, lab, or hostel requests',
      'Track resolution status in real time',
      'Direct routing to campus maintenance teams',
    ],
  },
  {
    id: 'bustracker',
    name: 'Bus Tracker',
    fullName: 'RIT Transport & Bus Tracker',
    badge: '● Live',
    badgeColor: '#059669',
    categoryBadge: 'Campus Transport',
    subtitle: 'College bus routes, boarding stops, and live transport schedules across Chennai.',
    url: env.VITE_BUSTRACKER_URL || 'https://www.rittransport.com',
    urlLabel: 'rittransport.com',
    highlights: [
      'Complete Chennai bus route directory',
      'Morning & evening schedule timings',
      'Official RIT fleet & transport updates',
    ],
  },
  {
    id: 'vcconnect',
    name: 'VC Connect',
    fullName: 'RIT VC Connect',
    badge: 'Direct',
    badgeColor: '#4f46e5',
    categoryBadge: 'Leadership Connect',
    subtitle: 'Direct communication channel connecting students with campus leadership and institutional updates.',
    url: env.VITE_VCCONNECT_URL || 'https://www.ritchennai.org',
    urlLabel: env.VITE_VCCONNECT_URL ? 'VC Connect Portal' : 'ritchennai.org (Official Portal)',
    highlights: [
      'Direct student-leadership communication',
      'Campus circulars & official updates',
      'Feedback & institutional initiatives',
    ],
  },
  {
    id: 'freshershub',
    name: 'Freshers Hub',
    fullName: 'RIT Freshers Hub',
    badge: 'Guide',
    badgeColor: '#e11d48',
    categoryBadge: 'Student Portal',
    subtitle: 'All-in-one student portal featuring notes, PYQs, AI assistant, campus map, bus routes, and faculty directory.',
    url: env.VITE_FRESHERSHUB_URL || 'https://www.rit-services.in',
    urlLabel: 'www.rit-services.in',
    highlights: [
      'Study notes, PYQs & AI academic assistant',
      'Interactive campus map & bus routes',
      'Faculty directory, events & student clubs',
    ],
  },
];

export const getCampusApp = (moduleId: string): CampusAppConfig | undefined =>
  CAMPUS_APPS.find((app) => app.id === moduleId);
