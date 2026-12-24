# LG WebOS Remote

A React Native (Expo + TypeScript) remote control app for LG WebOS Smart TVs over your local Wi-Fi network.

## Features

- **LG WebOS SSAP WebSocket Client**: Pairing handshake (`PROMPT`) with saved `client-key` persistence via AsyncStorage (`ws://<ip>:3000` or `wss://<ip>:3001`).
- **D-Pad & Magic Trackpad**: Toggle between a tactile circular D-Pad and a Magic Remote cursor trackpad with tap-to-click and scroll wheel controls via LG's Pointer Input Socket.
- **Full TV Controls**: Power Off, Volume & Channel rockers, Mute, Back / Home / Menu / Exit, Media playback, Red/Green/Yellow/Blue keys, Number Pad modal, and TV Keyboard + on-screen Toast notifications.
- **Apps & External Inputs**: Searchable webOS app launcher (Netflix, YouTube, Prime Video, Disney+, Spotify, Apple TV, Browser, Live TV, plus dynamically fetched TV apps) and HDMI input switcher.
- **Demo Simulator Mode**: Enabled by default so you can test every button and gesture before pairing a physical TV.

## Getting Started

```bash
npm install
npx expo start
```

Scan the QR code with **Expo Go** on iOS or Android (connected to the same Wi-Fi network as your LG TV).

## Pairing Your LG TV

1. Find your TV's local IP address under **Settings → Network → Wi-Fi Connection**.
2. On your LG TV, enable **Settings → General → External Devices → TV On With Mobile** (and **LG Connect Apps** on older webOS versions).
3. In the app's **TVs** tab, save your TV's IP address, turn off **Demo Simulator Mode**, and tap **Connect & Pair**.
4. Accept the pairing prompt on your TV screen.

## Scripts

- `npm start` — Start Expo dev server
- `npm run typecheck` — Run TypeScript type check
- `npm test` — Run SSAP protocol unit tests
