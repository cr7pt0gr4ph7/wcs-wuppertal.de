# WCS Wuppertal

## Continuous events

Set `continuous: true` on an event to display its weekday and start time instead of a calendar date. Its required `date` provides the weekday and time, and `duration` describes one session. Continuous event listings stay visible until an explicitly specified `endDate` has passed; without one, they remain visible indefinitely. Calendar entries are always displayed regardless of date.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `yarn install`            | Installs dependencies                            |
| `yarn run dev`             | Starts local dev server at `localhost:4321`      |
| `yarn run build`           | Build your production site to `./dist/`          |
| `yarn run preview`         | Preview your build locally, before deploying     |
| `yarn run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `yarn run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

See the [Astro documentation](https://docs.astro.build).
