# Dorothy

A voice assistant screen for Windows, built on [OpenJarvis](https://github.com/open-jarvis/OpenJarvis). It listens in Korean and answers in English: weather, news, maps with nearby places, city transit status, satellites, stocks, timers, to-dos and notes.

## Setup

1. Put OpenJarvis (commit `3cb46a92`) in a folder named `src`, next to this folder, and apply `openjarvis.patch` to it with `git apply`.
2. Save an NVIDIA API key in `nvidia-key.txt` in this folder. The file is ignored by git; never commit it.
3. Run `start-voice.cmd`. Notes are kept in `D:\Dorothy`; change `$notes` in `start-voice.ps1` to move them.

`node test.js` runs the tests.

## Data

Open-Meteo, OpenStreetMap contributors (ODbL), [Transitous](https://transitous.org/sources/) (stops and departures; open-source, non-commercial use only), CelesTrak, Natural Earth, Google News RSS, TradingView widgets, and open transit data from the TTC, Transport for London (Powered by TfL Open Data), the MTA and ODPT.

## Licences

Apache 2.0, see `LICENSE`. Included work of others: Leaflet (BSD 2-Clause), the Exo 2 and JetBrains Mono fonts (SIL Open Font License 1.1).
