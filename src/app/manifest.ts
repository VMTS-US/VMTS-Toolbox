import type { MetadataRoute } from "next";

// Lets people install the Toolbox on their phone or computer ("Add to Home Screen" / "Install app").
// The browser fetches this without signing in, so src/proxy.ts lets it (and /icons/) through.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VMTS Toolbox",
    short_name: "Toolbox",
    description: "Tools and links for Van Marcke Trade Supply employees.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f3f4f6",
    theme_color: "#00385a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
