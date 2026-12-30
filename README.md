# Overprint alphabet

**Live site: [yi-xuen.github.io/3D-overprint-texts](https://yi-xuen.github.io/3D-overprint-texts/)**

- [A to Z](https://yi-xuen.github.io/3D-overprint-texts/) (`index.html`): the whole alphabet
- [Type your own](https://yi-xuen.github.io/3D-overprint-texts/type.html) (`type.html`): type anything and it prints as you type

Letters as chunky 3D blocks in transparent inks that multiply where they overlap, drawn with Three.js.

## Run it

Open `index.html` in a browser. There is no build step or install, and it works offline. Keep all the files together.

To host it on GitHub Pages: Settings → Pages → Deploy from a branch → `main`, `/ (root)`.

## Use it

- Drag to turn the letters.
- Tap a letter to enlarge it (on the A to Z page, you can also press its key). Arrow keys step through, Esc goes back.
- On the typing page, Enter starts a new line. It draws A to Z, accented capitals, 0 to 9 and common punctuation, up to 200 characters. Lowercase prints as capitals.
- Open **Controls** to change inks, print, shape, motion and sparkles. Changes are remembered in your browser.

## Change the defaults

Both pages share `overprint.js` and `style.css`. In `overprint.js`:

- `INKS`: the nine ink colours and the paper
- `GROUPS`: every slider, as `[key, label, min, max, step, default]`
- `GLYPHS`: each letter's outline, wall inks, resting angle and sparkle position
- `EXTRA`: numbers and signs

## Credits

The lettering style is modelled on a poster for the 17th Lahti International Poster Biennial. The letterforms here were drawn from scratch.

Bundled: [Three.js](https://threejs.org) r160 and the Grandstander font. Their licences are in `vendor`.
