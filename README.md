# THE ADDRESS

`index.html` is the whole game: flat screen, phone and VR. `src/` holds the source; `python3 src/build.py` rebuilds it.

## Playing in VR

Headset browsers only start VR on `https://` pages or `localhost`, so a copied file will not do it.

**Play it online:** https://theunknoendude4493.github.io/the-address/ (once GitHub Pages is switched on for this repository).

**Host it yourself.** Put `index.html` on any HTTPS host (GitHub Pages, itch.io, Netlify), open the address in the headset browser, choose "Enter VR".

**Or test over USB** (Quest, developer mode on):

    cd the-address
    python3 -m http.server 8000 --bind 127.0.0.1
    adb reverse tcp:8000 tcp:8000

Then open `http://localhost:8000` in the headset browser.

**PC headsets:** run the same server and open `http://localhost:8000` in Chrome or Edge with SteamVR or Link running.

## VR controls

| | |
|---|---|
| Push off with your palms | move; anything solid works |
| Trigger or pinch | click the screen, use things |
| Trigger and drag, or stick | scroll |
| Right stick | turn 30 degrees |
| A / X | back to the chair |
| B / Y | pause |
| Slap a door | shut it |

Movement tuning (throw strength, top speed, body size) is at the top of `src/locomotion.js`.
