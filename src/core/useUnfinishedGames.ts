import { useEffect, useState } from "react";
import { useGameNight } from "./gameNightContext.ts";
import { unfinishedGames, type UnfinishedGame } from "./unfinishedGames.ts";

const none: readonly UnfinishedGame[] = [];

export function useUnfinishedGames(): readonly UnfinishedGame[] {
  const { activeCrew } = useGameNight();
  const [loaded, setLoaded] = useState<{ crewId: string; games: UnfinishedGame[] } | null>(null);
  const crewId = activeCrew?.id ?? null;

  useEffect(() => {
    if (!crewId) return;
    let cancelled = false;
    void unfinishedGames(crewId)
      .catch(() => [])
      .then((games) => {
        if (!cancelled) setLoaded({ crewId, games });
      });
    return () => {
      cancelled = true;
    };
  }, [crewId]);

  if (!activeCrew || loaded?.crewId !== activeCrew.id) return none;
  // Opening a game ends it when someone seated has left the crew, so it is no longer waiting.
  return loaded.games.filter(({ seatedIds }) =>
    seatedIds.every((id) => activeCrew.players.some((player) => player.id === id)),
  );
}
