import type { Player } from "../../../core/players.ts";
import { Avatar } from "../../../ui/Avatar.tsx";
import { cssColour } from "../../../ui/colours.ts";
import { otherTeam, teamLooks, type TeamIndex } from "../rules.ts";
import styles from "./Charades.module.css";

interface TeamColumnsProps {
  teams: readonly [readonly Player[], readonly Player[]];
  onMove: (playerId: string, from: TeamIndex) => void;
}

export function TeamColumns({ teams, onMove }: TeamColumnsProps) {
  return (
    <div className={styles.teamColumns}>
      {([0, 1] as const).map((team) => {
        const look = teamLooks[team];
        return (
          <section key={look.name} aria-label={look.name} className={styles.team} style={{ background: cssColour(look.colour) }}>
            <h2 className={styles.teamName}>{look.name}</h2>
            {teams[team].map((player) => (
              <button
                key={player.id}
                type="button"
                className={styles.member}
                aria-label={`Move ${player.name} to ${teamLooks[otherTeam(team)].name}`}
                onClick={() => {
                  onMove(player.id, team);
                }}
              >
                <Avatar name={player.name} colour={player.colour} decorative />
                <span className={styles.memberName}>{player.name}</span>
              </button>
            ))}
          </section>
        );
      })}
    </div>
  );
}
