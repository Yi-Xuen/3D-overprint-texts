# Overprint alphabet

The letters A to Z as chunky 3D blocks in transparent inks that multiply where they overlap, drawn with Three.js.

## Run it

Open `index.html` in a browser. There is no build step or install, and it works offline. Keep the `vendor` folder next to it.

To host it on GitHub Pages: Settings → Pages → Deploy from a branch → `main`, `/ (root)`.

## Use it

- Drag to turn the letters.
- Tap a letter or press its key to enlarge it. Arrow keys step through, Esc goes back.
- Open **Controls** to change inks, print, shape, motion and sparkles. Changes are remembered in your browser.

## Change the defaults

Everything is in `index.html`:

- `INKS`: the nine ink colours and the paper
- `GROUPS`: every slider, as `[key, label, min, max, step, default]`
- `GLYPHS`: each letter's outline, wall inks, resting angle and sparkle position

## Credits

The lettering style is modelled on a poster for the 17th Lahti International Poster Biennial. The letterforms here were drawn from scratch.

Bundled: [Three.js](https://threejs.org) r160 and the Grandstander font. Their licences are in `vendor`.
