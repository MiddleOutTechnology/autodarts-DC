# Autodarts to DartConnect

A Chrome extension that enters your Autodarts throws into DartConnect's 501 scorer.

It reads throws from the Autodarts Board Manager on your own network. When you pull your darts, it types the turn total into DartConnect, checks it, and presses ENTER.

This is an unofficial project, not affiliated with Autodarts or DartConnect. Try it in a practice match first, and check with your league and DartConnect before using it for official matches.

> **501 only for now.** Cricket isn't supported and hasn't been tested.

**New here? Follow the [step-by-step how-to](HOWTO.md).**

## Install

1. Download this repository (**Code > Download ZIP**) and unzip it somewhere permanent.
2. In Chrome, open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.
4. Click the extension's icon, enter your Board Manager address, such as `http://192.168.1.50:3180`, and click **Save and test**.
5. Reload your DartConnect tab. The Autodarts panel appears at the bottom right.

If Autodarts runs on the same computer, the default address, `http://127.0.0.1:3180`, should work as it is.

## What it does

| Turn | What happens |
| --- | --- |
| Score | Entered when you pull your darts |
| Bust | Entered when you pull your darts, or straight away with the **Bust** button |
| No score | Presses MISS when you pull your darts |
| Checkout | Left for you to enter in DartConnect |
| Unreadable dart or dropped connection | Left for you to enter |

If DartConnect doesn't show the expected result, auto scoring pauses and the panel says what to check. Fix the score in DartConnect, then press **Resume**.

## Good to know

- Pause auto scoring before warm-up throws. With a match open, they count as real turns.
- Keep only one DartConnect tab open with the extension. Each open tab enters the same throws.
- Only straight-in, double-out 501 is supported. Pause auto scoring for Cricket or any other game.
- A turn already in the board when the page loads is skipped.
- It depends on DartConnect's current page layout, so a DartConnect update can break it.

## Privacy

The extension talks only to your Board Manager and the open DartConnect page. **Copy page layout** puts the labels on the DartConnect screen, including player names, on your clipboard for troubleshooting. Nothing is sent anywhere.

## Files

- `background.js`: reads the Board Manager (`GET /api/state`)
- `turns.js`: turns board readings into darts and turns
- `x01.js`: reads and presses DartConnect's 501 keypad
- `panel.js`: the on-page panel and auto scoring
- `popup.html`, `popup.js`: the address setting
