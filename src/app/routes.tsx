import { Navigate, type RouteObject } from "react-router";
import { Crew } from "./Crew.tsx";
import { CharadesGame } from "../games/charades/screens/CharadesGame.tsx";
import { ForeheadGame } from "../games/forehead/screens/ForeheadGame.tsx";
import { ImposterGame } from "../games/imposter/screens/ImposterGame.tsx";
import { MafiaGame } from "../games/mafia/screens/MafiaGame.tsx";
import { Home } from "./Home.tsx";
import { Settings } from "./Settings.tsx";

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "/dev",
        lazy: async () => ({ Component: (await import("./dev/DevGallery.tsx")).DevGallery }),
      },
    ]
  : [];

export const routes: RouteObject[] = [
  { path: "/", element: <Home /> },
  { path: "/crew", element: <Crew /> },
  { path: "/settings", element: <Settings /> },
  { path: "/play/charades", element: <CharadesGame /> },
  { path: "/play/forehead", element: <ForeheadGame /> },
  { path: "/play/imposter", element: <ImposterGame /> },
  { path: "/play/mafia", element: <MafiaGame /> },
  ...devRoutes,
  { path: "*", element: <Navigate to="/" replace /> },
];
