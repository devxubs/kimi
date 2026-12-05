export const NAV_LINKS = [
  { label: "Driver", href: "/driver" },
  { label: "SEASON", href: "/season" },
  { label: "journal", href: "/journal" },
  { label: "next race", href: "/next-race" },
  { label: "store", href: "/store" },
];

export const SOCIALS = [
  { label: "inst", href: "https://instagram.com" },
  { label: "x", href: "https://x.com" },
  { label: "youtube", href: "https://youtube.com" },
];

export interface TimelineEntry {
  year: string;
  frame: "centre" | "side";
  align?: "left" | "right";
  lead?: string;
  rest?: string;
  copyWidth?: number;
  alt: string;
}

export const TIMELINE: TimelineEntry[] = [
  { year: "2012", frame: "centre", lead: "The first kart.", rest: "At six, Kimi discovered karting — turning a childhood curiosity into something of his own.", copyWidth: 228, alt: "Kimi in kart overalls in the paddock, aged six" },
  { year: "2015", frame: "side", align: "right", alt: "Kimi holding a karting trophy at sunset" },
  { year: "2019", frame: "centre", lead: "Finding his people.", rest: "Kimi joined the Mercedes Junior Programme, marking his first major step into professional motorsport.", copyWidth: 272, alt: "Kimi signing with the Mercedes junior team" },
  { year: "2021", frame: "side", align: "left", alt: "Kimi beside a single-seater in the garage" },
  { year: "2024", frame: "centre", lead: "The year everything changed.", rest: "Formula 2 brought Kimi closer to F1, while Mercedes confirmed him as their future race driver.", copyWidth: 278, alt: "Kimi walking the pit lane in Mercedes kit" },
  { year: "2025", frame: "side", align: "right", alt: "Kimi in the Mercedes garage" },
  { year: "2026", frame: "centre", lead: "From karts to f1.", rest: "Kimi is now racing at the highest level, with Bologna still his anchor — family, home and life beyond racing.", copyWidth: 284, alt: "The Mercedes-AMG F1 car on track" },
];

export const CALENDAR = [
  { round: "round 11", name: "austrian gp", date: "29 jun", x: 347, w: 100, marker: "p6" },
  { round: "round 12", name: "british gp", date: "12 jul", x: 511, w: 100, marker: "p4" },
  { round: "round 13", name: "belgian gp", date: "27 jul", x: 675, w: 100, marker: "live" },
  { round: "round 14", name: "hungarian gp", date: "03 aug", x: 839, w: 114, marker: "ring" },
  { round: "round 15", name: "dutch gp", date: "31 aug", x: 1017, w: 76, marker: "ring" },
] as const;

export const CALENDAR_LINKS = [
  { x: 416, w: 126 }, { x: 580, w: 128 }, { x: 743, w: 136 }, { x: 914, w: 124 },
];
