import { createBrowserRouter, RouterProvider } from "react-router";
import { GameNightProvider } from "../core/GameNightProvider.tsx";
import { routes } from "./routes.tsx";

const router = createBrowserRouter(routes);

export function App() {
  return (
    <GameNightProvider>
      <RouterProvider router={router} />
    </GameNightProvider>
  );
}
