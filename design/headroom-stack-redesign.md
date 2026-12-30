# Headroom redesign: "The Stack"

Build spec for Claude Code. Mobile first. Replaces every earlier brief.

**Two files work together. Put both in the repo under `design/`.**

- `headroom-stack-redesign.md` is this file: the rules, values and build order.
- `headroom-reference.html` is a working prototype of every main screen. Open it in a browser and use it. **When this file and your own taste disagree, match the reference.**

Jump straight to any screen in the reference by adding to the address:

| Screen | Add |
|---|---|
| Intro | (nothing) |
| Setup 1, 2, 3 | `?go=s1` `?go=s2` `?go=s3` |
| Home, all states | `?go=home&state=healthy` then `tight`, `short`, `many`, `empty` |
| How it adds up | `?go=explain` |
| Plan, Menu, Patterns | `?go=plan` `?go=menu` `?go=patterns` |
| Add sheet | `?go=home&add=spend` |

---

## 1. What is wrong with the current build

Checked on the local build in a 390 x 844 phone frame.

1. **Home hides the useful part.** The coin picture alone takes about 40% of the screen. The bill list, which is the reason the number is what it is, gets cut off behind the bottom bar.
2. **The coins do not explain anything.** You need a legend to know gold is yours and silver is for bills. With $1,300 safe and $1,200 in bills, the single silver tower looks bigger than the gold. The picture says the opposite of the number.
3. **The same number appears up to three times.** Hero, legend and account row can all say $2,500.
4. **The number is wrong for the first second.** It counts up from zero, so a money app shows $1,917, then $2,033, then the real $2,500. Never show a false amount.
5. **The daily amount rounds up.** $1,300 over 14 days shows as $93. 14 x $93 is $1,302, more than the person has.
6. **The sign-in screen promises something the app does not do.** It offers Apple, Google and email, while Menu says "There's no account and no server."
7. **Up to ten screens sit between opening the app and seeing Home:** the splash, three cards, sign-in, alerts, three setup steps and the number reveal. A founder will leave before that. The new flow has four, or one tap with sample numbers.
8. **The headings look like a toy.** Google Sans Flex is a good font, but it is set in its wide, rounded cut.
9. **The 3D scene adds a 548 KB script** and says nothing about the person's money.

---

## 2. The idea

**Your balance is a stack of plates. Bills sit under the green plate. What is on top is yours.**

```
+--------------------------------+
|  Safe to spend until Jan 13    |   green plate, always on top
|  $1,240                        |
|  $88 a day for 14 days    [ok] |
+--------------------------------+
|  Rent   Fri, Jan 1    -$1,200  |   bill plate
+--------------------------------+
|  Wifi   Tue, Jan 5       -$60  |   bill plate
+--------------------------------+
|  In your account       $2,500  |   white plate, always the base
+--------------------------------+
```

One object answers every question Home needs to answer: what can I spend, what is coming and when, and what is in the bank. No legend, no chart, nothing repeated.

The same object is the 3D illustration. In the intro and in setup it is tilted, and plates land on it one at a time. When setup ends, that same stack turns to face the person and **becomes** the Home screen. That turn is the signature moment of the app. Spend the effort there and keep everything else quiet.

---

## 3. Rules

1. The stack is the only illustration and the only 3D in the app. No coins, sky, clouds, spheres, orbs, confetti or stock art.
2. It is made of real HTML and CSS. No WebGL, no Three.js, no Spline, no rendered images.
3. Every plate is real data. Never add a decorative plate.
4. Many greens, one family. Colour outside green appears only in the "tight" and "short" states.
5. Light mode only for now.
6. Numbers never count up from zero. They roll only when the value really changes.
7. One filled green button per area. It is always the next step.
8. Sentence case everywhere. No all-caps labels and no small label above headings.
9. No charts on Home or Plan. The only chart is in Spending patterns.
10. Do not change how data is stored or how the forecast works, apart from section 11.

---

## 4. Delete first

- The `MoneyStage` 3D scene, its script and its dependencies (three, react-three-fiber or similar).
- All `--sky-*`, `--blue*` and `--gold` colours, and every style that uses them.
- The three onboarding cards, the sign-in screen, the alerts screen and the "your number" screen. The new intro and setup replace them.
- The gold and silver legend, coin-shaped icons and the wide rounded font files.
- Every count-up animation.

---

## 5. Tokens

```css
:root{
  --page:#EEF6F1;  --paper:#FFFFFF;
  --green-50:#E4F3EA; --green-100:#CDEBD8; --green-200:#A6DBBD; --green-400:#3A9B6F;
  --green-600:#0C7A50; --green-700:#0A6844; --green-800:#084F35; --pine:#0A3325;
  --ink:#0B2C20; --soft:#446156; --line:#D5E6DC;
  --tight-1:#935C0B; --tight-2:#6F4405; --short-1:#A3402C; --short-2:#76291B;
  --font:"Google Sans Flex Variable",system-ui,sans-serif;
  --gutter:16px; --nav:76px;
  --safe-t:max(env(safe-area-inset-top),14px); --safe-b:env(safe-area-inset-bottom);
  --spring:linear(0,.0325,.1118,.216,.3298,.4428,.5485,.6431,.725,.7938,.8501,.895,.93,.9565,.976,.9899,.9993,1.0054,1.0089,1.0107,1.0111,1.0107,1.0098,1.0087,1.0074,1.0061,1.005,1.0039,1);
  --t-press:120ms; --t-ui:380ms; --t-pose:760ms;
}
```

How the greens are used:

| Green | Job |
|---|---|
| `--page` | Background of every screen |
| `--paper` | Account plate, list plates, fields |
| `--green-100` | Selected-track backgrounds, secondary buttons, result messages |
| `--green-200` and lighter | Bill plates, darkest first |
| `--green-700` | Main buttons, active tab, the green plate |
| `--pine` | Selected chart bar, selected chip, the Spending patterns row, toast |
| `--ink` / `--soft` | Main text / secondary text |

---

## 6. Type and icons

**Font:** Google Sans Flex (open source, SIL OFL) in its normal width with **no rounding**.

```bash
npm i @fontsource-variable/google-sans-flex @phosphor-icons/react
```

```ts
import '@fontsource-variable/google-sans-flex/wght.css'
```

```css
font-family: 'Google Sans Flex Variable', system-ui, sans-serif;
/* leave font-stretch at 100% and do not set the ROND axis */
```

| Use | Size / line | Weight | Letter spacing |
|---|---|---|---|
| Safe-to-spend number | `clamp(72px, 21.8vw, 88px)` / 1 | 600 | -0.055em |
| Same, 5 digits or more | `clamp(58px, 17.4vw, 70px)` / 1 | 600 | -0.055em |
| Intro headline | 36 / 1.12 | 600 | -0.025em |
| Screen title | 32 / 1.12 | 600 | -0.025em |
| Section title | 20 / 1.25 | 600 | -0.012em |
| Row title, plate label | 17 / 1.4 | 600 (label on green plate 500) | -0.01em |
| Row amount | 18 / 1.4 | 600 | 0 |
| Secondary text | 15 / 1.4 | 400 | 0 |

Amounts in rows, plates and inputs use `font-variant-numeric: tabular-nums lining-nums`. Amounts inside a sentence do not.

**Icons:** Phosphor, 24px, regular weight. Filled only for the active tab. Bold only next to button text. Names: House, CalendarBlank, List, Plus, X, Check, CaretRight, ArrowLeft, Bell, ChartBar, DownloadSimple, UploadSimple, Trash, Warning, TrendDown, Stack. **Bills do not get icons.** The date is more useful, so show the date.

---

## 7. The stack component

Mount it **once**, above the router, so it never unmounts between intro, setup and Home. Screens only change its pose. If it unmounts, the signature transition is lost.

### 7.1 Order and data

Top to bottom: safe plate, bills due before payday (soonest first), account plate.

- 0 to 3 bills: one plate each.
- 4 or more: two soonest, then one plate that says "3 more bills, by Jan 11" with their total.
- Bill plates use these fills in order: `#A6DBBD`, `#BDE5CC`, `#D3EFDE`. Their side edges: `#6DB48F`, `#86C4A2`, `#9DD1B4`.

### 7.2 CSS (tested, use as is)

```css
.scene{position:absolute;inset:0;isolation:isolate;overflow:hidden auto;scrollbar-width:none;background:var(--page)}
.scene::-webkit-scrollbar{display:none}
.light{position:absolute;left:50%;top:0;width:150%;height:560px;transform:translateX(-50%);background:radial-gradient(closest-side,#fff,rgba(255,255,255,0));pointer-events:none;opacity:.9}
.view{position:absolute;left:var(--gutter);right:var(--gutter);top:calc(var(--safe-t) + 62px);height:252px;perspective:1300px;perspective-origin:50% 60%;transition:top var(--t-pose) var(--spring);z-index:2}
.deck{position:absolute;inset:0;transform-style:preserve-3d;transition:transform var(--t-pose) var(--spring);transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))}
.plate{position:absolute;inset:0;border-radius:30px;transform-style:preserve-3d;width:100%;
  transform:translate3d(0,var(--y,0px),var(--z,0px));
  transition:transform var(--t-pose) var(--spring),opacity 260ms;color:var(--ink)}
.face{position:absolute;inset:0;border-radius:inherit;background:var(--fill);overflow:hidden;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.75),inset 0 -1.5px 0 rgba(6,60,40,.16)}
.plate .edge{position:absolute;inset:0;border-radius:inherit;background:var(--side);opacity:0;transition:opacity 200ms}
.iso .edge{opacity:1}
.plate::before{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:0 1px 1px rgba(8,60,40,.10),0 10px 22px -8px rgba(8,60,40,.28);transition:box-shadow var(--t-pose)}
.iso .plate::before{box-shadow:0 0 34px 4px rgba(8,60,40,.20)}
.plate.gone{opacity:0;pointer-events:none}
.solo{transition:opacity 200ms;position:absolute;left:22px;top:58px;font-size:84px;line-height:1;font-weight:600;letter-spacing:-.055em}
.strip{position:absolute;left:0;right:0;bottom:0;height:64px;padding:0 22px;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%}
.strip b{font-weight:600;font-size:17px;letter-spacing:-.01em}
.strip span{font-size:15px;color:#2C5445}
.strip .amt{font-size:18px;font-weight:600;color:var(--ink)}
.strip:active{background:rgba(6,60,40,.06)}
.p-safe{--fill:linear-gradient(200deg,#0F8A59 0%,var(--green-700) 46%,var(--green-800) 100%);--side:#06402B;color:#fff}
.p-safe .face{box-shadow:inset 0 1.5px 0 rgba(255,255,255,.42),inset 0 0 0 1px rgba(255,255,255,.07),inset 0 -2px 0 rgba(0,30,20,.35)}
.p-safe.tight{--fill:linear-gradient(200deg,#9C620D 0%,var(--tight-1) 44%,var(--tight-2) 100%);--side:#573404}
.p-safe.short{--fill:linear-gradient(200deg,#B9503A 0%,var(--short-1) 44%,var(--short-2) 100%);--side:#5E2013}
.p-acct{--fill:#FFFFFF;--side:#BAD0C4}
.gloss{position:absolute;inset:-30%;background:radial-gradient(34% 26% at calc(72% + var(--gx,0)*1%) calc(16% + var(--gy,0)*1%),rgba(255,255,255,.17),rgba(255,255,255,0));pointer-events:none}
.safe{position:absolute;inset:0;padding:24px 24px 22px;display:flex;flex-direction:column;width:100%}
.safe .lab{font-size:17px;font-weight:500;color:#fff;display:flex;justify-content:space-between;align-items:flex-start}
.safe .lab svg{width:26px;height:26px;margin:-1px -2px 0 0}
.safe .big{font-size:clamp(72px,21.8vw,88px);line-height:1;font-weight:600;letter-spacing:-.055em;margin:8px 0 auto -4px;display:flex}
.safe .big.s{font-size:clamp(58px,17.4vw,70px);margin-top:18px}
.safe .foot{display:flex;align-items:center;justify-content:space-between;font-size:17px;font-weight:500}
.tag{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:600;white-space:nowrap;flex:none;background:rgba(0,28,18,.24);padding:6px 12px 6px 9px;border-radius:99px}
.tag svg{width:17px;height:17px}
/* rolling digits: only on change, never from zero */
.roll{display:inline-block;height:1em;overflow:hidden;line-height:1;padding-right:.07em;margin-right:-.07em}
.roll i{display:block;font-style:normal;transition:transform 620ms var(--spring);transform:translateY(calc(var(--d)*-1em))}
.roll i u{display:block;height:1em;text-decoration:none}

/* poses */
.scene[data-pose=iso] .deck{transform:translate3d(var(--dx,0px),var(--dy,0px),0) scale(var(--s,.74)) rotateX(54deg) rotateZ(-36deg)}

```

### 7.3 Poses

All plates are the same size, 252px tall and full width minus 16px each side. A pose only changes `transform`.

| Pose | Stack transform | Plate `--z` | Plate `--y` |
|---|---|---|---|
| Home (flat) | none | `-5px` x index | `64px` x index |
| Intro, setup (tilted) | `scale(s) rotateX(54deg) rotateZ(-36deg)` | `54px` x plates below it | 0 |
| How it adds up (spread) | same tilt, scale .84 | `66px` x plates below it | 0 |

Scale: intro .82, setup .58 to .50, keyboard open .27 to .25.

### 7.4 Thickness

Each plate gets 7 copies of its shape behind it, 1.6px apart in Z, filled with the side colour. That makes a real solid edge. **Add these copies only in the tilted poses and remove them once the stack is flat**, so Home stays light on the phone's graphics memory.

### 7.5 Touch

On Home the stack leans up to 5 degrees toward the finger, and the highlight moves with it. It springs back on release. Do not use the phone's motion sensor: iPhones ask for permission first, and that is not worth a popup.

---

## 8. Screens

### 8.1 Intro (one screen, about 5 seconds)

Headline at the top, tilted stack in the middle, buttons at the bottom. The buttons work from the first frame. Never make people wait.

| Time | Headline | Stack |
|---|---|---|
| 0.0s | Your bank shows you this. | White plate lands with $2,500 on it |
| 1.7s | But bills have already claimed some. | Wifi, then Rent land on top |
| 3.5s | Headroom shows what you can really spend. | Green plate lands with $1,240 |

- Main button: **Get started**, opens setup.
- Text button: **Try it with sample numbers**, fills in the example and goes straight to Home. This is for founders and recruiters. Nobody types their bank balance into a stranger's link.
- When sample numbers are on, Menu shows a row "Clear sample numbers".

People who have already set up skip the intro and open on Home.

### 8.2 Setup (three steps)

Back arrow and a three-part progress bar at the top. Small tilted stack under it, updating live as they type. Main button fixed at the bottom.

1. **What's in your account?** "A rough number is fine." One large amount field. The number also appears on the white plate as they type.
2. **When is payday?** Payday, amount, and Weekly / 2 weeks / Monthly. The green plate lands here.
3. **Which bills are coming?** Chips for Rent, Wifi, Phone, Insurance, Car. Tap one, enter the amount and day, tap **Add this bill**, and a plate slides into the stack. If the bill is due after payday, say so: "Phone saved. It is due after payday, so it does not count yet."

**Finish** turns the stack flat and it becomes Home. No extra "you're all set" screen.

### 8.3 Home

1. Date, 17px semibold. No greeting.
2. The stack.
3. Next paycheck row: date tile, "Wed, in 14 days", +$2,400. Opens Plan.
4. Bottom bar: Home, Plan, Menu, and the green **Add** button.

That is the whole screen. Do not add tips, cards or summaries under it. Empty space is fine.

| Tap | Result |
|---|---|
| Green plate | Opens "How it adds up" |
| Bill plate | Opens that bill in the sheet, with Save and Remove |
| "3 more bills" plate | Opens Plan |
| White plate | Opens the sheet to update the balance |

**States.** The layout never changes. The top plate changes colour and says what is happening.

| State | Plate | Text |
|---|---|---|
| On track | Green | "$88 a day for 14 days" and an "On track" tag |
| Getting tight (use the app's existing rule) | Ochre | "$11 a day for 14 days" and a "Getting tight" tag |
| Short | Clay | "You are short by $160", then "Rent on Jan 1 takes you below zero". A **Review your bills** button appears under the stack |
| No bills yet | Green, no bill plates | "Add your bills so this is right" button appears under the stack |

### 8.4 How it adds up

The stack tilts and spreads apart. One sentence at the top: "$2,500 in your account, minus $1,260 for bills, leaves $1,240." One **Done** button. The bottom bar slides away and comes back.

### 8.5 Plan (where you edit)

White plate with two rows: In your account, Paycheck. Then "Bills before payday" with the total on the right, and a white plate with one row per bill: date tile, name, how often, amount, arrow. Then **Add a bill**. If bills are due after payday, list them in a second group called "After payday". Every row opens the sheet to edit or remove. No picture and no chart.

### 8.6 Menu

1. Dark green row: **Spending patterns**, with a real one-line summary ("$158 in the last 7 days, down $38").
2. White plate: Low balance alerts, Save a backup, Restore a backup, Delete everything (clay text, asks to confirm).
3. Currency and week start.
4. "Your numbers stay on this phone. There is no account and nothing is uploaded."

### 8.7 Spending patterns (the only chart)

Modelled on the phone's screen-time page: Week / Month switch, big total, change against the period before, simple bars, then the selected day's spends, then one line of advice.

- Bars 26px wide, 7px rounded tops, `--green-400`. Selected bar `--pine`.
- Three thin grid lines, with values on the right.
- Tap a bar to select it. The list below changes to that day.
- Less spending: green text and a down arrow. More: ochre text and an up arrow.
- Advice compares two real numbers: "You averaged $23 a day. Your safe amount is $88 a day, so you have room." If they are over: "You averaged $96 a day. Staying under $88 gets you to Jan 13."
- No spends yet: "Log your first spend and it shows up here." with an **Add a spend** button.

### 8.8 Add sheet

Slides up from the bottom, drags down to close. Spend / Bill / Income switch, large amount field, name and date side by side, main button.

Above the button, a live line shows the result **before** they save: "Safe to spend becomes **$1,216**". This is the most useful detail in the app, so do not drop it.

After saving: the sheet closes, then the number on the green plate rolls to its new value, then a toast says "$24 logged" with **Undo**.

---

## 9. Motion

| Moment | What moves | Time |
|---|---|---|
| Plate lands | Drops 260px in Z and fades in, 70ms apart | 760ms |
| Setup or intro to Home | Stack rotates flat while plates slide apart | 760ms |
| Value changes | Only the digits that changed roll | 620ms |
| Screen change | 24px slide and fade | 380ms |
| Sheet | Slides up from the bottom | 460ms |
| Press | Scale .975 | 120ms |

Everything uses `--spring`, a soft spring with almost no overshoot. Animate only `transform` and `opacity`. Nothing loops and nothing moves by itself after it lands. Save and undo give a tiny buzz: `navigator.vibrate?.(8)`.

With `prefers-reduced-motion`, every change is instant and the intro shows its last frame.

---

## 10. Phone details

- Design at 390 x 844. Check 320, 360 and 412 wide, and 640 tall.
- Side margin 16px. Nothing scrolls sideways.
- Use `100dvh`, `viewport-fit=cover` and safe-area insets on the top and the bottom bar.
- Set `interactive-widget=resizes-content` in the viewport tag. When the height drops under 640px (keyboard open), the setup stack shrinks to about 100px so the field and the button both stay visible.
- Touch targets at least 44px. Fields and main buttons 58px.
- Input text 16px or larger, so iPhones do not zoom in.
- `theme-color` is `#EEF6F1`. Make a new app icon from three stacked plates, green on top.
- Text contrast at least 4.5:1. The highlight on the green plate stays in the top right, away from the text.
- Screen readers hear the green plate as: "Safe to spend: $1,240 until Jan 13. Show how this adds up."
- On a computer, show the app in a centred 390 x 844 phone frame on `#CFE0D6`, not stretched.

---

## 11. Fix these in the logic

1. Daily amount uses `Math.floor(safe / days)`, never round.
2. If payday is today, days is 1.
3. When short, show the amount as positive with "You are short by", and name the first bill that takes the balance below zero.
4. Only bills due before the next payday reduce the number.
5. Undo restores the exact previous data, not a reverse calculation.
6. Existing saved data must still load. Do not reset anyone.

---

## 12. What the reference does not do

It is a design target, not production code. It uses a fixed date and example data. Date pickers, editing a bill or the balance from its plate, backup, delete, currency change and dragging the sheet closed are described above but not wired up. Connect these to the app's existing code.

---

## 13. Build order

Commit after each step, then stop and tell me what to check on my phone.

1. **Clean out.** Section 4, then tokens, font and icons.
2. **The stack.** Build it alone on a test route with all poses and all five states. Match the reference before going on.
3. **Home** and How it adds up.
4. **Intro and setup**, using the same mounted stack.
5. **Add sheet**, rolling digits, toast, undo.
6. **Plan, Menu, Spending patterns.**
7. **Phone pass:** sections 10 and 11, small phones, keyboard, reduced motion, app icon. Remove the test route.

---

## 14. Done when

- [ ] A stranger can say what the number means and what to tap next within 5 seconds.
- [ ] Every bill before payday is visible on Home without scrolling at 390 x 844 (up to three plates).
- [ ] The stack never disappears or jumps between the intro, setup and Home.
- [ ] No amount on screen is ever false, even for one frame.
- [ ] No coin, sky, blue, gold or purple anywhere in the code or on screen.
- [ ] No WebGL library in the bundle.
- [ ] "Try it with sample numbers" reaches Home in one tap.
- [ ] Setup works with the keyboard open on a real phone.
- [ ] The intro and the turn into Home are smooth on a real mid-range Android phone.
- [ ] Side by side with the reference at 390px, the screens match.

---

## 15. Paste this into Claude Code

> Read `design/headroom-stack-redesign.md` fully, then open `design/headroom-reference.html` in a browser at 390 x 844 and look at every screen using the links in the file. Take screenshots of the reference so you have a target. Ignore every earlier design brief in this repo.
>
> We are replacing the current blue sky and coins design. The new idea is one object, a stack of green plates, that is the intro animation, the setup progress and the Home screen. Match the reference exactly: colours, sizes, spacing, words and motion. Do not add decoration, extra cards or new copy.
>
> Before you write code, tell me in a short list: which files you will delete, which you will change, and where you will mount the stack so it stays alive between the intro, setup and Home.
>
> Then do step 1 of the build order only. Commit it, stop, and tell me what to check. After every step, take a 390 x 844 screenshot of your version, compare it with the reference, and fix the differences before you show me. Keep my saved data and the forecast logic working, apart from the fixes in section 11.
