import { Navigate, type RouteObject } from "react-router";
import { Awards } from "./Awards.tsx";
import { Crew } from "./Crew.tsx";
import { CharadesGame } from "../games/charades/screens/CharadesGame.tsx";
import { ForeheadGame } from "../games/forehead/screens/ForeheadGame.tsx";
import { ImposterGame } from "../games/imposter/screens/ImposterGame.tsx";
import { MafiaGame } from "../games/mafia/screens/MafiaGame.tsx";
import { CrewStats } from "./CrewStats.tsx";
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
  { path: "/awards", element: <Awards /> },
  { path: "/crew", element: <Crew /> },
  { path: "/crew/stats", element: <CrewStats /> },
  { path: "/settings", element: <Settings /> },
  { path: "/play/charades", element: <CharadesGame /> },
  { path: "/play/forehead", element: <ForeheadGame /> },
  { path: "/play/imposter", element: <ImposterGame /> },
  { path: "/play/mafia", element: <MafiaGame /> },
  ...devRoutes,
  { path: "*", element: <Navigate to="/" replace /> },
];
