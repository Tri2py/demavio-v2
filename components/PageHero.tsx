import type { ReactNode } from "react";
import { GlassArt, type GlassName } from "./GlassArt";

/** Shared page heading over the brand wave. Art is supportive and small on phones. */
export function PageHero({
  title, lead, art, children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  art?: GlassName;
  children?: ReactNode;
}) {
  return (
    <section className="page-hero bleed on-dark" data-art={art}>
      <div className="wrap">
        <div className="page-hero-copy">
          <h1>{title}</h1>
          {lead && <p>{lead}</p>}
          {children}
        </div>
        {art && (
          <div className="page-hero-art">
            <GlassArt name={art} priority sizes="(min-width: 62rem) 32rem, 11rem" />
          </div>
        )}
      </div>
    </section>
  );
}
