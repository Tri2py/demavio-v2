import type { ReactNode } from "react";
import { SceneArt, type ArtName } from "./Scenes";

/** Shared page heading over the brand wave. Art is supportive and hidden on phones. */
export function PageHero({
  title, lead, art, children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  art?: ArtName;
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
            <SceneArt name={art} height={610} priority sizes="30rem" />
          </div>
        )}
      </div>
    </section>
  );
}
