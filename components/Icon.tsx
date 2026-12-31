/** Demavio icon set: rounded line icons with a translucent "glass" layer (class t). */
const paths = {
  // services
  web: <><rect className="t" x="3" y="4.500" width="18" height="15" rx="3.500" /><path d="M3 9h18M6.200 6.800h.01M8.700 6.800h.01m1.300 5.200-2 2.200 2 2.200m4-4.400 2 2.200-2 2.200" /></>,
  mobile: <><rect className="t" x="6.500" y="2.500" width="11" height="19" rx="3" /><path d="M10.500 5h3m-3.700 8.200 1.700 1.700 3-3.400" /></>,
  backend: <><path className="t" d="M4.500 6.500v11c0 1.700 3.300 3 7.500 3s7.500-1.300 7.500-3v-11" /><ellipse cx="12" cy="6.500" rx="7.500" ry="3" /><path d="M4.500 12c0 1.700 3.300 3 7.500 3s7.500-1.300 7.500-3" /></>,
  design: <><path className="t" d="m12 3 5.500 8.500L14.500 17h-5l-3-5.500Z" /><path d="M12 3v7.500M8.500 20.500h7" /><circle cx="12" cy="12" r="1.500" /></>,
  cloud: <><path className="t" d="M7.500 18.500a4.500 4.500 0 0 1-.6-8.960 5.500 5.500 0 0 1 10.600 1.060 4 4 0 0 1 0 7.900Z" /><path d="M12 16v-4.500m-2 1.700 2-2 2 2" /></>,
  audit: <><path className="t" stroke="none" d="M4 5.500a2 2 0 0 1 2-2h9l4 4v5l-7 8H6a2 2 0 0 1-2-2Z" /><path d="M19 11V7.500l-4-4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5" /><path d="M8 9h6M8 13h2.500" /><circle cx="16" cy="16" r="3.500" /><path d="m18.600 18.600 2.400 2.400" /></>,
  customization: <><rect className="t" x="3.500" y="3.500" width="17" height="17" rx="4.500" /><path d="M7 9h4m4 0h2M7 15h2m4 0h4" /><circle cx="13" cy="9" r="1.900" /><circle cx="11" cy="15" r="1.900" /></>,
  maintenance: <><path className="t" d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="13" width="4.500" height="6" rx="2" /><rect x="16.500" y="13" width="4.500" height="6" rx="2" /><path d="M19 19c0 1.500-2 2.300-5 2.300" /></>,
  // process
  understand: <><path className="t" d="M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-6l-4.500 3.500V17A3 3 0 0 1 4 14Z" /><path d="M10 8.800a2 2 0 1 1 2.700 1.900c-.5.200-.7.500-.7 1M12 13.700h.01" /></>,
  blueprint: <><rect className="t" x="3.500" y="4" width="17" height="16" rx="3" /><path d="M3.500 9h17M10 9v11M13.500 13h4M13.500 16.300h2.500" /></>,
  iterate: <><circle className="t" cx="12" cy="12" r="4" /><path d="M20 11a8 8 0 0 0-14.500-3.500L4 9.500M4 5v4.500h4.500M4 13a8 8 0 0 0 14.500 3.500l1.500-2M20 19v-4.500h-4.500" /></>,
  test: <><path className="t" d="m12 3 7.500 2.800v5.700c0 4.500-3 7.700-7.500 9.500-4.500-1.800-7.500-5-7.500-9.500V5.800Z" /><path d="m8.800 12 2.300 2.300 4.200-4.600" /></>,
  launch: <><path className="t" d="M9 15c0-6 3.500-10.500 11-11 .3 7-4.500 11.300-11 11Z" transform="translate(.3)" /><path d="M9 15 6 12.500l3-3.500h2.500M9.300 15l2.700 3 3.500-3v-2.500M7 17c-1.700.500-2.500 2-2.500 3.500 1.500 0 3-.8 3.500-2.500" /><circle cx="15" cy="9" r="1.500" /></>,
  // examples of work
  store: <><path className="t" d="M5 10.500V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7.500" /><path d="M4.500 4h15L21 9a2.500 2.500 0 0 1-4.500 1.200 2.700 2.700 0 0 1-4.500 0 2.700 2.700 0 0 1-4.500 0A2.500 2.500 0 0 1 3 9ZM10 20v-4.500a2 2 0 0 1 4 0V20" /></>,
  tasks: <><rect className="t" x="4.500" y="4.500" width="15" height="16" rx="3" /><path d="M9 3h6v3H9Zm-1.300 7.500 1 1 1.800-2M13 10.500h3.500m-8.800 5 1 1 1.800-2M13 15.500h3.500" /></>,
  api: <><circle className="t" cx="12" cy="12" r="3.500" /><circle cx="5" cy="5.500" r="2" /><circle cx="19" cy="5.500" r="2" /><circle cx="5" cy="18.500" r="2" /><circle cx="19" cy="18.500" r="2" /><path d="m6.500 7 3 2.600m8-2.600-3 2.600m-8 7.400 3-2.600m8 2.600-3-2.600" /></>,
  chart: <><rect className="t" x="3.500" y="3.500" width="17" height="17" rx="4" /><path d="M8 16.500v-4m4 4v-8m4 8V11" /></>,
  barcode: <><rect className="t" x="6" y="7.500" width="12" height="9" rx="1.500" /><path d="M3.500 8V6A2.500 2.500 0 0 1 6 3.500h2m8 0h2A2.500 2.500 0 0 1 20.500 6v2m0 8v2a2.500 2.500 0 0 1-2.500 2.500h-2m-8 0H6A2.500 2.500 0 0 1 3.500 18v-2M9 10v4m3-4v4m3-4v4" /></>,
  chat: <><path className="t" d="M3.500 6.500a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H9l-4 3v-3.300a3 3 0 0 1-1.500-2.700Z" /><path d="M19 9.200a3 3 0 0 1 1.500 2.600v3.700a3 3 0 0 1-1.500 2.600V21l-3.500-2.500H12a3 3 0 0 1-2-.8M7.500 8.500h.01M10 8.500h.01M12.500 8.500h.01" /></>,
  // values and pages
  preview: <><path className="t" d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="2.800" /></>,
  guide: <><circle className="t" cx="12" cy="12" r="8.800" /><path d="m15.800 8.200-2.200 5.400-5.400 2.200 2.200-5.400Z" /></>,
  agreement: <><path className="t" d="M6 3.500h8.500L19 8v10.500a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-14a1 1 0 0 1 1-1Z" /><path d="M14 3.500V8.500h5M8.500 12.500h5M8.500 16.500c1.500-1.800 2.300-1.800 2.800 0 .8-1 1.700-1.200 4.200 0" /></>,
  // interface
  sun: <><circle className="t" cx="12" cy="12" r="4" /><path d="M12 2.800v1.700m0 15v1.700M2.800 12h1.700m15 0h1.700M5.500 5.500l1.200 1.200m10.600 10.600 1.200 1.200m0-13-1.200 1.200M6.700 17.300l-1.200 1.200" /></>,
  moon: <path className="t" d="M19.800 14.500A8.300 8.300 0 0 1 9.500 4.200a8.300 8.300 0 1 0 10.300 10.300Z" />,
  globe: <><circle className="t" cx="12" cy="12" r="8.800" /><path d="M3.200 12h17.600M12 3.200c-5 5-5 12.600 0 17.600 5-5 5-12.600 0-17.600Z" /></>,
  menu: <path d="M4 7.500h16M4 12h16M4 16.500h10" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  arrow: <path d="M4.500 12h15m-5.500-5.500 5.500 5.500-5.500 5.500" />,
  back: <path d="M19.500 12h-15M10 6.500 4.500 12l5.500 5.500" />,
  up: <path d="M12 19.500v-15M6.500 10 12 4.500l5.500 5.500" />,
  search: <><circle className="t" cx="10.800" cy="10.800" r="6.800" /><path d="m16 16 4.500 4.500" /></>,
  filter: <><path d="M4 7h9m5 0h2M4 17h2m5 0h9" /><circle className="t" cx="15.500" cy="7" r="2.500" /><circle className="t" cx="8.500" cy="17" r="2.500" /></>,
  share: <><circle className="t" cx="6" cy="12" r="2.800" /><circle className="t" cx="17.500" cy="5.800" r="2.800" /><circle className="t" cx="17.500" cy="18.200" r="2.800" /><path d="m8.500 10.700 6.500-3.500m-6.500 6.100 6.500 3.500" /></>,
  send: <><path className="t" d="M20.500 3.500 3.500 10l6.500 3.500Z" /><path d="m20.500 3.500-6.500 17-4-7" /></>,
  instagram: <><rect className="t" x="3.500" y="3.500" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="3.900" /><path d="M16.800 7.200h.01" /></>,
  facebook: <><circle className="t" cx="12" cy="12" r="8.800" /><path d="M12 20.800V10.500c0-1.700.9-2.500 3-2.500M9.300 13h5" /></>,
  linkedin: <><rect className="t" x="3.500" y="3.500" width="17" height="17" rx="4" /><path d="M8 11v5.500M8 7.700h.01M12 16.500V11m0 2.500c0-3 4.300-3.500 4.300 0v3" /></>,
} as const;

export type IconName = keyof typeof paths;

/** `flip` mirrors direction-dependent arrows in right-to-left pages. */
export function Icon({ name, flip = false }: { name: IconName; flip?: boolean }) {
  return (
    <svg className={flip ? "icon icon-flip" : "icon"} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}
