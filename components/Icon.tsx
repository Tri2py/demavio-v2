/** Small interface icons, matching the thin line icons on the carousel cards. Larger icons are 3D: see GlassArt.tsx. */
const paths = {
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
