# Headroom

Know what you can really spend before payday: your balance, minus the bills still to come.

Everything stays on the phone. There is no account, no server and no bank link.

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## How it's put together

- **The stack** (`src/components/Stack.tsx`): your balance, your bills and what is left, as one pile of plates. It is mounted once in `src/App.tsx` and only changes pose, so the intro, setup and Home are the same object.
- **The forecast** (`src/lib/finance.ts`): what is safe to spend, and what counts before payday.
- **Storage** (`src/lib/db.ts`): one record in IndexedDB.
- **App icon**: `node scripts/gen-icons.mjs` redraws every icon and launch image.

The design rules and the working reference are in `design/`.
