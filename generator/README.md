# Profile generator

Draws the SVGs used in the profile README.

```sh
npm ci
node build.mjs static                       # flow chart, career, skills, project cards -> ../assets
GITHUB_TOKEN=... node build.mjs live --out ../out --readme ../README.md
```

The live part runs in `.github/workflows/redraw.yml` every six hours and pushes the result to the `output` branch. It reads the contribution calendar from the GitHub GraphQL API, language totals from the public WakaTime stats of `onlygigo`, the planetary Kp index from NOAA, and new posts from the blog feed. The shooting stars need no network: `lib/showers.mjs` keeps the IMO meteor shower calendar and works out how busy the sky over Helsinki is on the day of the build.

Text in the banner is drawn as outlines from Mona Sans so it looks the same everywhere. The other charts use GitHub's own font stack. `tools/kern.py` flattens the font's kerning into JSON because opentype.js cannot read it. Fonts are under the SIL Open Font License, icons come from Simple Icons (CC0).
