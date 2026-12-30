/** @type {import('tailwindcss').Config} */
export default {
  // was "media" (OS preference only, no manual override). Now class-based so
  // ThemeProvider (src/providers/ThemeProvider) can toggle Light/Dark/System
  // by adding/removing "dark" on <html> - see index.html's inline script for
  // the pre-hydration application of this that avoids a flash of wrong theme.
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      // Design tokens. Use these instead of picking a Tailwind blue by eye:
      //   bg-brand / hover:bg-brand-hover  - filled buttons, badges, active pills
      //   bg-brand-soft                     - light tinted backgrounds
      // Text links on page surfaces: text-blue-600 dark:text-blue-400.
      // (Removed the unused yellow "accent" and "body" colours.)
      colors: {
        brand: {
          DEFAULT: "#2563eb", // blue-600 - white text on it passes contrast (5.2:1)
          hover: "#1d4ed8", // blue-700
          soft: "#eff6ff", // blue-50
          logo: "#38b6ff", // the logo's "OCEAN" blue - search box focus border
        },
        primary: "#151618", // near-black panel colour (mobile category menu)
      },
      backgroundImage: {
        mainSlider: "url('img/mainSlider_bg.png')",
      },
      keyframes: {
        shake: {
          "10%, 90%": { transform: "translate3d(-1px, 0,0 )" },
          "20%, 80%": { transform: "translate3d(2px, 0,0 )" },
          "30%, 50%, 70%": { transform: "translate3d(-4px, 0,0 )" },
          "40%, 60%": { transform: "translate3d(4px, 0,0 )" },
        },

        spin: {
          "0%, 100%": { transform: "rotate(-3deg)" },
          "50%": { transform: "rotate(3deg)" },
        },
      },
      animation: {
        shake: "shake 1s ease-in-out",
        spin: "spin 3s linear infinite",
      },
    },
  },

  plugins: [
    require("daisyui"),
    function ({ addUtilities }) {
      const newUtilities = {
        ".scrollbar-thin": {
          scrollbarWidth: "thin",
          scrollbarColor: "rgb(31 41 55) transparent",
        },
        ".scrollbar-webkit": {
          "&::-webkit-scrollbar": {
            width: "8px",
          },
          "&::-webkit-scrollbar-track": {
            background: "white",
          },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "rgb(31 41 55)",
            borderRadius: "20px",
            border: "1px solid white",
          },
        },
      };
      addUtilities(newUtilities, ["responsive", "hover"]);
    },
  ],

  // daisyUI's own theme engine (drives .input/.select/.textarea/.btn/etc.)
  // used to be completely disconnected from Tailwind's dark: classes - it
  // always rendered its default "light" theme regardless of OS/manual dark
  // mode, which is why so many form inputs across the dashboard either went
  // unreadable (white text forced onto daisyUI's white input bg) or had to
  // hardcode bg-white to opt out of dark mode entirely. ThemeProvider now
  // sets data-theme="light"/"dark" on <html> to match the same state as the
  // "dark" class, so both systems move together and none of those overrides
  // are needed anymore.
  daisyui: {
    themes: ["light", "dark"],
    darkTheme: "dark",
  },
};
