import { useEffect, useState } from "react";
import { useGameNight } from "./gameNightContext.ts";
import { roundsTonight, type RoundRecord } from "./rounds.ts";

interface CrewRounds {
  crewId: string;
  rounds: RoundRecord[];
  tonight: RoundRecord[];
}

export function useCrewRounds(): CrewRounds | null {
  const { activeCrew, loadCrewRounds } = useGameNight();
  const [loaded, setLoaded] = useState<CrewRounds | null>(null);
  const crewId = activeCrew?.id ?? null;

  useEffect(() => {
    if (!crewId) return;
    let cancelled = false;
    const load = () => {
      void loadCrewRounds(crewId)
        .catch(() => [])
        .then((rounds) => {
          if (!cancelled) setLoaded({ crewId, rounds, tonight: roundsTonight(rounds, Date.now()) });
        });
    };
    const reloadWhenShown = () => {
      if (document.visibilityState === "visible") load();
    };
    load();
    document.addEventListener("visibilitychange", reloadWhenShown);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", reloadWhenShown);
    };
  }, [crewId, loadCrewRounds]);

  return loaded?.crewId === crewId ? loaded : null;
}
