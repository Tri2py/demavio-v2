export type GlassName = "mark" | "bubbles" | "screens" | "phone" | "bag" | "question";

export type GlassIconName =
  | "web" | "mobile" | "backend" | "design" | "cloud" | "audit" | "customization" | "maintenance"
  | "understand" | "blueprint" | "iterate" | "test" | "launch"
  | "store" | "tasks" | "api" | "chart" | "barcode" | "chat"
  | "preview" | "guide" | "agreement";

// Everything but "question" is cut from the social carousel, so the site and the posts share the same glass.
const size: Record<GlassName, [number, number]> = {
  mark: [1200, 1200], bubbles: [1000, 750], screens: [1000, 900], phone: [800, 1000], bag: [1000, 1100], question: [1000, 900],
};

/** Large glass object with a transparent background, so it can sit over type and the brand wave. */
export function GlassArt({ name, priority = false, sizes }: { name: GlassName; priority?: boolean; sizes: string }) {
  const [width, height] = size[name];
  return (
    <img
      className="glass-art"
      src={`/static/liquid/${name}.webp`}
      srcSet={`/static/liquid/${name}-560.webp 560w, /static/liquid/${name}.webp ${width}w`}
      sizes={sizes}
      width={width}
      height={height}
      alt=""
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}

/** 3D glass icon in the social carousel style. Decorative: always pair it with a visible title. */
export function GlassIcon({ name }: { name: GlassIconName }) {
  return (
    <img className="glass-icon" src={`/static/liquid/icons/${name}.webp`} width={320} height={320} alt="" loading="lazy" decoding="async" />
  );
}
