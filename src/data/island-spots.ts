export interface ProjectSection {
  title: string;
  paragraphs: string[];
}

export interface ProjectDesign {
  accentColor: string;
  accentName: string;
  palette: string[];
  headerFont: string;
  bodyFont: string;
}

export interface Project {
  slug: string;
  title: string;
  description: string;
  category: string;
  year: string;
  status: string;
  role: string;
  href?: string;
  github?: string;
  image?: string;
  logo?: string;
  brand?: string;
  mark?: string;
  shots?: string[];
  color: string;
  techStack: string[];
  sections: ProjectSection[];
  design?: ProjectDesign;
}

export const PROJECTS: Project[] = [
  {
    slug: 'pigos',
    title: 'PigOS',
    description:
      'A reproducible Arch Linux Wayland desktop built with Lua-configured Hyprland, a custom Quickshell bar and launcher, dynamic Material You theming via Matugen, and helper daemons like Universal PiP.',
    category: 'System',
    year: '2026',
    status: 'Live',
    role: 'Creator',
    href: 'https://pigos.go-live.me/',
    github: 'https://github.com/krreeshhh/PigOS',
    image: '/assets/projects/pigos/landing.webp',
    color: '#10b981',
    techStack: ['Arch Linux', 'Hyprland', 'Quickshell'],
    sections: [],
  },
];

export const SITE_PROFILE = {
  name: 'Krishna Prasath',
  role: 'Developer',
  handle: 'krreeshhh',
  email: 'krishnaprasath.7x@gmail.com',
  siteUrl: 'https://krish.is-cool.dev',
  copyrightYear: 2026,
  about: {
    bio: [
      "18 • Frontend, backend, cloud, automation - if it runs, I'll probably build it.",
      'Where logic codes with imagination — this is my playground.',
    ],
  },
  socials: {
    github: {
      url: 'https://github.com/krreeshhh',
      handle: 'krreeshhh',
    },
    linkedin: {
      url: 'https://www.linkedin.com/in/krishnaprasath-r/',
      handle: 'krishnaprasath-r',
    },
    telegram: {
      url: 'https://krreeshhh.t.me/',
      handle: '@krreeshhh',
    },
    peerlist: {
      url: 'https://peerlist.io/krishnaprasath',
      handle: 'krishnaprasath',
    },
    instagram: {
      url: 'https://www.instagram.com/krreeshhh/',
      handle: '@krreeshhh',
    },
  },
} as const;

export interface SpotLink {
  label: string;
  href: string;
}

export interface Spot {
  key: string;
  title: string;
  kicker: string;
  body: readonly string[];
  tags?: readonly string[];
  links?: readonly SpotLink[];
}

export const ABOUT_SPOT: Spot = {
  key: 'about',
  title: 'Krishna Prasath',
  kicker: 'The home base',
  body: SITE_PROFILE.about.bio,
  tags: ['Frontend', 'Backend', 'Cloud', 'Automation'],
};

export const CONTACT_SPOT: Spot = {
  key: 'contact',
  title: 'Get in Touch',
  kicker: 'The far shore',
  body: [
    'Want to chat? Reach out via email (krishnaprasath.7x@gmail.com), Telegram, or LinkedIn.',
  ],
  links: [
    { label: 'Email', href: `mailto:${SITE_PROFILE.email}` },
    { label: 'Telegram', href: SITE_PROFILE.socials.telegram.url },
    { label: 'GitHub', href: SITE_PROFILE.socials.github.url },
    { label: 'LinkedIn', href: SITE_PROFILE.socials.linkedin.url },
  ],
};

export const ISLAND_SPOTS: Spot[] = [
  ABOUT_SPOT,
  ...PROJECTS.slice(0, 4).map((project, index): Spot => {
    const links: SpotLink[] = [];
    if (project.href) links.push({ label: 'Live', href: project.href });
    if (project.github) links.push({ label: 'Source code', href: project.github });
    return {
      key: `project-${project.slug}`,
      title: project.title,
      kicker: `Project 0${index + 1}`,
      body: [project.description],
      tags: project.techStack,
      links,
    };
  }),
  CONTACT_SPOT,
];
