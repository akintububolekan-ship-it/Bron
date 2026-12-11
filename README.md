# Bron Wallet

Bron is an Expo and React Native app for iOS and Android. The app opens on Send with a USD amount of zero. Tap Back to reach the wallet dashboard. The bottom navigation opens Explore and Settings, and **+** opens the quick-action menu. Select Solana in Explore or Coins to see its details.

## Run locally

```sh
npm ci
npm start
```

Open the project on a phone with a compatible Expo Go version, or run `npm run android` or `npm run ios` with a configured emulator or simulator. The iOS simulator requires macOS.

## Animations

Framer Motion's JavaScript engine animates values that React Native applies to native views. It drives the 100 ms tab highlight and section slides, the 400 ms chart reveal, the staggered quick-action menu, and transfer feedback. The app respects the system reduced-motion setting.

## Checks

```sh
npm run check
npx expo export --platform all
```

The wallet uses local sample data. The Send flow simulates a transfer and populates the session's transaction history. Receive, Swap, and Buy show demo messages. The earlier HTML prototype remains available as a design reference.

## Browser preview

`npm run build:web` exports the same React Native screens to `dist` using React Native Web. The Vercel project uses that directory for the public preview. The preview opens on Send, including from the existing shared link.
