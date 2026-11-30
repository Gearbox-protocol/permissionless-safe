import { preset } from "@gearbox-protocol/ui-kit/preset";
import type { Config } from "tailwindcss";

const config = {
  presets: [preset],
  content: [
    "./app/**/*.{ts,tsx,js,jsx,mdx}",
    "./components/**/*.{ts,tsx,js,jsx,mdx}",
    "./node_modules/@gearbox-protocol/ui-kit/dist/esm/**/*.js",
  ],
} satisfies Config;

export default config;
