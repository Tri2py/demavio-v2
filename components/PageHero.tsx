import type { ReactNode } from "react";
import { Scene, SceneArt, type SceneName } from "./Scenes";

/** Shared page heading over the brand wave. Art is supportive and hidden on phones. */
export function PageHero({
  title, lead, art, children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  art?: SceneName | "mark" | "chat";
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
            {art === "mark" || art === "chat"
              ? <SceneArt name={art} height={art === "mark" ? 630 : 264} priority />
              : <Scene name={art} priority />}
          </div>
        )}
      </div>
    </section>
  );
}
