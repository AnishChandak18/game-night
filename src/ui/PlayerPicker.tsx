import { PlayerTile, TileGrid, type TilePerson } from "./PlayerTile.tsx";
import styles from "./PlayerPicker.module.css";

interface PlayerPickerProps {
  players: readonly TilePerson[];
  sittingOutIds: readonly string[];
  problem: string | null;
  onToggle: (playerId: string) => void;
}

export function PlayerPicker({ players, sittingOutIds, problem, onToggle }: PlayerPickerProps) {
  const playingCount = players.filter((player) => !sittingOutIds.includes(player.id)).length;
  return (
    <div className={styles.picker}>
      <TileGrid label="Who's playing">
        {players.map((player) => {
          const isPlaying = !sittingOutIds.includes(player.id);
          return (
            <PlayerTile
              key={player.id}
              person={player}
              pressed={isPlaying}
              muted={!isPlaying}
              onClick={() => {
                onToggle(player.id);
              }}
            />
          );
        })}
      </TileGrid>
      <p role="status" className={styles.status}>
        {problem ?? `${playingCount} playing. Tap a name to sit them out.`}
      </p>
    </div>
  );
}
