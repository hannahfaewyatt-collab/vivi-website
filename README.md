# ViVi Online

Interactive neon nightclub lobby for ViVi — a playable PS2-era club with a Halo-inspired HUD and a one-click artist hub.

## Routes

- `/` — club lobby
- `/links/` — same lobby (Instagram bio / GitHub Pages)

GitHub Pages publishes the repo root. Shared files live at `/css`, `/js`, and `/assets`. The `/links/` page uses `<base href="../">` so those paths stay valid.

## Controls

- Desktop: WASD or arrows to walk, Space to jump, 1–4 for dance emotes, E to open a nearby station
- Mobile: virtual stick, tap-to-move, jump and emote buttons
- HUD: Music, Links, Bio, Lobby — also reachable by walking up to the glowing club stations

## Audio

The stage player uses `assets/audio/zombie.m4a` (mp3 fallback) and the HD demo. Playback drives the dancefloor, stage visualizer, and spotlights through the Web Audio analyser.

## Brand

Direction A: Void Black `#050508`, Java Teal `#19E3D5`, Persian Blue `#1A35C4`, Heliotrope `#9B5CFF`, with a light acid-lime `#7DFF3A` chrome accent. Orbitron for headlines, Chakra Petch for HUD copy, Press Start 2P for arcade keywords. Signal Red is only the tiny REC light.
