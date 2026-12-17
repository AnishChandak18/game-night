import { ButtonLink } from "../ui/Button.tsx";

export function ForeheadComingNext() {
  return (
    <main style={{ minHeight: "100dvh", padding: 18, display: "flex", flexDirection: "column", gap: 16, justifyContent: "center" }}>
      <h1 style={{ fontSize: 40 }}>Forehead</h1>
      <p style={{ margin: 0 }}>The game screens arrive in the next build step.</p>
      <ButtonLink to="/" variant="secondary">
        Back home
      </ButtonLink>
    </main>
  );
}
