// The look of the named cursor agents for the swarm opening.
export const NAMES = [
  'Kai', 'Mira', 'Juno', 'Odin', 'Nova', 'Iris', 'Leo', 'Zara', 'Finn', 'Luna',
  'Remy', 'Sol', 'Ivy', 'Tao', 'Uma', 'Rex', 'Wren', 'Ezra', 'Noor', 'Pip',
  'Rio', 'Sage', 'Yuki', 'Ash', 'Cleo', 'Dex', 'Echo', 'Milo', 'Nia', 'Otto',
];

export const COLORS = [
  '#14b8a6', // signature mint-teal (avatar)
  '#0071e3', // Apple accent blue
  '#2dd4bf', // bright mint (avatar highlights)
  '#06b6d4', // cyan (ambient glow)
  '#0d9488', // deep teal (avatar shadow)
  '#2997ff', // sky accent blue
  '#38bdf8', // ice cyan (icon)
  '#6366f1', // indigo (ambient glow)
  '#5eead4', // soft aqua
  '#0f766e', // ocean teal (icon)
];

export const ARROW =
  '<svg width="20" height="22" viewBox="0 0 20 22"><path d="M2 1.5v16.2l4.4-4 3 6.8 3-1.3-3-6.6h6.2z" fill="currentColor" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';

/** Dark or white text, whichever reads best on this tag colour. */
export const fgFor = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#0d0d12' : '#fff';
};
