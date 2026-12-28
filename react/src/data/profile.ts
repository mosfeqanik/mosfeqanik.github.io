export interface TimelineItem {
  years: string
  title: string
  company: string
  link?: string
}

export interface Stat {
  value: string
  label: string
}

export interface Service {
  title: string
  text: string
}

export interface SocialLink {
  label: string
  url: string
}

export const profile = {
  name: 'Md Mosfeq Anik',
  role: 'Software Engineer III at Codzen · Dhaka',
  email: 'mosfeqanik@icloud.com',
  avatar: `${import.meta.env.BASE_URL}images/avatar.jpg`,
  resumeUrl: 'https://drive.google.com/file/d/1zH4tzIYXsvXGHMS_Z_7SJdC9Y4bsr87p/view?usp=sharing',
  formspreeUrl: 'https://formspree.io/f/meqylgqa',
  lead:
    'I’m a Flutter developer who leads teams from first idea to final launch: clear plans, code reviews, steady releases and honest updates for clients along the way. Currently at Codzen, previously leading the team at Togumogu.',
  statement: 'Great products aren’t just coded. They’re crafted through empathy, innovation and precision.',
  bio: [
    'I’m a Senior Software Engineer, currently Software Engineer III at Codzen, with 5+ years of experience across Flutter, Android and iOS. I’ve helped 18+ organizations ship scalable, high-performing products, from national health and land-information platforms in Bangladesh to a parenting super-app used by families every day.',
    'I care about clean architecture (MVC & MVVM), solid state management and apps that stay fast as they grow. Beyond mobile, I’m growing into backend development with Java Spring, so I can own solutions from end to end.',
  ],
  skills: ['Flutter', 'Dart', 'Android', 'iOS', 'REST APIs', 'State management', 'MVVM', 'Offline-first', 'Git', 'Java Spring'],
  freelance: [
    { label: 'Upwork', url: 'https://www.upwork.com/freelancers/~01fd06f2ada89be11d' },
    { label: 'Fiverr', url: 'https://www.fiverr.com/mosfeqanik_' },
  ] satisfies SocialLink[],
}

export const stats: Stat[] = [
  { value: '5+', label: 'Years building and leading' },
  { value: '14+', label: 'Projects delivered' },
  { value: '18+', label: 'Clients & organizations served' },
  { value: '100K+', label: 'Users reached' },
]

export const services: Service[] = [
  { title: 'Mobile app development', text: 'Cross-platform Flutter apps for Android and iOS, from first screens to store release.' },
  { title: 'Government & enterprise apps', text: 'Field data collection, surveys, dashboards and offline caching that work in the real world.' },
  { title: 'Performance & maintenance', text: 'Faster load times, smoother interactions and regular, reliable updates to live apps.' },
]

export const jobs: TimelineItem[] = [
  { years: 'Present', title: 'Software Engineer III', company: 'Codzen' },
  { years: '2024', title: 'Sr. Software Engineer', company: 'Togumogu Pvt Ltd' },
  { years: '2022 — 23', title: 'Software Engineer', company: 'Dream71 Bangladesh' },
  { years: '2021 — 22', title: 'Mobile Application Developer', company: 'Pondit' },
  { years: '2020 — 21', title: 'Software Engineer', company: 'genXmultiplexer' },
  { years: '2020', title: 'Frontend Developer', company: 'Wizard Technology Bangladesh' },
  { years: '2018 — 19', title: 'Intern (FTFL, LICT)', company: 'naztech Inc' },
]

export const education: TimelineItem[] = [
  {
    years: '2021',
    title: 'Certified Flutter Mobile App Developer',
    company: 'Pondit',
    link: 'https://drive.google.com/file/d/1stHImphFSgC0nDg7ZzsV8lgXCUq5i-bH/view?usp=sharing',
  },
  { years: '2018', title: 'B.Sc. in Computer Science & Engineering', company: 'Daffodil International University' },
  { years: '2013', title: 'Higher School Certificate (Science)', company: 'BCIC College' },
]

export const socials: SocialLink[] = [
  { label: 'LinkedIn', url: 'https://www.linkedin.com/in/mosfeqanik/' },
  { label: 'GitHub', url: 'https://github.com/mosfeqanik' },
  { label: 'YouTube', url: 'https://www.youtube.com/@mosfeqanik' },
  { label: 'Facebook', url: 'https://www.facebook.com/mosfeqanik' },
  { label: 'Instagram', url: 'https://www.instagram.com/mosfeqanik/' },
  { label: 'X', url: 'https://x.com/Mosfeqanik_' },
]
