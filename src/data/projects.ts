export interface ProjectLink {
  label: string
  url: string
}

export const CATEGORIES = ['Government', 'Health', 'Commerce', 'Education', 'Real estate', 'Consumer'] as const
export type Category = (typeof CATEGORIES)[number]

export type MarkIcon = 'ticket' | 'bag' | 'dumbbell' | 'cap'

/** Shown beside the project name: the app logo, a two-colour wordmark, or an icon badge. */
export type Mark =
  | { kind: 'logo'; src: string; fit: 'cover' | 'contain'; bg?: string }
  | { kind: 'wordmark'; parts: { text: string; color: string }[]; bg: string }
  | { kind: 'icon'; icon: MarkIcon; bg: string; fg: string }

export interface Project {
  name: string
  categories: Category[]
  year?: string
  tags: string[]
  client?: string
  image: string
  mark: Mark
  summary: string
  links?: ProjectLink[]
}

const img = (file: string) => `${import.meta.env.BASE_URL}images/project/${file}`
const logo = (file: string) => `${import.meta.env.BASE_URL}images/logos/${file}`

// Featured work, shown in this order on the page.
export const projects: Project[] = [
  {
    name: 'MOBL Website',
    categories: ['Real estate'],
    year: '2026',
    tags: ['Next.js', 'TypeScript', 'Real estate'],
    client: 'Manha Odita Builders Limited · Codzen',
    image: img('mobl.jpg'),
    mark: { kind: 'logo', src: logo('mobl.png'), fit: 'cover' },
    summary:
      'Website for a Dhaka property developer: a filterable project catalogue with a page for each building, a team page, visit booking and a land-owner enquiry form.',
    links: [{ label: 'Website', url: 'https://moblbd.com' }],
  },
  {
    name: 'Prakolpo Landing Page',
    categories: ['Real estate'],
    year: '2026',
    tags: ['Next.js', 'Three.js', 'GSAP'],
    client: 'Prakolpo · Codzen',
    image: img('prakolpo-landing.jpg'),
    mark: { kind: 'logo', src: logo('prakolpo-wordmark.svg'), fit: 'cover', bg: '#0B0B0D' },
    summary:
      'Product site for the Prakolpo ERP, in Bangla and English. A 3D building goes up as you scroll, and demo requests go straight into the ERP as sales leads.',
    links: [{ label: 'Website', url: 'https://prakolpo.com' }],
  },
  {
    name: 'Prakolpo ERP',
    categories: ['Real estate'],
    year: '2026',
    tags: ['Next.js', '.NET', 'SaaS'],
    client: 'Prakolpo · Codzen',
    image: img('prakolpo-erp.jpg'),
    mark: { kind: 'logo', src: logo('prakolpo-mark.svg'), fit: 'contain', bg: '#FFFFFF' },
    summary:
      'Construction and real-estate ERP that follows a project from land to handover: budgets, daily site reports, purchasing, stock, sales and accounting on one set of numbers.',
    links: [{ label: 'Product site', url: 'https://prakolpo.com' }],
  },
  {
    name: 'Togumogu Parenting App',
    categories: ['Health', 'Commerce'],
    year: '2024',
    tags: ['Flutter', 'Health', 'E-commerce'],
    client: 'Togumogu Pvt Ltd',
    image: img('project-image01.jpg'),
    mark: { kind: 'wordmark', parts: [{ text: 'Togu', color: '#F7941D' }, { text: 'Mogu', color: '#5B7FC4' }], bg: '#FFFFFF' },
    summary:
      'Led the team behind a parenting super-app: growth tracker, baby-care shop, video doctor consultations, an AI-powered community and QR event check-in. Tuned performance for faster load times and smoother interactions.',
    links: [
      { label: 'App Store', url: 'https://apps.apple.com/in/app/togumogu-parenting-app/id1525998180' },
      { label: 'Google Play', url: 'https://play.google.com/store/apps/details?id=com.togumogu' },
    ],
  },
  {
    name: 'Smart Bhumipedia',
    categories: ['Government'],
    tags: ['Flutter', 'Government', 'AI'],
    client: 'Ministry of Land, Bangladesh',
    image: img('project-image10.jpg'),
    mark: { kind: 'logo', src: logo('bhumipedia.png'), fit: 'cover' },
    summary:
      'All land-related information in one app, with an AI-powered chatbot virtual advisor and an e-reader for land acts, rules and gazettes.',
  },
  {
    name: 'IDSDP — Mochta Citizen & Office',
    categories: ['Government'],
    year: '2022–23',
    tags: ['Flutter', 'Government', 'Platform'],
    client: 'Ministry of Chittagong Hill Tracts Affairs · Dream71',
    image: img('project-image09.jpg'),
    mark: { kind: 'logo', src: logo('idsdp.png'), fit: 'contain', bg: '#0D7183' },
    summary:
      'Citizen and office apps for an integrated digital service platform: authentication, dashboards, schemes, scholarships, vendor enlistment, job applications and a custom admin.',
    links: [
      { label: 'Citizen app', url: 'https://play.google.com/store/apps/details?id=com.service.mochta' },
      { label: 'Office app', url: 'https://play.google.com/store/apps/details?id=com.mochta.admin.mochta_admin' },
    ],
  },
  {
    name: 'SSK Survey — Rural & Urban',
    categories: ['Government', 'Health'],
    year: '2022–23',
    tags: ['Flutter', 'Government', 'Health'],
    client: 'Shasthyo Surokhsha Karmasuchi · Dream71',
    image: img('project-image08.jpg'),
    mark: { kind: 'logo', src: logo('ssk.png'), fit: 'cover' },
    summary:
      'Field data-collection apps for a national health programme, with dynamic forms, validation, offline data caching and employee tracking.',
    links: [
      { label: 'Rural app', url: 'https://play.google.com/store/apps/details?id=bd.gov.ssk.survey.ssksurveyrural' },
      { label: 'Urban app', url: 'https://play.google.com/store/apps/details?id=bd.gov.ssk.survey.ssksurveyurban' },
    ],
  },
  {
    name: 'CDSP Krishi',
    categories: ['Government', 'Education'],
    year: '2022–23',
    tags: ['Flutter', 'Agriculture', 'LMS'],
    client: 'Char Development and Settlement Project · Dream71',
    image: img('project-image06.jpg'),
    mark: { kind: 'logo', src: logo('cdsp.png'), fit: 'contain', bg: '#FFFFFF' },
    summary:
      'Agriculture app for farmers: market prices, news, video tutorials and crop-problem counselling via audio, image and video uploads.',
    links: [{ label: 'Google Play', url: 'https://play.google.com/store/apps/details?id=bd.org.cdsp.cdsp_krishi' }],
  },
  {
    name: 'RuBIMS',
    categories: ['Government'],
    year: '2022–23',
    tags: ['Flutter', 'Government', 'Infrastructure'],
    client: 'LGED · Dream71',
    image: img('project-image13.jpg'),
    mark: { kind: 'logo', src: logo('rubims.png'), fit: 'cover' },
    summary:
      'Inspection app for supervisors to record the health condition and inventory of bridges and culverts, with defect photos and ratings.',
    links: [{ label: 'Google Play', url: 'https://play.google.com/store/apps/details?id=bd.gov.lged.rubims&hl=en&gl=US' }],
  },
  {
    name: 'Event Management App',
    categories: ['Consumer'],
    tags: ['Flutter', 'Events', 'Real-time'],
    image: img('project-image11.jpg'),
    mark: { kind: 'icon', icon: 'ticket', bg: '#141414', fg: '#C8F169' },
    summary: 'Event discovery and ticket booking with a map view, bill splitting between friends and WebSocket chat.',
  },
  {
    name: 'Food Delivery App',
    categories: ['Commerce'],
    tags: ['Flutter', 'Food', 'Payments'],
    image: img('project-image02.jpg'),
    mark: { kind: 'logo', src: logo('madefork.png'), fit: 'contain', bg: '#257572' },
    summary:
      'Restaurant discovery, real-time order tracking, multiple payment options, reordering, address management and delivery scheduling.',
  },
  {
    name: 'Arabic Food Ordering App',
    categories: ['Commerce'],
    tags: ['Flutter', 'Food', 'RTL'],
    image: img('project-image05.jpg'),
    mark: { kind: 'logo', src: logo('arabic.png'), fit: 'contain', bg: '#FFFFFF' },
    summary:
      'Right-to-left food ordering app with cuisines, trending recipes, item variations and add-ons, checkout and customer support.',
  },
  {
    name: 'Fitness & Yoga App',
    categories: ['Health'],
    tags: ['Flutter', 'Health', 'Fitness'],
    image: img('project-image07.jpg'),
    mark: { kind: 'icon', icon: 'dumbbell', bg: '#C49A86', fg: '#FFFFFF' },
    summary: 'Workout classes and progress tracking, with timers and reminders, nutrition and meal plans, and gamification.',
  },
  {
    name: 'E-Learning Platform',
    categories: ['Education'],
    tags: ['Flutter', 'Education', 'LMS'],
    image: img('project-image12.jpg'),
    mark: { kind: 'icon', icon: 'cap', bg: '#F08A4B', fg: '#FFFFFF' },
    summary: 'Multilingual language-learning app with video and audio lessons, course levels, offline downloads and an e-reader.',
  },
]
