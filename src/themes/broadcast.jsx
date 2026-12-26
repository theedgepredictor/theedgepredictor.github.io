// "Night Broadcast": dark ink, volt accent, condensed capitals. Colours, fonts and logo all live here.
export default {
  css: `
    color-scheme: dark;
    --ink: #070b14; --panel: #0f1626; --raised: #172136; --line: #27344f;
    --chalk: #eef3fb; --mute: #a3b1c9; --volt: #c8f53c; --up: #4ade80; --down: #fb7185;
    --font-sans: system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    --font-display: Bahnschrift, "Roboto Condensed", "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif;
    body {
      background:
        radial-gradient(60rem 30rem at 85% -10rem, rgb(56 104 255 / 0.18), transparent 70%),
        radial-gradient(45rem 25rem at -10% 0, rgb(200 245 60 / 0.09), transparent 70%),
        var(--ink);
    }
  `,
  Logo: () => (
    <>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
        <path d="M7 3h25l-7 26H0z" fill="var(--volt)" />
        <path d="M9 22l6-6 4 3 7-10" fill="none" stroke="var(--ink)" strokeWidth="3.5" />
      </svg>
      <span className="display font-bold uppercase">The Edge Predictor</span>
    </>
  ),
}
