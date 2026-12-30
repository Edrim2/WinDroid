/** Biblioteca de ícones SVG do WinDroid — traço consistente, 24×24, sem emoji. */
const PATHS = {
  logo: `<rect x="3" y="3" width="18" height="18" rx="4.5" fill="url(#wd-grad)"/><path d="M7 15V8h4v7H7Zm6-7h4v3h-4V8Zm0 5h4v4h-4v-4ZM7 17h4v1.5H8.5A1.5 1.5 0 0 1 7 17v0Z" fill="#fff" opacity=".94"/><path d="M6 19.5c3-1.5 5-1.5 7 0s4 1.5 5 0" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".8"/>`,
  folder: `<path d="M3 7a2 2 0 0 1 2-2h4.6l2 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" fill="var(--icon-fill, rgba(255,190,80,.28))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M3 10h18" stroke="currentColor" stroke-width="1.4" opacity=".65"/>`,
  "folder-open": `<path d="M3 8a2 2 0 0 1 2-2h4.5l2 2H19a2 2 0 0 1 2 2v1H3V8Z" fill="var(--icon-fill, rgba(255,190,80,.3))" stroke="currentColor" stroke-width="1.7"/><path d="M3 11h18l-2 7a2 2 0 0 1-2 1.5H5a2 2 0 0 1-2-1.5v-7Z" fill="var(--icon-fill, rgba(255,190,80,.18))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>`,
  "folder-plus": `<path d="M3 7a2 2 0 0 1 2-2h4.6l2 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" fill="var(--icon-fill, rgba(255,190,80,.22))" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v6m-3-3h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  file: `<path d="M6 3h8l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" fill="var(--icon-fill, rgba(140,170,255,.2))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 3v4h4" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 12h8M8 16h6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`,
  "file-plus": `<path d="M6 3h8l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" fill="var(--icon-fill, rgba(140,170,255,.2))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 3v4h4M12 12v6m-3-3h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  text: `<rect x="4" y="3" width="16" height="18" rx="2" fill="var(--icon-fill, rgba(120,190,255,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M8 8h8M8 12h8M8 16h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  calc: `<rect x="4" y="3" width="16" height="18" rx="2.5" fill="var(--icon-fill, rgba(110,220,190,.18))" stroke="currentColor" stroke-width="1.7"/><rect x="7" y="6" width="10" height="4" rx="1" fill="currentColor" opacity=".24"/><path d="M8 14h1m3 0h1m3 0h0m-8 4h1m3 0h1m3 0h0" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
  paint: `<path d="M4 4h16v12H9l-3 4v-4H4V4Z" fill="var(--icon-fill, rgba(255,130,120,.2))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 10c2-3 4-3 6-1s3 1 4-1" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="9" cy="8" r="1.2" fill="currentColor"/>`,
  image: `<rect x="3" y="4" width="18" height="16" rx="2.5" fill="var(--icon-fill, rgba(160,130,255,.2))" stroke="currentColor" stroke-width="1.7"/><circle cx="8.5" cy="9.5" r="1.6" fill="currentColor" opacity=".75"/><path d="M4 17l5-5 3.5 3.5 3-3 4.5 4.5" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/>`,
  music: `<circle cx="12" cy="12" r="9" fill="var(--icon-fill, rgba(255,120,190,.2))" stroke="currentColor" stroke-width="1.7"/><path d="M10 8.5v7l6-3.5-6-3.5Z" fill="currentColor"/>`,
  clock: `<circle cx="12" cy="12" r="9" fill="var(--icon-fill, rgba(100,140,255,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M12 7v5.5l3.5 2" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  calendar: `<rect x="3" y="5" width="18" height="16" rx="2.5" fill="var(--icon-fill, rgba(120,190,255,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><rect x="7" y="13" width="3" height="3" rx=".6" fill="currentColor" opacity=".75"/><rect x="13" y="13" width="3" height="3" rx=".6" fill="currentColor" opacity=".4"/>`,
  terminal: `<rect x="3" y="4" width="18" height="16" rx="2.5" fill="var(--icon-fill, rgba(40,50,70,.6))" stroke="currentColor" stroke-width="1.7"/><path d="m7 9 3 3-3 3m5 0h5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  tasks: `<rect x="3" y="4" width="18" height="16" rx="2.5" fill="var(--icon-fill, rgba(90,200,255,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M6 13l3-3 3 2.5 3-5 3 3.5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  settings: `<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.8v2.6M12 18.6v2.6M4.5 4.5l1.9 1.9m11.2 11.2 1.9 1.9M2.8 12h2.6m13.2 0h2.6M4.5 19.5l1.9-1.9M17.6 6.4l1.9-1.9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  trash: `<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13" fill="var(--icon-fill, rgba(255,90,110,.18))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 11v6m4-6v6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  computer: `<rect x="3" y="4" width="18" height="13" rx="2" fill="var(--icon-fill, rgba(100,140,255,.2))" stroke="currentColor" stroke-width="1.7"/><path d="M9 20h6m-3-3v3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M6 8h6M6 11h4" stroke="currentColor" stroke-width="1.3" opacity=".7" stroke-linecap="round"/>`,
  search: `<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15.5 15.5 4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  power: `<path d="M12 3v9" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
  lock: `<rect x="5" y="10" width="14" height="11" rx="2.5" fill="var(--icon-fill, rgba(255,210,90,.2))" stroke="currentColor" stroke-width="1.7"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.7"/>`,
  restart: `<path d="M20 11a8 8 0 1 0-2.2 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M20 5v6h-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  sun: `<circle cx="12" cy="12" r="4" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6m11 11 1.6 1.6M2.5 12h2.2m14.6 0h2.2M4.9 19.1l1.6-1.6m11-11 1.6-1.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  moon: `<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" fill="var(--icon-fill, rgba(140,170,255,.22))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>`,
  plus: `<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
  copy: `<rect x="8" y="8" width="12" height="12" rx="2" fill="var(--icon-fill, rgba(140,170,255,.16))" stroke="currentColor" stroke-width="1.7"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.7"/>`,
  paste: `<rect x="5" y="5" width="14" height="16" rx="2" fill="var(--icon-fill, rgba(140,170,255,.16))" stroke="currentColor" stroke-width="1.7"/><rect x="9" y="3" width="6" height="4" rx="1" stroke="currentColor" stroke-width="1.6"/><path d="M9 12h6M9 16h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  rename: `<path d="M4 20h4l10-10-4-4L4 16v4Z" fill="var(--icon-fill, rgba(255,200,90,.2))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m13 6 4 4" stroke="currentColor" stroke-width="1.7"/>`,
  delete: `<path d="M5 7h14M9 7V5h6v2M7 7l1 12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2l1-12" fill="var(--icon-fill, rgba(255,90,110,.2))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m10 11 4 6m0-6-4 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  properties: `<circle cx="12" cy="12" r="9" fill="var(--icon-fill, rgba(100,140,255,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="8" r="1.1" fill="currentColor"/>`,
  grid: `<rect x="4" y="4" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.7"/><rect x="13" y="4" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.7"/><rect x="4" y="13" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.7"/><rect x="13" y="13" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.7"/>`,
  list: `<path d="M8 6h12M8 12h12M8 18h12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/>`,
  close: `<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
  minimize: `<path d="M5 12h14" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
  maximize: `<rect x="5" y="5" width="14" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
  restore: `<rect x="7" y="4" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M5 8v11a1 1 0 0 0 1 1h11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  volume: `<path d="M4 9h4l5-4v14l-5-4H4V9Z" fill="var(--icon-fill, rgba(100,180,255,.2))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M16.5 9a4 4 0 0 1 0 6m2.5-8.5a7 7 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  brightness: `<circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.8"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8m10.6 10.6 1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8m10.6-10.6 1.8-1.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  bell: `<path d="M6 17h12l-1.5-2v-4a4.5 4.5 0 0 0-9 0v4L6 17Z" fill="var(--icon-fill, rgba(255,190,80,.2))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  play: `<path d="M8 5.5v13l10-6.5-10-6.5Z" fill="currentColor"/>`,
  pause: `<rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor"/><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor"/>`,
  stop: `<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>`,
  save: `<path d="M5 4h11l3 3v13H5V4Z" fill="var(--icon-fill, rgba(120,190,255,.18))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 4v6h8V4M8 20v-6h8v6" stroke="currentColor" stroke-width="1.5"/>`,
  undo: `<path d="M9 7 5 11l4 4M5 11h9a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  redo: `<path d="m15 7 4 4-4 4m4-4h-9a5 5 0 0 0 0 10h2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  "zoom-in": `<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15.5 15.5 4.5 4.5M10.5 8v5m-2.5-2.5h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  "zoom-out": `<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15.5 15.5 4.5 4.5M8 10.5h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  user: `<circle cx="12" cy="8" r="4" fill="var(--icon-fill, rgba(100,140,255,.2))" stroke="currentColor" stroke-width="1.7"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  info: `<circle cx="12" cy="12" r="9" fill="var(--icon-fill, rgba(100,140,255,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="8" r="1.1" fill="currentColor"/>`,
  check: `<path d="m5 12.5 4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  "arrow-left": `<path d="M19 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  "arrow-right": `<path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  "arrow-up": `<path d="M12 19V5m-6 6 6-6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  refresh: `<path d="M20 11a8 8 0 1 0-1.8 5.4M20 4v7h-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  download: `<path d="M12 4v11m-4-4 4 4 4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  upload: `<path d="M12 20V9m-4 4 4-4 4 4M5 5h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  game: `<rect x="3" y="7" width="18" height="11" rx="5" fill="var(--icon-fill, rgba(150,110,255,.2))" stroke="currentColor" stroke-width="1.7"/><path d="M8 12h4m-2-2v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="15.5" cy="11" r="1.1" fill="currentColor"/><circle cx="17.8" cy="13.5" r="1.1" fill="currentColor"/>`,
  chip: `<rect x="6" y="6" width="12" height="12" rx="2" fill="var(--icon-fill, rgba(100,220,190,.2))" stroke="currentColor" stroke-width="1.7"/><rect x="9.5" y="9.5" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.4"/><path d="M9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  "chevron-right": `<path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  "chevron-down": `<path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  palette: `<path d="M12 3a9 9 0 1 0 0 18h1.4a2 2 0 0 0 1.4-3.4 1.8 1.8 0 0 1 1.3-3H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z" fill="var(--icon-fill, rgba(255,150,180,.18))" stroke="currentColor" stroke-width="1.7"/><circle cx="8" cy="10" r="1.2" fill="currentColor"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/><circle cx="16" cy="10" r="1.2" fill="currentColor"/>`,
  alarm: `<circle cx="12" cy="13" r="7.5" fill="var(--icon-fill, rgba(100,140,255,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M12 9v4l2.5 1.5M5 4 3 6m16-2 2 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  timer: `<circle cx="12" cy="14" r="7" fill="var(--icon-fill, rgba(255,180,80,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M12 14V10m-2-6h4M18 6l1.5-1.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  stopwatch: `<circle cx="12" cy="13" r="7.5" fill="var(--icon-fill, rgba(80,220,180,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M12 13V9m-2-5h4M12 13l3 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  keyboard: `<rect x="2.5" y="6" width="19" height="12" rx="2" fill="var(--icon-fill, rgba(120,160,255,.16))" stroke="currentColor" stroke-width="1.7"/><path d="M6 10h1m3 0h1m3 0h1m3 0h1M6 14h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  cpu: `<rect x="5" y="5" width="14" height="14" rx="2" fill="var(--icon-fill, rgba(100,220,190,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  monitor: `<rect x="3" y="4" width="18" height="13" rx="2" fill="var(--icon-fill, rgba(100,140,255,.18))" stroke="currentColor" stroke-width="1.7"/><path d="M9 20h6m-3-3v3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  "app-grid": `<rect x="3.5" y="3.5" width="7" height="7" rx="1.6" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6" stroke="currentColor" stroke-width="1.7"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6" stroke="currentColor" stroke-width="1.7"/>`,
  pin: `<path d="m9 3 6 6-2 2 1 6-4-4-4 4 1-6-2-2 6-6" fill="var(--icon-fill, rgba(255,190,80,.2))" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
  move: `<path d="M12 3v18M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4M8 7l4-4 4 4m-8 10 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  sparkles: `<path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Zm6.5 11 .8 2.2L21.5 17l-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2ZM5 14l.7 1.8L7.5 16.5l-1.8.7L5 19l-.7-1.8-1.8-.7 1.8-.7L5 14Z" fill="var(--icon-fill, rgba(255,210,100,.28))" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>`,
  globe: `<circle cx="12" cy="12" r="9" fill="var(--icon-fill, rgba(100,180,255,.18))" stroke="currentColor" stroke-width="1.7"/><ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".75"/><path d="M3.2 9h17.6M3.2 15h17.6" stroke="currentColor" stroke-width="1.5" opacity=".75"/>`,
  home: `<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-8Z" fill="var(--icon-fill, rgba(255,190,80,.2))" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>`,
  star: `<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" fill="var(--icon-fill, rgba(255,210,90,.18))" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>`,
  external: `<path d="M14 4h6v6M20 4 11 13M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
};

/** Retorna o SVG de um ícone. size em px; title opcional para acessibilidade. */
export function icon(name, size = 24, { title = "", fill = "" } = {}) {
  const body = PATHS[name] ?? PATHS.file;
  const grad = body.includes("url(#wd-grad)")
    ? `<defs><linearGradient id="wd-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6478ff"/><stop offset="1" stop-color="#38d6c4"/></linearGradient></defs>`
    : "";
  const label = title ? `<title>${escapeHtml(title)}</title>` : "";
  return `<span class="wd-icon" style="${fill ? `--icon-fill:${fill}` : ""}" aria-hidden="${title ? "false" : "true"}">` +
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${grad}${label}${body}</svg></span>`;
}

export function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

export const ICON_NAMES = Object.keys(PATHS);
