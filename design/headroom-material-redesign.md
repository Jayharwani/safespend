# Headroom redesign: one shape, one number

Instructions for Claude Code. This one file has everything: the idea, the rules, every screen, the logic, the build order, and at the very end a **working prototype** of the whole design.

This replaces every earlier Headroom design file. If an older brief, plan or comment in the repo disagrees with this file, this file wins.

---

## 0. Start here

**Step 1. Take the prototype out of this file.** Run this in the project folder (change the first path if the file is somewhere else):

```bash
mkdir -p design
awk '/^<!-- REFERENCE END -->$/{f=0} f; /^<!-- REFERENCE START -->$/{f=1}' headroom-material-redesign.md | sed '1d;$d' > design/reference.html
head -1 design/reference.html   # must print <!doctype html>
tail -1 design/reference.html   # must print </html>
```

**Step 2. Open `design/reference.html` in Chrome** at 390 x 844 and use all of it: watch the intro, press "Look around with sample money", scroll Today, tap the shape, add a spend, tap a bill, open Spending and Settings. This is the design. Build this, not your own reading of it.

**Step 3. Read the app code before changing anything.** Find where data is saved, how bills and paydays are calculated, and which screens exist. Write a short list of what stays and what goes. Show it to me, then start section 12.

**Working rules**
- Work on a new branch called `material-redesign`. The live site stays online as it is until I say so. Do not push to the main branch.
- Copy numbers, colours, spring values and words from the prototype exactly. Do not "improve" them on the first pass.
- Port the 3D code as it is. Do not rewrite it, and do not replace it with a library shape, an image or a video.
- If something here does not fit the existing code, stop and ask me one short question.

**Links that open one screen directly** (add to the end of the file address):

| Add this | Shows |
|---|---|
| `?still&beat=0` to `?still&beat=3` | Each step of the intro, without motion |
| `?go=today&state=good` (also `low`, `used`, `short`, `nobills`) | Today in every state |
| `?go=today&scroll=170` and `?go=today&scroll=900` | The scroll effect, half way and at the end |
| `?go=today&open=spend` (also `why`, `bill`) | The sheets |
| `?go=q1`, `?go=q2`, `?go=q3` | The three setup questions |
| `?go=spending`, `?go=settings` | The other two tabs |

---

## 1. The idea, in plain words

Headroom answers one question: **"How much can I spend today?"**

You have money in your account. Some of it is already for bills. Headroom keeps that part aside and shares the rest over the days until payday. You see one number, for today.

Everything in the design comes from that sentence:

1. **One number on the screen when the app is resting.** Today shows one number. Nothing else competes with it.
2. **One object in the whole app.** A soft, green, 3D shape. It is your money. It carries the number. It is in the intro, in setup, on Today and above every sheet. It never leaves and comes back as something else.
3. **The shape speaks without extra numbers.** Its form and colour tell you how you are doing.
4. **Words before maths.** "Your bills are covered until payday." The calculation is there, but only when you tap the shape and ask for it.

If you are not sure about any decision, choose the version with fewer numbers and fewer words.

---

## 2. What was wrong, and what fixes it

I checked the live version and the last redesign on every screen.

| Problem found | Fix in this design |
|---|---|
| About ten numbers on Home, all with the same weight | One number. The rest is one scroll or one tap away |
| Two answers at once: an amount until payday and an amount per day | One answer, for today |
| The user has to do the subtraction (balance, minus bills, plus pay) | The app does it and says the result in a sentence |
| The intro explains with sums, or does not say what the app does | Four short sentences with one object moving. The only number is the answer, at the end |
| Ten steps before Home, including a sign-in that does nothing and a "You're all set" page | Intro, three questions, done |
| "Plan" and "Menu" do not say what is inside | Today, Spending, Settings |
| Negative money such as -$134 and "-$10 a day" | "$205 short", and which bill it affects |
| A logged spend can never be seen, changed or deleted | Every spend and bill can be opened, changed and deleted, with Undo |
| Text printed on tilted plates is hard to read | The number faces you. It is large and always readable |
| The "Logged" message covers the add button | The snackbar has Undo and the button moves up to make room |

**Logic faults to fix at the same time**
- Setup says payday is Jan 14 and Home says Jan 13. Dates are read as UTC and shift by a day. See section 9.
- The daily amount is rounded up, so it can promise money that is not there. Always round down.
- When money runs out, the app names the lowest day, not the first bill that cannot be paid. Name the first bill.
- Spending says "Same as last week" and "under last week" together, and compares with a last week that does not exist. Compare only when there is a real previous week.

---

## 3. Material 3 Expressive: how it is used here

This is Google's current design language. The strong parts are used in one place on purpose, and the rest stays calm.

| Material idea | Where it is used |
|---|---|
| One hero moment per screen | The 3D shape. Nothing else on the screen is loud |
| Shape set and shape changes | The shape goes from 9 sides to 6 to 4 as money gets tight. Bill icons sit on small versions of the same shapes |
| Springs, not fixed timings | Everything that moves in 3D is a spring. CSS uses the Material spring curves |
| Buttons react to touch | Buttons and keypad keys get squarer while pressed, like the Android dialer |
| Colour roles | All colours come from one green, `#0A7A52`, through Material colour roles |
| Wavy progress | The setup progress line, and the line that runs down to payday |
| Standard parts | Navigation bar, extended FAB, bottom sheet, chips, connected button group, grouped list with 2px gaps, switch, snackbar |

Google's own research on this style also gives a warning: expressive design does not fix weak basics, and moving or unlabelled controls hurt. So: **every icon that does something has a word next to it** (the only exceptions are the back arrow and the delete key), navigation stays in the normal place, and Spending and Settings are plain, normal Material screens.

Build these parts in the app's own React and CSS. Do not add `@material/web`; Google has put it in maintenance mode.

---

## 4. Colour, type, corners, spacing

All of these are CSS variables at the top of the prototype. Move them into one file, `tokens.css`, and use only the variables in components.

**Colour roles**

| Role | Value | Role | Value |
|---|---|---|---|
| primary | `#005F3E` | surface | `#F6FBF5` |
| on-primary | `#FFFFFF` | surface-low | `#F0F5EF` |
| primary-container | `#A6F2C6` | surface-container | `#EAEFE9` |
| on-primary-container | `#00291A` | surface-high | `#E5E9E4` |
| secondary-container | `#C3E9D1` | surface-lowest | `#FFFFFF` |
| on-surface | `#181D19` | outline | `#6E7A72` |
| on-surface-variant | `#3E4942` | outline-variant | `#BEC9C0` |
| error | `#BA1A1A` | inverse-surface | `#2C322E` |

**The four states.** The background behind the shape (`--stage`), the shape and its shadow change together.

| State | When | Form | Shape | Number | Background |
|---|---|---|---|---|---|
| good | Normal | 9 soft sides | `#00613F` | `#FFFFFF` | `#DDF5E6` |
| low | The daily amount is small | 6 sides | `#FFB938` | `#2B1D00` | `#FFF1D6` |
| used | Nothing left for today | 9 soft sides, pale | `#8FDCB4` | `#00291A` | `#E9F6EE` |
| short | Bills are more than the balance | 4 sides | `#FF8268` | `#330600` | `#FFE8E2` |

I measured the number against the lit 3D surface. The worst spot in any state is 5.8 to 1, and the caption is never below 6 to 1. If you change a colour or a light, measure again.

Green is the brand. Amber and coral appear only when money needs attention, never as decoration.

**Type: Google Sans Flex** (open source, OFL licence). Use the Material sizes only.

| Use | Size / line | Weight |
|---|---|---|
| The number on the shape | 100 / 104, 78 for five or more characters, 62 for seven or more | 700 |
| Amount in a sheet, Spending total | 57 / 64 | 600, 700 |
| Intro sentences | 36 / 44 | 600 |
| Sentence on Today, screen titles | 28 / 36 | 600 |
| Questions and sheet titles | 24 / 32 | 600 |
| Section titles, caption on the shape | 22 / 28 | 600 |
| Rows, buttons, body | 16 / 24 | 600 or 400 |
| Chips, small lines | 14 / 20 | 500 or 400 |
| Navigation labels | 12 / 16 | 500, 700 when selected |

Sentence case everywhere. No all-caps labels. Money in lists uses `tabular-nums`.

**Corners:** 4, 8, 12, 16, 20, 28, 32, 48, full. **Spacing:** steps of 4. Side margin is 16px for parts and 24px for text, on every screen without exception.

**Icons:** Material Symbols Rounded, weight 500, 24px. Filled when selected or on a coloured shape, outlined otherwise.

**Light mode only** in this version.

---

## 5. The 3D shape

The whole 3D part is the first block of script in the prototype (`Spring`, `edge`, `Solid`, `studio`, `Stage`). About 140 lines, no image or model files.

**Port it like this**
- Put it in `src/shape/stage.js` **unchanged**, with `import * as THREE from 'three'` at the top. Use `three@0.180.0` exactly.
- Create **one** `Stage` for the whole app, at the root, above the router. Screens never create or destroy it. They only tell it where to go: `stage.move({ x, y, s, rx, ry, rz }, stiffness, damping)`.
- React must not render on every frame. The number, the shadow and the slice icons are moved directly in the `stage.subs` callback, exactly as in the prototype.
- One unit in 3D is one CSS pixel, so `x: 195, y: 260` is a place on the screen.

**How it works**
- The outline is a circle with waves. Three weights (`w0`, `w1`, `w2`) blend the 9, 6 and 4 sided forms, so one form flows into the next.
- It can be cut. `setSlices([{ share, color }])` splits off pieces for bills. `out` pushes a piece away, `lift` raises it, `dock` sends it to a place on screen.
- The material is soft satin, lit by a small studio built in code. No glass, no chrome, no texture.
- The number is real HTML text, not 3D text. It uses the same camera and the same angles as the shape, so it lies on the surface and leans with it. It stays sharp and it can be read by the browser.
- The shape leans a little toward the finger or the mouse.
- A soft shadow under it is a CSS ellipse.

**Performance rules**
- Draw only while something moves. `stage.on` must be `false` when the screen is still. In the prototype the shape costs about 0.25 ms of CPU per frame and one draw call.
- Load three.js separately from the first screen (`import()`), about 175 KB compressed before removing unused parts. Pixel ratio is capped at 2.
- While it loads, and if WebGL is not available, show the same shape as a flat SVG in the same place with the same number. The `blob()` function in the prototype draws it. The app must be fully usable without 3D.
- Pause when the tab is hidden. Handle `webglcontextlost` by showing the SVG and rebuilding on restore.

---

## 6. Motion

**3D springs** (stiffness, damping): the values are written next to every `stage.move` call in the prototype. Keep them.

**CSS**

| Name | Value | Use |
|---|---|---|
| spatial-fast | `350ms cubic-bezier(.42,1.67,.21,.90)` | Press, chips, switch |
| spatial | `500ms cubic-bezier(.38,1.21,.22,1)` | Sheets, navigation bar, FAB |
| spatial-slow | `650ms cubic-bezier(.39,1.29,.35,.98)` | Chart bars, bill icons |
| effects-fast, effects, effects-slow | `150ms`, `200ms`, `300ms`, no overshoot | Colour and opacity |

Things that move may overshoot a little. Colour and opacity never do.

**What each movement tells the user**

| Movement | What it means |
|---|---|
| Shape splits | Part of this is for bills |
| Shape closes | The rest is yours |
| Shape turns one notch and gives a small bounce | Your spend was saved |
| Digits roll | The amount changed |
| Shape changes form and colour | Your situation changed |
| Shape rolls into the top bar | The number is still here while you read |

No movement that means nothing. No loops, no floating at rest, no parallax backgrounds, no confetti.

**Reduced motion:** when the phone asks for it, springs jump to their end value, the intro shows its last step at once, and screens change with a short fade.

---

## 7. The intro

This has to be perfect. It is the first eight seconds, and it must explain the app to someone who has never heard of it.

One shape, four sentences. Text is at the top left, the shape is in the middle, nothing else is on the screen except "Headroom" and "Skip".

| Step | Sentence | What the shape does |
|---|---|---|
| 1. At 0 s | **This is your money.** | Rises from below, tilted, turning slowly. You see that it is thick and solid |
| 2. At 2.1 s | **Some of it is already for bills.** | Three pieces slide out one after another, with a house, wifi and phone icon |
| 3. At 4.6 s | **Headroom keeps that part aside.** | The pieces fly down in front of the shape and line up at the bottom. Their names appear: Rent, Wifi, Phone |
| 4. At 7.1 s | **The rest is yours to spend.** | The pieces fade, the shape closes and turns to face you. The number rolls up from zero: **$85 to spend today** |

On step 4 one more line and two buttons appear:
- "Headroom shows you one number: what you can spend today."
- **Get started** (goes to setup)
- **Look around with sample money** (goes to Today with sample data)

Details
- The words of each sentence rise one after another, 38 ms apart.
- A tap anywhere moves to the next step. "Skip" goes straight to step 4.
- The $85 is a real result from the sample data, not a typed number. If the user presses "Look around", the shape and the number simply move up and become the Today screen. There is no cut.
- It plays on the first visit only. It can be watched again from Settings, "How Headroom works", where the button says "Done".
- There is no separate splash screen before it. The first frame is the intro. Set the PWA background colour to `#DDF5E6` so the phone's own launch screen matches.
- For people who already have data saved, never show the intro. Go straight to Today.

---

## 8. Every screen

### 8.1 Setup: three questions

A wavy progress line at the top with a back arrow. The shape stays above the question and reacts to every answer. One question per screen.

1. **How much is in your account?** Own keypad. The shape grows a little with each digit. Button: Next.
2. **When is your next payday?** A calendar. Past days and today cannot be chosen. Below it: Weekly, 2 weeks, Monthly. The shape turns when a day is picked. Button: Next.
3. **Which bills do you pay?** Eight tiles: Rent, Wifi, Phone, Power, Insurance, Car, Streaming, Other. Tap one, enter the amount, pick the day of the month. The tile turns green with a check and a piece of the shape slides out. Button: "I have no bills", which becomes "Done" after the first bill.

Then the shape closes, grows, moves up and becomes Today.

No sign-in, no notification request, no "all set" page. Setup saves as it goes, so closing the app does not lose answers.

### 8.2 Today

From top to bottom:
1. The day, for example "Wednesday".
2. The shape with the number and "to spend today". After the first spend of the day it says "left today".
3. One sentence.
4. One button.
5. The top of a card with the title "Until payday", just above the navigation bar, on every phone size. This tells people to scroll, and it keeps the first view down to one number.

| State | Number and caption | Sentence | Button |
|---|---|---|---|
| good | $85 to spend today | Your bills are covered until payday. | Add spend |
| low | $12 to spend today | Go easy until payday. | Add spend |
| used | $0 left today | That is all for today. You get more tomorrow. | Add spend |
| short | $205 short | Rent is due on Friday and there is not enough for it. | See my bills |
| no bills yet | $178 to spend today | Add your bills so this number is right. | Add a bill |

**Scrolling.** The shape shrinks, rolls to the left and lands in the top bar, which then reads "$85 to spend today". At the same time a wavy green line draws itself down through the bills to Payday, and each bill icon pops in. All of it follows the finger exactly, forward and back.

**Until payday.** One row per bill, in date order: icon on a small Material shape, name, day in words ("Friday", "Tuesday", then "Fri, Jan 8"), amount in quiet grey. The last row is Payday, without an amount. Then the button "Add a bill". In the short state, the first bill that cannot be paid turns coral and says "Friday, not enough".

Tap a bill to change it. Tap Payday to change the date. The FAB "Add spend" appears only after the main button has scrolled away, so the two are never visible together.

### 8.3 The sheets

Every sheet works the same way: the page clears, the shape moves up above the sheet, and **the number on the shape shows live what the change will do**. This is the best part of the app. The user understands the effect before saving.

| Sheet | Content |
|---|---|
| Add spend | Amount, chips (Food, Coffee, Shopping, Transport, Other), keypad, "Add spend". The shape shrinks as the amount grows and shows what will be left |
| Tap the shape | "Where $85 comes from". The shape opens and the bills slide out. Three rows: In your account, Kept for bills, Days until payday. A fourth, Spent today, only after a spend. One sentence: "What is left after bills is shared evenly across the days until payday." Buttons: Got it, Change my balance |
| Tap the shape when short | "Why you are $205 short". Two rows and "Your bills before payday add up to more than you have." |
| Add a bill | Pick the bill, enter the amount, pick the day |
| Change a bill | Amount with keypad, Save, Change day, Delete |
| Change a spend | Amount with keypad, Save, Delete |
| Change balance | Amount with keypad, Save |
| Change payday | Calendar, Weekly / 2 weeks / Monthly, Save |
| Payday has come (new) | "It is payday. How much came in?" Keypad, already filled with the last pay amount if there is one. Save adds it to the balance and moves payday to the next date |
| Delete everything | "Delete everything?" and what will be lost. Red button, and "Keep it" |

The slices in "Where $85 comes from" use real shares. Bills under 8 percent are drawn together as one slice, and there are never more than three slices.

After every change: the sheet closes, the shape goes home, a snackbar says what happened ("Coffee added", "Rent changed", "Wifi deleted") with **Undo** for four seconds.

Sheets close with the scrim, by dragging down, with the phone's back button, and with Escape. On a laptop, digits, Backspace and Enter work on the keypad.

### 8.4 Spending

A calm screen. Week or Month at the top, one total, one line of words, one chart. Tap a bar to see that day. Tap a row to change or delete it. The FAB is always there.

- Words: "Less than last week", "About the same as last week" (within 10 percent) or "More than last week". Only if there is a real previous week. Otherwise just "This week".
- No praise and no warnings here. Just what happened.
- Empty: "What you add shows up here, day by day."

### 8.5 Settings

Four groups in Material list style: **Your money** (In your account, Payday), **Reminders** (Tell me before I run low), **Help** (How Headroom works), **Your data** (Save a backup, Restore a backup, Delete everything). Then: "Your numbers stay on this phone. There is no account and nothing is uploaded."

- Ask for notification permission only when the user turns the switch on. If it is refused, turn the switch back and say how to allow it.
- Move any working option from the current Menu that is not listed here (currency, first day of the week) into "Your money". Do not lose features.
- If backup does not exist yet, build it as a JSON file to download and read back.

### 8.6 Words

Use these words everywhere, and no others for the same thing: **spend, bill, payday, your account, today, left**. Never use: safe to spend, headroom as a term for money, plan, projected, low point, allocation, cash flow, buffer, surplus.

Short sentences. No exclamation marks. No praise.

---

## 9. Logic

Keep the existing storage: IndexedDB database `headroom`, store `app`, key `data`, with `balance`, `payAmount`, `nextPayday`, `payFrequency`, `bills`, `oneOffs` and the other fields. **Data that is already saved must open without setup.** If a new field is needed, add it with a default and raise `schemaVersion`. Do not rename existing fields. Ignore the old fields for sign-in, permissions and "all set" screens, but do not delete them from saved data.

The answer is calculated in one place:

```
due      = bills that fall from today up to the day before payday
free     = balance - sum(due)
spent    = everything spent today
days     = days from today to payday, at least 1
limit    = floor((free + spent) / days)      always round down
left     = floor(limit - spent)              never show more than there is

state    = free < 0        -> short
           left <= 0       -> used
           limit is small  -> low      (keep the app's current rule if it has one, otherwise under 15)
           else            -> good

first    = go through due bills by date, take each from the balance,
           the first one that makes it negative is the bill named in the sentence
```

- The balance goes down when a spend is added, up when it is deleted. Changing an amount changes the balance by the difference.
- Adding `spent` back before dividing is what keeps the daily limit stable during the day. Do not remove it.
- A bill on payday itself is paid from the new pay, so it is not counted.
- Several bills can have the same name, for example two called Other. Use ids, not names.
- **When a bill's day passes:** first check how the current app handles it. If it does nothing, take the amount from the balance once and show "Rent paid" with Undo. Without this the daily amount jumps up the day after rent, which is wrong.
- **Dates are local dates, never UTC.** Save them as `YYYY-MM-DD`. Read them with `new Date(y, m - 1, d)`, never `new Date('2027-01-14')`. Count days by comparing local midnights and rounding, so clock changes do not matter. A bill on day 31 falls on the last day in shorter months.
- Update the screen when the app comes back to the front and the day has changed.
- Money is formatted with `Intl.NumberFormat` and the user's saved currency. No cents on Today.

---

## 10. What the prototype does not do

It is a real, clickable design, but these parts are for you to build:
- Dates. The prototype pretends today is Wednesday, December 30, 2026. Use the real date.
- Saving. Nothing is stored there.
- Backup, reminders, the payday sheet, bills passing, dragging a sheet down, the back button.
- Fonts and icons offline. The prototype loads them from Google. The app is a PWA, so install them:
  - `@fontsource-variable/google-sans-flex`, import `wght.css`, family name `"Google Sans Flex Variable"`
  - `@material-symbols/svg-500`, for example `rounded/home.svg` and `rounded/home-fill.svg`. Import only the icons used
- Splitting the code into components.

Suggested files:

```
src/shape/stage.js        the 3D code, unchanged
src/shape/Shape.jsx       canvas, number, shadow, slice icons, SVG fallback. Mounted once
src/shape/poses.js        hero, small, in the bar, above a sheet, away
src/logic/today.js        the calculation in section 9, with tests
src/logic/dates.js        local date helpers, with tests
src/ui/                   Button, Fab, Sheet, Keypad, Chips, List, Group, Switch, Snackbar, NavBar, Calendar, Wavy
src/screens/              Intro, Setup, Today, Spending, Settings
src/styles/tokens.css     all variables
```

---

## 11. Phones, access, speed

- Design size 390 x 844. Must also work at 320 x 568, 360 x 640 and 412 x 915, and with the browser bars showing. Use `100dvh` and the safe-area insets. No sideways scrolling, no visible scrollbars.
- On small phones the shape gets smaller and its text with it, but the caption is never under 14px.
- From 600px wide the app sits in a phone frame in the middle of the screen, as in the prototype. Recruiters will open it on a laptop, so this view matters as much as the phone.
- Touch targets at least 44px high, main actions 56px. Only calendar days may go down to 38px, on phones shorter than 600px.
- The canvas and the number on it are hidden from screen readers. The button over the shape says it in words: "You can spend $85 today. See why." The snackbar is a status region. When a sheet opens, focus goes into it, stays in it, and returns after closing.
- Visible focus outline on everything that can be tapped.
- State is never shown by colour alone. The form, the caption and the sentence change too.
- First view usable in under 2 seconds on a mid-range phone. Moving parts at 60 frames per second.

---

## 12. Build in this order

After each step, take screenshots at 390 x 844 next to the same screen of the prototype, fix the differences, show me, and wait for my "ok".

1. **Logic.** `today.js` and `dates.js` with tests: normal, low, used, short, no bills, payday tomorrow, bill on day 31, bill on payday, two bills with the same name, clock change. Nothing visible changes yet.
2. **Tokens, fonts, icons and the basic parts** in `src/ui`.
3. **The shape.** One `Stage` at the root, with the four states, the number and the SVG fallback.
4. **Today**, with all five states and the scroll effect.
5. **The sheets**, with the live number, Undo, change and delete.
6. **Intro**, then **setup**, with the direct move into Today.
7. **Spending and Settings.**
8. **Clean up.** Delete the old splash, capsule, coins, plates, sign-in, alerts, "all set", Plan and Menu screens and everything only they used. Update the PWA colours, the icon and the page title.
9. **Final check** with section 13.

---

## 13. Done when

**Clear**
- [ ] Someone who has never seen the app can say what it does after the intro, in one sentence.
- [ ] Today shows exactly one number before scrolling, at 360 x 640, 390 x 844 and 412 x 915.
- [ ] No screen shows a negative amount.
- [ ] The words from the "never use" list do not appear anywhere.

**Correct**
- [ ] Setup, Today and Settings show the same payday, also with the phone set to a time zone west of UTC.
- [ ] Balance 2,500, bills 1,200 + 60 + 45, payday in 14 days gives **$85**. Adding 24 gives **$61**. Undo gives **$85**.
- [ ] With $85 for today, a spend of 12.50 shows **$72**, not $73.
- [ ] Balance 1,800, bills 700 + 45, payday in 14 days gives **$75**.
- [ ] Balance 1,100 with the first three bills gives **$205 short** and names **Rent**.
- [ ] Old saved data opens straight on Today with the same bills and balance.
- [ ] Every spend and every bill can be changed, deleted and undone.

**Beautiful**
- [ ] Every screen matches the prototype side by side.
- [ ] The shape is one object from the first frame of the intro to Today. It never disappears and reappears between them.
- [ ] Scrolling up and down on Today is smooth and follows the finger in both directions.
- [ ] Side margins, corners and type sizes come only from section 4.

**Solid**
- [ ] No errors in the console. Works offline after the first visit.
- [ ] `stage.on` is `false` when nothing moves.
- [ ] Works with reduced motion, with WebGL turned off, with the keyboard only, and with a screen reader.

---

## 14. Message to paste into Claude Code

```
Read headroom-material-redesign.md fully before you do anything.

First run the command in section 0 to get design/reference.html. Open it in the browser at 390 x 844 and use every screen, including the review links. That file is the design. Match it exactly.

Then read my current code and give me a short list: what stays, what is replaced, what is deleted, and how saved data keeps working. Work on a new branch called material-redesign and do not touch the live site.

Build in the order of section 12, one step at a time. After each step show me your screenshot next to the prototype screenshot, list any difference you can see, fix it, and wait for my ok.

Port the 3D code as it is. Do not redesign, do not add features, and do not add numbers to the screen. If something is unclear, ask me one short question.
```

---

