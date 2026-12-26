# How to score DartConnect with Autodarts

> **Works with 501 and Cricket.** Cricket is new, so try it in a practice game first. Click **Pause** in the panel before playing any other game.

Setup takes a few minutes, and you only do it once. After that you just throw, pull your darts, and DartConnect keeps up.

## Before you start

You need:

- An Autodarts board that is set up and detecting throws
- Chrome on a computer on the same network as the board
- A DartConnect login at [app.dartconnect.com](https://app.dartconnect.com/)

## Set it up

1. On the main page of this repository, click **Code > Download ZIP**.
2. Unzip it and move the folder somewhere it can stay. Chrome loads it from there every time.
3. In Chrome, go to `chrome://extensions` and turn on **Developer mode** at the top right.
4. Click **Load unpacked** and choose the folder that contains `manifest.json`.
5. Click the puzzle-piece icon in Chrome's toolbar, then **Autodarts to DartConnect**.
6. Enter your Board Manager address and click **Save and test**. This is the address you open in a browser to see the Autodarts Board Manager, ending in `:3180`.

   <img src="docs/address.png" width="298" alt="Box for entering the Board Manager address, with a Save and test button">

7. Open DartConnect, or reload it if it was already open. The Autodarts panel appears at the bottom right. A green dot means it can see your board.

## Play a match

1. Click **Pause** in the panel while you warm up. Otherwise your practice throws count.
2. Start a match in DartConnect: Cricket, or straight-in, double-out 501.
3. Make sure the board is empty, then click **Resume**.
4. Throw. Each dart shows in the panel as it lands.

   <img src="docs/panel-scoring.png" width="252" alt="Panel showing two darts, the running total and the last three turns">

5. Pull your darts. The score goes into DartConnect and it moves to the next player.

**Bust:** click the **Bust** button as soon as it appears, or just pull your darts.

<img src="docs/panel-bust.png" width="252" alt="Panel showing a bust on the first dart with a Bust button">

**Checkout:** enter it in DartConnect yourself *before* you pull your darts.

**A dart shows wrong in the panel:** enter the right score in DartConnect yourself *before* you pull your darts. The extension sees the turn is already in and skips it.

## Cricket

Cricket works the same way: throw, then pull your darts. The panel counts marks instead of points, and darts that don't count are left out.

Use the layout with **D** and **T** buttons beside each number. Don't switch to Standard Scoring.

## If something isn't right

| What you see | What to do |
| --- | --- |
| No panel in DartConnect | Reload the DartConnect tab, and check the extension is turned on in `chrome://extensions`. |
| "Can't reach Board Manager" | Check the board's computer is on, then check the address by clicking the extension's icon. |
| "Board detection is stopped" | Start detection in the Autodarts Board Manager. |
| "Check DartConnect" or "Not entered" | Auto scoring has paused itself. Fix the score in DartConnect, then click **Resume**. |
| "Possible checkout" | Enter that turn in DartConnect. |
| The panel still shows darts after you pull them | Click **Reset** in the Board Manager, then check the score in DartConnect. |
| Every turn is entered twice | Close any other DartConnect tabs, on every computer that has the extension. |
| The panel covers something | Drag it by its title bar. |

When auto scoring is paused, the button turns orange:

<img src="docs/panel-paused.png" width="252" alt="Panel with an orange button that says auto scoring is paused">

## Update to a new version

1. Download the ZIP again and replace the files in your folder.
2. In `chrome://extensions`, click the reload arrow on the extension.
3. Reload the DartConnect tab while the board is empty.
