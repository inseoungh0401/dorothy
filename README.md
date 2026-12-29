# Dorothy

A voice assistant screen for Windows, built on [OpenJarvis](https://github.com/open-jarvis/OpenJarvis). It listens in Korean and English and answers in English.

- **Talk**: follow-up questions, cutting in while it speaks, asking back when it did not understand, and going on where the talk stopped after a restart
- **Find**: weather, news and web search with sources, reading the articles themselves and not only their titles
- **Go**: maps with nearby places, public transport directions and next departures, city transit status, satellites
- **See**: a camera you can ask about, and teach what things are
- **Plan**: your calendar, read through its private iCal address; it offers to connect one when there is none
- **Do**: recipes and other steps, document review, stock charts, timers, to-dos, notes and routines
- **Learn**: it keeps what you tell it and what you correct

## Setup

1. Put OpenJarvis (commit `3cb46a92`) in a folder named `src`, next to this folder, and apply `openjarvis.patch` to it with `git apply`.
2. Save an NVIDIA API key in `nvidia-key.txt` in this folder. The file is ignored by git; never commit it.
3. For the camera, install [Ollama](https://ollama.com) and run `ollama pull qwen3.5:2b`.
4. Run `start-voice.cmd`. Notes are kept in `D:\Dorothy`; change `$notes` in `start-voice.ps1` to move them. Files to review go into `D:\Dorothy\files`.

A sound named `start-sound.mp3` in this folder plays when it wakes; none is included. `node test.js` runs the tests. The code can also answer with Bible verses from a private collection (`verses.js`), which is not included; everything else works without it.

## What leaves your computer

- What you say goes to Chrome's speech recognition. Questions, with matching notes, go to the NVIDIA API. Without a key a local model answers.
- Camera pictures stay on the computer and are not saved. A local model describes them in words, and those words go to the NVIDIA API.
- A document's text goes to the NVIDIA API only after you say yes. Numbers that look like identity, card or account numbers are covered first.
- The browser may ask for your location. It is rounded to about a kilometre and sent to Open-Meteo for the weather.
- Your calendar address stays in `calendar-key.txt` here. Event titles go to the NVIDIA API to be said in English.
- Notes, corrections, the last talk and a log of how each answer was made are plain files in `D:\Dorothy`.

## Data

Open-Meteo, OpenStreetMap contributors (ODbL), [Transitous](https://transitous.org/sources/) (stops, departures and directions; open-source, non-commercial use only), CelesTrak, Natural Earth, Google News RSS, You.com and DuckDuckGo search, TradingView widgets, and open transit data from the TTC, Transport for London (Powered by TfL Open Data), the MTA and ODPT.

## Licences

Apache 2.0, see `LICENSE`. Included work of others: Leaflet (BSD 2-Clause), the Exo 2 and JetBrains Mono fonts (SIL Open Font License 1.1).
