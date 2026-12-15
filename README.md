![Tyler Zenz — Aerospace engineering and software. A CubeSat above the sunlit lunar horizon.](docs/screenshots/home.jpg)

# Aerospace engineering portfolio

I built this portfolio with **Astro and TypeScript** to share my work in flight dynamics, spacecraft control and telemetry. Each case study below pairs an engineering question with a way to explore the results.

[Run locally](#run-locally) · [How the site works](#how-the-site-works) · [Project data](src/data/portfolio.ts)

## Lunar CubeSat attitude control

I modeled a CubeSat’s orbit and rotation in MATLAB as it pointed its camera at the Moon, its antenna at Gateway and a solar panel at the Sun. The [mission timeline](src/components/MissionTimeline.astro) pairs an illustrative spacecraft with [two plots from my report](src/components/MissionPlots.astro) aligned on the same 7,500-second time scale.

The torque burst near **2,800 seconds** came about 300 seconds into Relay. The one near **6,500 seconds** came about 1,500 seconds into Recharge. Both line up with sharp changes in the error quaternion. The plots alone don’t establish what caused them.

![At 2,800 seconds the antenna points toward Gateway. A shared marker lines up the torque burst with a dip in the third vector component of the error quaternion.](docs/screenshots/cubesat.png)

Choose a burst or move the slider, then select **Copy link**. The timeline opens paused at that second. On phones it also restores the selected view. [See how the link works](src/scripts/mission-link.ts).

## C++ autonomy simulator

I built a [C++17 simulator](https://github.com/tylerzenz/autonomy-simulator-cpp) to test how a vehicle follows a route through four waypoints. In the [synchronized replay](src/components/MissionReplay.astro), the ideal vehicle finishes in **15.66 seconds**. With actuator lag and an acceleration limit, the other vehicle is still approaching the third waypoint. It finishes at **32.73 seconds**.

![The two recorded paths with the limited vehicle 3.50 m past the fourth waypoint.](public/sharing/autonomy.jpg)

In a separate navigation test, I disabled external position and velocity updates for six seconds. The [outage chart](src/components/OutageChart.astro) compares position error from a fixed-gain estimator and a Kalman filter that estimates accelerometer bias.

## Aircraft stability and gust response

I designed a rudder controller in MATLAB and tested it in Simulink. The original plots span 100 and 20 seconds, so I built a [matched time window](src/components/AircraftResults.astro) to compare the first 20 seconds on the same axes.

At Mach 0.8, feedback reduced the first bank excursion from about −10° to −6°. That improvement required rapid reversals in the commanded rudder angle between −5° and +5°.

![Roll angle at Mach 0.7 and 0.8. Without feedback the aircraft continues to oscillate. With feedback both traces return close to zero.](docs/screenshots/aircraft.png)

## CanSat flight telemetry

I mapped nine sensor fields in our team’s Python receiver and gave each axis its own plot in Dash and Plotly. The [dashboard comparison](src/components/CanSatDashboard.astro) shows how the layout changed, including an intermediate version that read all nine fields but plotted only the roll axis of each sensor.

The [packet inspector](src/scripts/cansat-inspector.ts) replays an archived sample. **Packet 24 is missing.** Both the altitude and voltage traces break between packets 23 and 25. Select the gap to compare the readings on either side. The sample doesn’t establish why the packet is missing.

![CanSat inspector showing the gap at packet 24 in both plots. From packet 23 to 25, altitude fell from 721.1 to 718.6 metres and voltage held at 4.3 volts.](docs/screenshots/cansat.png)

## Three routes to Jupiter’s orbit

I adjusted flyby trajectories in MATLAB. Our team estimated that a Venus flyby and two Earth flybys cut the required velocity change from propulsion (Δv) by **about 35%**, from 6.30 km/s on the direct route to 4.07 km/s.

In the [route explorer](src/components/JupiterComparison.astro), play a route or choose a stop, then use **Copy this view** to share that encounter. The paths and timing are illustrative. The budgets end at Jupiter’s orbit around the Sun. Entering orbit around Jupiter would require a separate maneuver.

![The three routes compared on one Δv scale. After Venus and the first Earth flyby, the selected second pass by Earth sends the spacecraft outward.](docs/screenshots/jupiter.png)

The [velocity comparison](src/components/JupiterFlyby.astro) uses our team’s saved MATLAB data for the **single Earth flyby** on the Juno-style route. Relative to Earth, the incoming and outgoing speeds were equal. Relative to the Sun, the spacecraft sped up from **34.22 to 39.25 km/s** without an engine burn.

## How the site works

Astro generates static HTML. The browser handles the interactive views with TypeScript, SVG and CSS. The engineering simulations ran separately, so you can explore the results without MATLAB or Simulink.

- [Project data](src/data/portfolio.ts) supplies the homepage, gallery and navigation menu. Files such as [cansat.ts](src/data/cansat.ts) hold the readings used in both previews and case studies.
- [Pages](src/pages/projects) generate a URL for each CanSat packet position and Jupiter route. Opening `/projects/cansat-telemetry/packet/24/` loads the missing packet directly, even on a static host.
- [Components](src/components) draw the plots, diagrams and controls. The [figure viewer](src/components/FigureViewer.astro) lets readers expand the original report figures to check the axes and captions.
- The simulator replay uses [recorded samples](src/data/autonomy-results.json) included in the site. To regenerate them, [run the C++ tests](https://github.com/tylerzenz/autonomy-simulator-cpp/tree/9c14aaa9390bff68a8a10d31057f2d51494dba5b#running-tests), then run `node scripts/extract-autonomy.mjs /path/to/autonomy-simulator-cpp/results` from the portfolio directory.

## Run locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/tylerzenz/tyler-zenz-portfolio.git
cd tyler-zenz-portfolio
npm ci
npm run dev
```

Open [http://127.0.0.1:4321](http://127.0.0.1:4321). Stop the development server with Ctrl+C before previewing the production build.

```sh
npm run build
npm run preview
```

Astro writes the static site to `dist/` and serves the preview at the same local address.

## Website releases

[Check Website](.github/workflows/check.yml) builds each push and pull request. To run the same release checks locally with Python 3.10 or newer installed, use `npm run build:pages` and `python3 -B tests/check-site.py`. The checks cover internal links, section targets, sharing images, approved photos and the current `noindex` policy. Review new content for privacy before committing it to this public repository.

To publish a reviewed revision, open [Deploy Website](https://github.com/tylerzenz/tyler-zenz-portfolio/actions/workflows/deploy.yml), select **Run workflow** on `main` and confirm. Uncheck **Publish** to test the build and Cloudflare connection without changing the website.

The manual workflow passes the verified `dist/` folder to a separate job. Only `main` can use the GitHub `production` environment, which holds `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. After publishing, the workflow checks the live homepage, sharing image and indexing headers.
