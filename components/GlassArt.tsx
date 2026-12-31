export type GlassName = "mark" | "message" | "compass" | "windows" | "blocks" | "pin";

export type GlassIconName =
  | "web" | "mobile" | "backend" | "design" | "cloud" | "audit" | "customization" | "maintenance"
  | "understand" | "blueprint" | "iterate" | "test" | "launch"
  | "store" | "tasks" | "api" | "chart" | "barcode" | "chat"
  | "preview" | "guide" | "agreement";

const height: Record<GlassName, number> = { mark: 1000, message: 750, compass: 750, windows: 750, blocks: 750, pin: 750 };

/** Large glass object with a transparent background, so it can sit over type and the brand wave. */
export function GlassArt({ name, priority = false, sizes }: { name: GlassName; priority?: boolean; sizes: string }) {
  return (
    <img
      className="glass-art"
      src={`/static/glass/${name}.webp`}
      srcSet={`/static/glass/${name}-560.webp 560w, /static/glass/${name}.webp 1000w`}
      sizes={sizes}
      width={1000}
      height={height[name]}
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
    <img className="glass-icon" src={`/static/glass/icons/${name}.webp`} width={256} height={256} alt="" loading="lazy" decoding="async" />
  );
}
