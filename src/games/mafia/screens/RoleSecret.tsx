import { describeGroup } from "../../../ui/names.ts";
import type { Role } from "../rules.ts";
import styles from "./Mafia.module.css";

const roleTitles: Record<Role, string> = {
  mafia: "Mafia",
  doctor: "the Doctor",
  detective: "the Detective",
  villager: "a Villager",
};

const roleJobs: Record<Role, string> = {
  mafia: "Each night, take someone out. By day, act innocent.",
  doctor: "Each night, protect one person from the Mafia.",
  detective: "Each night, find out if one person is Mafia.",
  villager: "Work out who the Mafia are and vote them out.",
};

export function RoleSecret({ role, teammates }: { role: Role; teammates: readonly string[] }) {
  return (
    <>
      <span className={styles.secretLabel}>You are</span>
      <span className={styles.secretRole}>{roleTitles[role]}</span>
      <span className={styles.secretJob}>{roleJobs[role]}</span>
      {teammates.length > 0 && (
        <span className={styles.secretTeam}>With you: {describeGroup(teammates, teammates.length)}</span>
      )}
    </>
  );
}
