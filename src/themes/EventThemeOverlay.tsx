import { useEffect } from "react";
import { useEventTheme } from "./EventThemeProvider";
import { PinkRibbonEffect } from "./effects/PinkRibbonEffect";
import { PinkParticlesEffect } from "./effects/PinkParticlesEffect";
import { HalloweenGlowEffect } from "./effects/HalloweenGlowEffect";
import { HalloweenParticlesEffect } from "./effects/HalloweenParticlesEffect";
import { HalloweenBatsEffect } from "./effects/HalloweenBatsEffect";
import { HalloweenPumpkinsEffect } from "./effects/HalloweenPumpkinsEffect";
import { ChristmasSnowflakesEffect } from "./effects/ChristmasSnowflakesEffect";
import { ChristmasGlowEffect } from "./effects/ChristmasGlowEffect";
import { spawnItsTime } from "./effects/christmasClickEffect";

const INTERACTIVE = 'a,button,input,select,textarea,[role="button"],[tabindex]:not([tabindex="-1"])';

// Rendered once at the app root. Fixed, pointer-events:none, z-index below nav (z-50).
// overflow:hidden on the container prevents any effect from causing horizontal scroll.
export function EventThemeOverlay() {
  const { resolved } = useEventTheme();
  const { id, settings } = resolved;

  // Écoute les clics document pour déclencher l'effet Noël sur l'espace vide
  useEffect(() => {
    if (id !== "noel") return;
    const handler = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest(INTERACTIVE)) return;
      spawnItsTime(e.clientX, e.clientY);
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [id]);

  if (!id || !settings) return null;

  const fx = settings.effects;

  return (
    <div
      aria-hidden="true"
      className="evt-overlay"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {id === "pink-october" && (
        <>
          {fx.ribbon && <PinkRibbonEffect />}
          {fx.pinkParticles && <PinkParticlesEffect />}
        </>
      )}

      {id === "halloween" && (
        <>
          {fx.glow && <HalloweenGlowEffect />}
          {fx.halloweenParticles && <HalloweenParticlesEffect />}
          {fx.bats && <HalloweenBatsEffect />}
          {fx.pumpkins && <HalloweenPumpkinsEffect />}
        </>
      )}

      {id === "noel" && (
        <>
          {fx.snowflakes && <ChristmasSnowflakesEffect />}
          {fx.christmasGlow && <ChristmasGlowEffect />}
        </>
      )}
    </div>
  );
}
