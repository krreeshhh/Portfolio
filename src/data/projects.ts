import { LLMS_TXT } from "./llms";

export interface ProjectItem {
  slug: string;
  name: string;
  description: string;
  url: string;
  repo?: string;
  stars?: number;
  accent?: string;
  bgClass?: string;
  mark?: string;
  monogram?: string;
  previews: string[];
  featured?: boolean;
}

export const PROJECTS: ProjectItem[] = [
  {
    slug: "pigos",
    name: "PigOS",
    description:
      "A reproducible Wayland desktop environment on Arch Linux with Hyprland, Quickshell, and Material You.",
    url: "https://pigos.go-live.me/",
    repo: "https://github.com/krreeshhh/PigOS",
    accent: "#737373",
    monogram: "PigOS",
    previews: ["/assets/projects/pigos/landing.webp"],
    featured: true,
  },
];

export const FEATURED_PROJECTS = PROJECTS.filter((p) => p.featured);

export const LLMS_TEXT = LLMS_TXT;
