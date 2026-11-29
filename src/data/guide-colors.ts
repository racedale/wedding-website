export type GuideColor = {
  name: string;
  hex: string;
  use: string;
};

export const groundColors: GuideColor[] = [
  { name: "Ivory", hex: "#FBF7EF", use: "Page background" },
  { name: "Cream", hex: "#F6EEDF", use: "Alternating band" },
  { name: "Paper", hex: "#FFFDF8", use: "Cards & forms" },
  { name: "Ink", hex: "#3C4436", use: "Headings, body" },
  { name: "Ink soft", hex: "#666D5B", use: "Secondary copy" },
  { name: "Fern deep", hex: "#56705F", use: "Buttons, footer" },
];

export const accentColors: GuideColor[] = [
  { name: "Peach", hex: "#F6D3B4", use: "Warm fill" },
  { name: "Buttercup", hex: "#F7E08A", use: "Daffodil petals" },
  { name: "Coral", hex: "#E98C7B", use: "Punctuation" },
  { name: "Blossom", hex: "#F5C6D0", use: "Blush, selection" },
  { name: "Lilac", hex: "#CDBBE3", use: "Bookcloth" },
  { name: "Seaspray", hex: "#BFE0DC", use: "Cool accent" },
  { name: "Fern", hex: "#6E8E78", use: "Icons, focus" },
  { name: "Rose ink", hex: "#9A4F57", use: "Eyebrows, links" },
  { name: "Gold", hex: "#C9A45C", use: "Hairlines, gilt rule" },
];

export const daleColors: GuideColor[] = [
  { name: "Night slate", hex: "#171D29", use: "Page and navigation" },
  { name: "Blue charcoal", hex: "#202735", use: "Alternating bands" },
  { name: "Slate paper", hex: "#252E3D", use: "Cards and form surrounds" },
  { name: "Frost ink", hex: "#F4F2EF", use: "Headings and body" },
  { name: "Mist ink", hex: "#C5CEDC", use: "Secondary copy" },
  { name: "Crimson", hex: "#E8757F", use: "Links, eyebrows and focus" },
  { name: "Cardinal", hex: "#942C3D", use: "Selection and strong accents" },
  { name: "Wine", hex: "#43212B", use: "Tinted UI surfaces" },
  { name: "Pale fern", hex: "#A9CFC0", use: "Primary controls" },
];
