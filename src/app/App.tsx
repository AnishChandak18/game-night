import { RouterProvider } from "react-router";
import { GameNightProvider } from "../core/GameNightProvider.tsx";
import { router } from "./router.ts";

export function App() {
  return (
    <GameNightProvider>
      <RouterProvider router={router} />
    </GameNightProvider>
  );
}
