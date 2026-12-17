import { Navigate, type RouteObject } from "react-router";
import { Crew } from "./Crew.tsx";
import { ForeheadComingNext } from "./ForeheadComingNext.tsx";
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
  { path: "/play/forehead", element: <ForeheadComingNext /> },
  ...devRoutes,
  { path: "*", element: <Navigate to="/" replace /> },
];
