import { defineConfig, minimal2023Preset } from "@vite-pwa/assets-generator/config";

const paper = "#FFF1DC";

export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.32, resizeOptions: { background: paper } },
    apple: { ...minimal2023Preset.apple, padding: 0.12, resizeOptions: { background: paper } },
  },
  images: ["public/icon.svg"],
});
