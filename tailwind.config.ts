import type { Config } from "tailwindcss";
const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    teal: { DEFAULT: "#0E7490", dark: "#0A5A70", deep: "#083F4F" },
    mint: "#2DD4BF", tint: "#E6F4F7", ink: "#102A33", muted: "#4B6570",
  }, fontFamily: { head: ["Sora","system-ui","sans-serif"], body: ["'Public Sans'","system-ui","sans-serif"] },
  borderRadius: { xl2: "1.25rem" } } },
  plugins: [],
};
export default config;
