import type { RouteObject } from "react-router";
import { Home } from "./Home.tsx";

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "/dev",
        lazy: async () => ({ Component: (await import("./dev/DevGallery.tsx")).DevGallery }),
      },
    ]
  : [];

export const routes: RouteObject[] = [{ path: "/", element: <Home /> }, ...devRoutes];
