# Headroom

One number: what you can spend today. It is your account, minus the bills due before payday, shared evenly across the days that are left.

Everything stays on the phone. There is no sign-in, no server and no bank link.

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). `npm test` checks the money rules.

## How it is put together

- **The number** (`src/logic/`): plain functions, with tests. `today.ts` works out the number, `changes.ts` holds everything that changes your money.
- **The shape** (`src/shape/`): one object, from the intro to Today. `stage.js` is the 3D version and comes unchanged from the prototype. `flat.ts` stands in when a phone has no 3D. `shape.ts` moves whichever one is on screen, so React never draws a frame.
- **Screens and sheets** (`src/screens/`, `src/sheets/`): `src/App.tsx` decides which one is open.
- **Saving** (`src/store/`): one record in IndexedDB, plus backups and reminders.
- **App icon**: `node scripts/gen-icons.mjs` makes every icon and launch image.

The design rules and the working prototype are in `design/`.
