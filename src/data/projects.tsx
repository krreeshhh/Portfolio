import { FaCss3 } from "react-icons/fa";
import { VscTerminalPowershell } from "react-icons/vsc";
import { SiHyprland } from "react-icons/si";

export type Project = {
  title: string,
  description: string,
  image?: string,
  liveLink?: string,
  sourceLink?: string,
  content: React.ReactNode,
  demoLink?: string,
  tags: {
    name: string,
    logo?: React.ReactNode
  }[]
}

export type UpcomingProject = {
  title: string,
  description: string,
  image?: string,
  link?: string,
  tags: {
    name: string,
    logo?: React.ReactNode
  }[]
}

const CSS = {
  name: 'CSS',
  logo: <FaCss3 size={18} />
}

const Hyprland = {
  name: 'Hyprland',
  logo: <SiHyprland size={18} />
}

const Terminal = {
  name: 'Shell',
  logo: <VscTerminalPowershell size={18} />
}


export const projects: Project[] = [
  {
    title: 'PigOS',
    description: "A reproducible Wayland desktop environment on Arch Linux with Hyprland, Quickshell, and Material You.",
    liveLink: 'https://pigos.go-live.me/',
    sourceLink: 'https://github.com/krreeshhh/PigOS',
    content: (
      <>
        <p>
          A reproducible Arch Linux Wayland desktop built with Lua-configured Hyprland, a custom Quickshell bar and launcher, dynamic Material You theming via Matugen, and helper daemons like Universal PiP.
        </p>
      </>
    ),
    image: '/Projects/pigos.webp',
    tags: [
      Terminal,
      CSS,
      Hyprland,
    ]
  }
]

export const upcomingProjects: UpcomingProject[] = []