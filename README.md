# Weather Widget

An embeddable weather widget with the current weather and a forecast per hour, for 3 days and for 14 days. Built with React, TypeScript and a small Hono server that keeps the OpenWeatherMap API key secret.

**Live demo: [weer.designique.nl](https://weer.designique.nl)**

![The widget on the demo page, showing the current weather and the hourly forecast](docs/screenshot.png)

## Getting started

You need Node 24 (or 22.13+), [pnpm](https://pnpm.io) and an OpenWeatherMap key with access to [One Call API 4.0](https://openweathermap.org/api/one-call-4).

```bash
pnpm install
cp .env.sample .env   # then fill in OWM_API_KEY
pnpm dev
```

Open http://localhost:5173. The tests do not need a key.

| Command                                  | What it does                                      |
| ---------------------------------------- | ------------------------------------------------- |
| `pnpm dev`                               | Vite and the API server, both with reload         |
| `pnpm build` and `pnpm start`            | Production build, served on port 8787 (or `PORT`) |
| `pnpm test`                              | Unit and component tests                          |
| `pnpm e2e`                               | End-to-end tests in Chromium, Firefox and WebKit  |
| `pnpm lint`, `typecheck`, `format:check` | Static checks                                     |

Before the first `pnpm e2e`, run `pnpm exec playwright install`.

## Embedding the widget

```html
<iframe
  id="weather-widget"
  title="Weerwidget"
  src="https://weer.designique.nl/widget.html?theme=system"
  allow="geolocation"
  style="width: 100%; height: 40rem; border: 0"
></iframe>

<script>
  // Optional: give the iframe the height of its content
  const iframe = document.querySelector('#weather-widget')
  window.addEventListener('message', (event) => {
    if (event.source !== iframe.contentWindow) return
    if (event.data?.type === 'weather-widget:height') {
      iframe.style.height = `${event.data.height}px`
    }
  })
</script>
```

`theme` is `light`, `dark` or `system` (default). `allow="geolocation"` is needed for the location button, which also requires HTTPS.

## How it works

```
Host page (index.html is the demo)
└── iframe: widget.html          React app
      └── GET /api/forecast      Hono server: validation, cache, error mapping
            └── OpenWeatherMap   current, hourly and daily weather
```

```
server/      API: routes/ handles requests, providers/ talks to OpenWeatherMap
shared/      Types and default location, used by both server and frontend
src/
  components/   Weather components; ui/ has the generic ones (Button, Icon, Tabs)
  hooks/        Forecast, geolocation and current time
  lib/          Pure functions: formatting, conditions, filtering
  styles/       Design tokens, base styles and one file per component
  demo/         The example host page
e2e/         End-to-end tests of the demo page
```

The frontend only knows the types in [`shared/contract.ts`](shared/contract.ts), not those of OpenWeatherMap. Switching to another weather service means writing a new provider; the interface stays the same.

## Design decisions

**An iframe instead of a script or component.** A widget lives on someone else's website. An iframe keeps the CSS of both sides apart, in both directions. The price is an extra document to load, and a message to pass on the height. `WeatherWidget` is still a normal React component, so it can also be used without the iframe.

**An own server in between.** The API key never reaches the browser, and does not appear in logs or error messages. The server combines seven OpenWeatherMap requests into one response, and caches it for 10 minutes.

**Privacy.** The widget only asks for a location after a click. It rounds the coordinates to about 1 km before they leave the browser, and does not store them. To let users check the result, it shows the nearest place: "In de buurt van Groningen".

**Nieuwegein as the default location.** The widget starts with the weather at the Sopra Steria office in Nieuwegein, so there is something useful to see without asking for a location first. It is also the fallback: if the location is denied, or there is no weather for it, the widget shows Nieuwegein and says why. The default is one constant in [`shared/config.ts`](shared/config.ts).

**BEM.** The block is the component name: `HourlyForecast` becomes `.hourly-forecast`, so a class name leads straight to the right file. The names stay readable in the browser's developer tools, and the iframe already keeps them apart from the host page.

**Container queries instead of media queries.** The layout depends on the width of the widget, not of the screen. It therefore also fits in a narrow sidebar on a wide screen.

**TanStack Query.** It takes care of loading and error states, retries and caching, which would otherwise be a lot of custom code.

**Left out on purpose:** D3, a PWA and code splitting. For a widget of this size they add more complexity than value.

## Accessibility

- Tabs follow the [WAI-ARIA pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/): arrow keys, Home and End.
- Loading, location changes and errors are announced to screen readers.
- Icons are decorative; their meaning is always in the text next to them. A missing precipitation chance is read as "geen gegevens" instead of a dash.
- Visible focus, touch targets of at least 44px, and support for reduced motion and forced colours.
- No horizontal page scrolling at 320px wide.

axe checks every tab and the error state in the automated tests.

## Testing

The tests focus on what hurts when it breaks or is easy to miss: the API key leaking, time zones, keyboard use, fallbacks and upstream errors. Component tests check what the user sees, not the implementation. The end-to-end tests cover what a simulated browser cannot: the iframe, its height and the layout.

All requests to OpenWeatherMap are mocked. GitHub Actions runs everything on each push.

## Known limitations

- **Days follow UTC.** Just after midnight in the Netherlands, the 14-day list can show 13 days. Far from UTC, today can be missing in the evening.
- **No rate limit per visitor.** The cache helps, but every new location costs seven OpenWeatherMap requests. For real use I would add a limit.
- **The cache is in memory**, so it is empty after a restart. That is fine for a single server; with several, a shared cache such as Redis would make sense.
- **Generic class names** such as `.button` could collide when the component is used without the iframe. A prefix would solve that.
- **Not tested on** Android phones and in Windows High Contrast. Safari and iPhone were tested by hand; Chromium, Firefox and WebKit automatically.
- **Changing the theme on the demo page** reloads the widget, which resets the location.

## Credits

Weather data provided by [OpenWeather](https://openweathermap.org/), credited in the widget with the text, link and logo they [require](https://openweathermap.org/faq). The icons come with the [assignment](https://github.com/Ordina-Group/frontend-weather-app-code-test); `Cloud-Rain` and `Cloud-Lightning` were added in the same style. The font is Ubuntu Sans.
