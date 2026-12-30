// Shared by index.html (A to Z) and type.html (type your own, <body data-type>).
{
const TYPING = 'type' in document.body.dataset;
const $ = id => document.getElementById(id);

/* ---------- Settings: every control in the panel ---------- */
const INKS = {p: ['Ink 1', '#fb5f9f'], m: ['Ink 2', '#ab1f82'], o: ['Ink 3', '#fb5208'], y: ['Ink 4', '#fee500'], g: ['Ink 5', '#9cc91c'], G: ['Ink 6', '#0d9433'], t: ['Ink 7', '#08beb4'], b: ['Ink 8', '#15568a'], c: ['Ink 9', '#ea1650'], paper: ['Paper', '#fefef8']};
const SLOT = Object.keys(INKS).filter(k => k !== 'paper');
// [key, label, min, max, step, default]
const GROUPS = {
  Print: [['show', 'Hidden faces show through', 0, 1, .01, .5], ['shade', 'Ink gradient', 0, 1.5, .01, 1], ['grain', 'Grain', 0, .3, .005, .085]],
  Shape: [['depth', 'Depth', 2, 100, 1, 42], ['back', 'Back size', .4, 1.4, .01, .9], ['lean', 'Lean', -.5, .5, .01, .13], ['wobble', 'Edge wobble', 0, 4, .1, .9], ['pose', 'Resting angle', 0, 2, .01, 1], ['vary', 'Size variety', 0, .8, .01, .3]],
  Motion: [['sway', 'Sway amount', 0, 5, .1, 1], ['pace', 'Sway speed', 0, 5, .1, 1], ['spring', 'Spring speed', 5, 150, 1, 48], ['bounce', 'Bounce', 0, .9, .01, .28], ['ripple', 'Ripple between letters', 0, .9, .01, .45], ['zoom', 'Zoom speed', 1, 20, .5, 7]],
  Sparkles: [['often', 'How often', 0, 1, .01, .35], ['star', 'Sparkle size', 0, 60, 1, 23], ['twinkle', 'Twinkle', 0, .8, .01, .2]]
};
const SLIDERS = Object.values(GROUPS).flat();
const defaults = () => ({overlap: true, ...Object.fromEntries(SLIDERS.map(c => [c[0], c[5]])), ink: Object.fromEntries(Object.entries(INKS).map(([k, v]) => [k, v[1]]))});
const S = defaults();
try {
  const old = JSON.parse(localStorage.getItem('overprint-settings') || '{}');
  for (const [k, , lo, hi] of SLIDERS) if (Number.isFinite(old[k])) S[k] = Math.min(hi, Math.max(lo, old[k]));
  if (typeof old.overlap === 'boolean') S.overlap = old.overlap;
  for (const k in INKS) if (/^#[0-9a-f]{6}$/i.test(old.ink?.[k])) S.ink[k] = old.ink[k];
} catch {}
const rgb = hex => new THREE.Vector3(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));

// The panel is the same on both pages.
document.body.insertAdjacentHTML('beforeend', `<aside id="panel" aria-label="Controls" hidden>
<div class="head"><h1>Controls</h1><button id="close">Close</button></div>
<h2>Inks</h2>
<div class="inks" id="inks"></div>
<div class="acts"><button id="shuffle">Shuffle inks</button></div>
<label class="check"><input type="checkbox" id="s-overlap">Let inks overlap</label>
<div id="sliders"></div>
<div class="acts"><button id="reset">Reset all</button><button id="copy">Copy settings</button></div>
</aside>`);

/* ---------- Letters ----------
   w: width. s: pieces as [front ink, path]; several pieces = overlapping strokes.
   Walls take ink by the way they face: t(op) r(ight) b(ottom) l(eft), cycling through the string.
   rot: resting pose [x, y]. star: sparkle positions on the front face. */
const GLYPHS = {
A:{w:100,s:[['m','M0 0L30 0L35 20L65 20L70 0L100 0L69 100L31 100Z M41 42L59 42L53 74L47 74Z']],t:'t',r:'ot',b:'oy',l:'yo',rot:[.36,-.42],star:[[50,86]]},
B:{w:90,s:[['p','M0 0L50 0C80 0 90 14 90 29C90 42 82 50 72 53C80 57 84 65 84 75C84 92 72 100 48 100L0 100Z M29 21L48 21C58 21 61 25 61 31C61 37 57 41 48 41L29 41Z M29 62L46 62C54 62 56 66 56 70C56 76 53 79 46 79L29 79Z']],t:'tm',r:'to',b:'oy',l:'cy',rot:[.3,-.36],star:[[16,88]]},
C:{w:90,s:[['g','M90 36C86 12 70 -2 46 -2C16 -2 0 20 0 50C0 80 18 102 47 102C70 102 85 88 89 66L60 62C58 72 54 77 46 77C34 77 30 66 30 50C30 34 35 23 46 23C55 23 60 29 61 40Z']],t:'yt',r:'oG',b:'Go',l:'tG',rot:[.32,.42],star:[[26,87]]},
D:{w:92,s:[['o','M0 0L42 0C76 0 92 20 92 50C92 80 76 100 42 100L0 100Z M29 24L40 24C56 24 62 34 62 50C62 66 56 76 40 76L29 76Z']],t:'yp',r:'yt',b:'cy',l:'Gt',rot:[.28,-.44],star:[[72,76]]},
E:{w:78,s:[['m','M0 0L78 0L78 25L29 25L29 39L68 39L68 62L29 62L29 75L76 75L76 100L0 100Z']],t:'ytg',r:'ogt',b:'op',l:'G',rot:[.44,-.38],star:[[14,84]]},
F:{w:76,s:[['t','M0 0L29 0L29 34L66 34L66 58L29 58L29 74L76 74L76 100L0 100Z']],t:'oy',r:'yp',b:'bG',l:'b',rot:[.4,-.46],star:[[13,56]]},
G:{w:92,s:[['p','M90 52L90 14C78 3 64 -2 47 -2C16 -2 0 20 0 50C0 80 18 102 48 102C70 102 84 91 88 72L59 66C57 73 54 77 47 77C35 77 30 66 30 50C30 33 36 22 49 22C54 22 58 23 62 26L62 32L46 32L46 52Z']],t:'tyo',r:'ty',b:'oc',l:'mt',rot:[.34,.4],star:[[22,82]]},
H:{w:94,s:[['t','M0 0L30 0L30 100L0 100Z'],['o','M14 37L80 37L80 64L14 64Z'],['y','M64 0L94 0L94 100L64 100Z']],t:'tpo',r:'oG',b:'Go',l:'bo',rot:[.4,-.42],star:[[79,86]]},
I:{w:31,s:[['m','M0 0L31 0L31 100L0 100Z']],t:'o',r:'t',b:'b',l:'y',rot:[.4,-.62],star:[[16,82]]},
J:{w:69,s:[['y','M37 100L67 100L67 36C67 11 54 -2 32 -2C12 -2 0 9 -2 32L27 37C27 28 29 23 32 23C36 23 37 27 37 36Z']],t:'to',r:'yG',b:'og',l:'oG',rot:[.34,.5],star:[[52,86]]},
K:{w:98,s:[['m','M0 0L30 0L30 100L0 100Z'],['y','M18 30L42 22L96 100L60 100Z'],['o','M36 58L58 76L98 0L62 0Z']],t:'tyo',r:'og',b:'cp',l:'mo',rot:[.36,-.4],star:[[15,84]]},
L:{w:74,s:[['g','M0 0L74 0L74 26L30 26L30 100L0 100Z']],t:'yp',r:'pc',b:'G',l:'t',rot:[.42,-.44],star:[[15,84]]},
M:{w:112,s:[['o','M0 0L28 0L28 100L0 100Z'],['p','M0 100L32 100L56 50L80 100L112 100L69 10L43 10Z'],['t','M84 0L112 0L112 100L84 100Z']],t:'yop',r:'ty',b:'cb',l:'my',rot:[.34,-.36],star:[[14,58]]},
N:{w:92,s:[['p','M0 0L28 0L28 100L0 100Z'],['t','M0 100L32 100L92 0L60 0Z'],['m','M64 0L92 0L92 100L64 100Z']],t:'oct',r:'mt',b:'cb',l:'co',rot:[.38,.38],star:[[78,62]]},
O:{w:98,s:[['y','M49 -2C80 -2 98 18 98 50C98 82 80 102 49 102C18 102 0 82 0 50C0 18 18 -2 49 -2Z M49 24C36 24 31 34 31 50C31 66 36 76 49 76C62 76 67 66 67 50C67 34 62 24 49 24Z']],t:'to',r:'pG',b:'om',l:'Go',rot:[.36,-.44],star:[[22,79]]},
P:{w:86,s:[['b','M0 0L30 0L30 32L48 32C74 32 86 45 86 66C86 88 74 100 48 100L0 100Z M30 55L46 55C54 55 57 59 57 66C57 73 54 77 46 77L30 77Z']],t:'yo',r:'to',b:'mp',l:'t',rot:[.38,-.42],star:[[15,86]]},
Q:{w:98,s:[['m','M49 -2C80 -2 98 18 98 50C98 82 80 102 49 102C18 102 0 82 0 50C0 18 18 -2 49 -2Z M49 24C36 24 31 34 31 50C31 66 36 76 49 76C62 76 67 66 67 50C67 34 62 24 49 24Z'],['g','M46 34L70 42L104 -6L74 -14Z']],t:'yG',r:'oy',b:'cG',l:'tG',rot:[.34,.42],star:[[74,81]]},
R:{w:92,s:[['g','M0 0L30 0L30 38L48 38C74 38 86 49 86 69C86 90 74 100 48 100L0 100Z M30 59L46 59C54 59 57 63 57 69C57 75 54 78 46 78L30 78Z'],['o','M32 52L62 52L94 0L60 0Z']],t:'tp',r:'yc',b:'Gy',l:'Gp',rot:[.38,-.4],star:[[15,86]]},
S:{w:90,s:[['o','M86 72L58 66C56 73 52 78 43 78C35 78 31 75 31 70C31 64 38 62 50 59C74 53 88 46 88 28C88 9 70 -2 45 -2C18 -2 2 10 -1 32L29 36C31 26 36 21 46 21C54 21 59 24 59 29C59 35 52 37 40 40C16 46 2 53 2 71C2 90 20 102 44 102C68 102 83 92 86 72Z']],t:'tym',r:'y',b:'yp',l:'pt',rot:[.34,-.5],star:[[20,84]]},
T:{w:88,s:[['p','M29 0L59 0L59 73L88 73L88 100L0 100L0 73L29 73Z']],t:'g',r:'mt',b:'mb',l:'to',rot:[.42,-.36],star:[[74,87]]},
U:{w:90,s:[['t','M0 100L30 100L30 38C30 28 34 23 45 23C56 23 60 28 60 38L60 100L90 100L90 36C90 12 74 -2 45 -2C16 -2 0 12 0 36Z']],t:'yo',r:'mb',b:'mG',l:'pm',rot:[.38,.46],star:[[75,84]]},
V:{w:96,s:[['m','M0 100L31 100L63 0L34 0Z'],['g','M65 100L96 100L63 0L34 0Z']],t:'ty',r:'ot',b:'cG',l:'cy',rot:[.36,-.42],star:[[18,86]]},
W:{w:126,s:[['p','M0 100L28 100L50 0L22 0Z'],['o','M50 88L76 88L50 0L22 0Z'],['y','M50 88L76 88L104 0L76 0Z'],['t','M98 100L126 100L104 0L76 0Z']],t:'yot',r:'mtG',b:'cb',l:'cy',rot:[.34,-.36],star:[[111,88]]},
X:{w:98,s:[['t','M0 100L34 100L98 0L64 0Z'],['o','M64 100L98 100L34 0L0 0Z']],t:'yp',r:'ym',b:'Gc',l:'bo',rot:[.36,.42],star:[[74,80]]},
Y:{w:96,s:[['g','M0 100L32 100L63 40L33 40Z'],['p','M64 100L96 100L63 40L33 40Z'],['o','M33 0L63 0L63 50L33 50Z']],t:'to',r:'yt',b:'cy',l:'Gm',rot:[.4,-.44],star:[[79,87]]},
Z:{w:88,s:[['c','M0 100L86 100L86 78L38 25L88 25L88 0L-2 0L-2 22L47 75L0 75Z']],t:'yp',r:'oy',b:'mt',l:'ot',rot:[.42,-.4],star:[[70,86]]}
};
const AZ = Object.keys(GLYPHS);

/* ---------- Numbers and signs ----------
   [width, [pieces], sparkle position]. They borrow their inks and resting angle from the letters. */
const dot = (x, y, w = 28, h = 27) => `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`;
const EXTRA = {
0:[84,['M42 -2C70 -2 84 18 84 50C84 82 70 102 42 102C14 102 0 82 0 50C0 18 14 -2 42 -2Z M42 24C32 24 29 34 29 50C29 66 32 76 42 76C52 76 55 66 55 50C55 34 52 24 42 24Z'],[18,80]],
1:[50,['M20 0L50 0L50 100L30 100L0 78L0 54L20 67Z'],[36,84]],
2:[82,['M0 0L82 0L82 25L42 25C60 38 81 50 81 71C81 91 65 102 41 102C18 102 3 90 0 68L28 64C30 73 34 78 41 78C48 78 52 75 52 69C52 56 30 44 0 20Z'],[65,82]],
3:[80,['M0 28C3 8 18 -2 39 -2C64 -2 80 10 80 29C80 41 74 49 63 53C72 57 77 64 77 74C77 92 62 102 40 102C19 102 6 92 2 75L29 69C31 75 34 79 40 79C46 79 49 76 49 71C49 65 45 62 36 62L28 62L28 42L37 42C47 42 51 38 51 31C51 25 47 21 40 21C33 21 29 25 27 33Z'],[62,84]],
4:[88,['M48 0L76 0L76 20L88 20L88 43L76 43L76 100L42 100L0 42L0 20L48 20Z M48 43L27 43L48 73Z'],[62,86]],
5:[80,['M0 26C4 8 18 -2 39 -2C65 -2 80 12 80 34C80 55 66 67 46 67C40 67 35 66 31 64L32 76L74 76L74 100L7 100L3 40L28 36C31 42 35 45 40 45C47 45 51 41 51 33C51 26 47 22 40 22C34 22 30 25 28 31Z'],[18,87]],
6:[82,['M82 33C82 11 66 -2 41 -2C14 -2 0 16 0 46C0 82 18 102 48 102C60 102 69 99 76 94L66 72C61 76 56 78 50 78C39 78 32 72 30 62C35 66 41 68 48 68C69 68 82 54 82 33Z M41 21C49 21 54 25 54 33C54 41 49 45 41 45C34 45 29 41 29 33C29 25 34 21 41 21Z'],[20,80]],
7:[82,['M0 100L82 100L82 78L42 0L10 0L48 74L0 74Z'],[66,86]],
8:[84,['M42 -2C68 -2 84 9 84 29C84 41 78 49 68 53C76 57 80 64 80 74C80 92 65 102 42 102C19 102 4 92 4 74C4 64 8 57 16 53C6 49 0 41 0 29C0 9 16 -2 42 -2Z M42 20C33 20 28 24 28 31C28 38 33 42 42 42C51 42 56 38 56 31C56 24 51 20 42 20Z M42 62C35 62 31 65 31 71C31 77 35 80 42 80C49 80 53 77 53 71C53 65 49 62 42 62Z'],[20,86]],
9:[82,['M0 67C0 89 16 102 41 102C68 102 82 84 82 54C82 18 64 -2 34 -2C22 -2 13 1 6 6L16 28C21 24 26 22 32 22C43 22 50 28 52 38C47 34 41 32 34 32C13 32 0 46 0 67Z M41 79C33 79 28 75 28 67C28 59 33 55 41 55C48 55 53 59 53 67C53 75 48 79 41 79Z'],[64,84]],
'.':[28,[dot(0, 0)]],
',':[28,['M0 27L28 27L28 2L10 -22L0 -22L7 0L0 0Z']],
':':[28,[dot(0, 6), dot(0, 56)]],
';':[28,['M0 27L28 27L28 2L10 -22L0 -22L7 0L0 0Z', dot(0, 56)]],
'!':[32,['M0 100L32 100L26 36L6 36Z', dot(2, 0)],[16,86]],
'?':[78,['M26 34L54 34C54 46 78 50 78 72C78 92 62 102 40 102C18 102 3 91 0 70L28 66C30 74 34 78 40 78C46 78 49 75 49 70C49 60 26 56 26 34Z', dot(26, 0)],[62,84]],
"'":[28,['M0 104L28 104L22 66L6 66Z']],
'"':[62,['M0 104L28 104L22 66L6 66Z', 'M34 104L62 104L56 66L40 66Z']],
'-':[50,[dot(0, 37, 50, 26)]],
'_':[80,[dot(0, -8, 80, 22)]],
'+':[74,[dot(0, 38, 74, 25), dot(24, 13, 26, 75)]],
'=':[74,[dot(0, 20, 74, 24), dot(0, 56, 74, 24)]],
'*':[60,[dot(22, 52, 16, 52), 'M11 58L56 84L48 98L3 72Z', 'M49 58L4 84L12 98L57 72Z']],
'/':[66,['M0 -6L26 -6L66 106L40 106Z']],
'\\':[66,['M40 -6L66 -6L26 106L0 106Z']],
'(':[40,['M40 104L16 104C4 84 0 68 0 49C0 30 4 14 16 -6L40 -6C31 14 28 30 28 49C28 68 31 84 40 104Z']],
')':[40,['M0 104L24 104C36 84 40 68 40 49C40 30 36 14 24 -6L0 -6C9 14 12 30 12 49C12 68 9 84 0 104Z']],
'#':[94,['M14 0L34 0L46 100L26 100Z', 'M50 0L70 0L82 100L62 100Z', dot(0, 20, 88, 20), dot(6, 60, 88, 20)]],
'&':[100,['M36 -2C58 -2 72 10 72 28C72 46 58 58 36 58C14 58 0 46 0 28C0 10 14 -2 36 -2Z M36 20C30 20 26 23 26 28C26 33 30 36 36 36C42 36 46 33 46 28C46 23 42 20 36 20Z', 'M38 50C54 50 64 60 64 76C64 92 54 102 38 102C22 102 12 92 12 76C12 60 22 50 38 50Z M38 68C33 68 31 71 31 76C31 81 33 84 38 84C43 84 45 81 45 76C45 71 43 68 38 68Z', 'M30 56L56 56L100 0L68 0Z', 'M62 14L74 4L100 42L84 52Z'],[23,90]],
'@':[106,['M53 -8C88 -8 106 14 106 48C106 84 86 106 53 106C20 106 0 84 0 48C0 14 20 -8 53 -8Z M53 12C32 12 21 26 21 48C21 72 32 86 53 86C74 86 85 72 85 48C85 26 74 12 53 12Z', 'M50 26C63 26 70 34 70 49C70 64 63 72 50 72C37 72 30 64 30 49C30 34 37 26 50 26Z M50 42C46 42 45 45 45 49C45 53 46 56 50 56C54 56 55 53 55 49C55 45 54 42 50 42Z', dot(62, 26, 32, 18)],[24,86]],
'%':[104,['M23 52C38 52 46 61 46 77C46 93 38 102 23 102C8 102 0 93 0 77C0 61 8 52 23 52Z M23 68C19 68 18 71 18 77C18 83 19 86 23 86C27 86 28 83 28 77C28 71 27 68 23 68Z', 'M81 -2C96 -2 104 7 104 23C104 39 96 48 81 48C66 48 58 39 58 23C58 7 66 -2 81 -2Z M81 14C77 14 76 17 76 23C76 29 77 32 81 32C85 32 86 29 86 23C86 17 85 14 81 14Z', 'M14 0L36 0L90 100L68 100Z']],
'♥':[90,['M45 -2C20 18 0 38 0 66C0 88 12 102 28 102C37 102 42 97 45 90C48 97 53 102 62 102C78 102 90 88 90 66C90 38 70 18 45 -2Z'],[24,82]]
};
EXTRA.$ = [90, [GLYPHS.S.s[0][1], dot(35, -14, 18, 128)], [20, 84]];
Object.keys(EXTRA).forEach((ch, n) => {
  const [w, pieces, star] = EXTRA[ch], skin = GLYPHS[AZ[(n * 7 + 1) % 26]];
  GLYPHS[ch] = {...skin, w, s: pieces.map((d, j) => ['poytgmc'[(n * 3 + j * 2) % 7], d]), star: star ? [star] : []};
});
// Accents, drawn above a capital around x = 0.
const ACCENTS = {
  '\u0308': [[-32, 112, 24, 22], [8, 112, 24, 22]].map(a => dot(...a)),
  '\u0301': ['M-14 110L6 110L26 138L-4 138Z'], '\u0300': ['M14 110L-6 110L-26 138L4 138Z'],
  '\u0302': ['M-34 110L-10 110L0 120L10 110L34 110L14 138L-14 138Z'], '\u030C': ['M-34 138L-10 138L0 128L10 138L34 138L14 110L-14 110Z'],
  '\u0303': ['M-32 112L-10 118L8 110L32 120L32 138L10 130L-8 138L-32 130Z'], '\u0304': [dot(-28, 113, 56, 18)],
  '\u030A': ['M0 106C14 106 21 112 21 123C21 134 14 140 0 140C-14 140 -21 134 -21 123C-21 112 -14 106 0 106Z M0 116C-5 116 -7 118 -7 123C-7 128 -5 130 0 130C5 130 7 128 7 123C7 118 5 116 0 116Z']
};
const move = (d, dx) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${+x + dx} ${y}`);
// Text to drawable characters: ' ' and '\n' stay, anything without a shape goes to `missing`.
const SWAP = {'‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '...', '❤': '♥', '×': 'X', 'Ø': 'O', 'Æ': 'AE', 'Œ': 'OE', 'Ł': 'L', 'Đ': 'D', '\t': ' ', '\u00a0': ' '};
function glyphs(text) {
  const out = [], missing = new Set();
  for (const raw of text.toUpperCase().normalize('NFC')) {
    for (const c of SWAP[raw] ?? raw) {
      if (/[\s]/.test(c) || GLYPHS[c]) { out.push(c); continue; }
      const [base, ...marks] = c.normalize('NFD');
      if (AZ.includes(base) && marks.length) {
        const g = GLYPHS[base], top = marks.flatMap(m => ACCENTS[m] || []);
        GLYPHS[c] = {...g, tall: top.length > 0, s: [...g.s, ...top.map((d, j) => ['oyt'[(base.charCodeAt(0) + j) % 3], move(d, g.w / 2)])]};
        out.push(c);
      } else if (!/[\uFE0F\u200D]/.test(c)) missing.add(c);
    }
  }
  return {out, missing: [...missing]};
}
const ROWS = ['ABCDEFGHI JKLMNOPQR STUVWXYZ', 'ABCDEF GHIJKLM NOPQRST UVWXYZ', 'ABCDE FGHIJK LMNOP QRSTU VWXYZ', 'ABC DEFGH IJKLM NOPQ RSTUV WXYZ', 'ABC DEFG HIJK LMN OPQR STUV WXYZ', 'AB CDEF GHI JKLM NOP QRST UVW XYZ'].map(r => r.split(' '));

/* ---------- Geometry ---------- */
const hash = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

// Path to contours of points; every point remembers the wall that starts at it.
function parse(d) {
  const out = []; let pts, x, y, seg = 0;
  for (const [, cmd, args] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const a = args.trim().split(/\s+/).map(Number);
    if (cmd === 'M') { pts = []; out.push(pts); [x, y] = a; pts.x0 = x; pts.y0 = y; continue; }
    const curve = cmd === 'C', [ex, ey] = curve ? a.slice(4) : cmd === 'L' ? a : [pts.x0, pts.y0];
    const len = Math.hypot(ex - x, ey - y);
    seg++;
    if (len > .01) {
      const n = curve ? 12 : Math.max(2, Math.round(len / 9));
      for (let i = 0; i < n; i++) {
        const t = i / n, u = 1 - t;
        pts.push(curve
          ? {x: u*u*u*x + 3*u*u*t*a[0] + 3*u*t*t*a[2] + t*t*t*ex, y: u*u*u*y + 3*u*u*t*a[1] + 3*u*t*t*a[3] + t*t*t*ey, seg: 0}
          : {x: x + (ex - x) * t, y: y + (ey - y) * t, seg});
      }
    }
    x = ex; y = ey;
  }
  return out;
}

// idx seeds the hand-cut quirks; shift moves every ink along, so a repeated letter looks different.
function build(g, idx, shift = 0) {
  const inkOf = k => (SLOT.indexOf(k) + shift) % SLOT.length;
  const pos = [], ink = [], info = [], k = idx * 9.3, count = {t: 0, r: 0, b: 0, l: 0};
  const bend = p => {
    const x = p.x + S.wobble * (Math.sin(p.y * .11 + k) + .35 * Math.sin(p.y * .21 + p.x * .05 + k * 2));
    const y = p.y + S.wobble * (Math.sin(p.x * .10 + k * 3) + .35 * Math.sin(p.x * .19 + p.y * .04 + k));
    const taper = 1 + (hash(idx + 40) - .5) * .12 * (y / 50 - 1);
    return [(x - g.w / 2) * taper + (y - 50) * S.lean, y - 50];
  };
  const ox = (hash(idx + 7) - .5) * 10, oy = 4;
  const back = p => [p[0] * S.back + ox, p[1] * S.back + oy];
  const zf = S.depth / 2;
  const vert = (p, isBack, c, t, cap) => { pos.push(p[0], p[1] + lift, isBack ? -zf : zf + lift); ink.push(c); info.push(t, cap); };

  let lift = -.3;                          // keeps overlapping strokes apart when inks are solid
  for (const [front, d] of g.s) {
    lift += .3;
    const contours = parse(d).map((pts, i) => {
      const area = pts.reduce((s, p, j) => { const q = pts[(j + 1) % pts.length]; return s + p.x * q.y - q.x * p.y; }, 0);
      if (area > 0 !== (i === 0)) {           // outer runs anticlockwise, holes clockwise
        const segs = pts.map(p => p.seg); pts.reverse();
        pts.forEach((p, j) => p.seg = segs[(2 * pts.length - 2 - j) % pts.length]);
      }
      return pts;
    });
    const flat = contours.map(c => c.map(p => new THREE.Vector2(...bend(p))));
    const all = flat.flat();
    for (const f of THREE.ShapeUtils.triangulateShape(flat[0], flat.slice(1)))
      for (const i of f) vert([all[i].x, all[i].y], false, inkOf(front), .5 - all[i].y / 100, 1);

    contours.forEach((c, ci) => {
      const n = c.length, dirs = c.map((p, i) => {
        const q = c[(i + 1) % n], nx = q.y - p.y, ny = p.x - q.x;
        return Math.abs(ny) > Math.abs(nx) ? (ny > 0 ? 't' : 'b') : (nx > 0 ? 'r' : 'l');
      });
      const same = (i, j) => dirs[i] === dirs[j] && c[i].seg === c[j].seg;
      let start = 0; while (start < n - 1 && same(start, (start + n - 1) % n)) start++;
      let col;
      for (let j = 0; j < n; j++) {
        const i = (start + j) % n, dir = dirs[i];
        if (!j || !same(i, (i + n - 1) % n)) col = inkOf(g[dir][count[dir]++ % g[dir].length]);
        const a = flat[ci][i], b = flat[ci][(i + 1) % n], fp = [a.x, a.y], fq = [b.x, b.y], bp = back(fp), bq = back(fq);
        vert(fp, 0, col, 0, 0); vert(bp, 1, col, 1, 0); vert(fq, 0, col, 0, 0);
        vert(bp, 1, col, 1, 0); vert(bq, 1, col, 1, 0); vert(fq, 0, col, 0, 0);
      }
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('ink', new THREE.Float32BufferAttribute(ink, 1));
  geo.setAttribute('info', new THREE.Float32BufferAttribute(info, 2));
  geo.userData.stars = g.star.map(([x, y]) => new THREE.Vector3(...bend({x, y}), zf));
  return geo;
}

/* ---------- Shaders ---------- */
const NOISE = `
uniform float dpr,grit;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float grain(){vec2 q=floor(gl_FragCoord.xy/dpr);return (.65*h2(q)+.35*h2(floor(q/2.)+7.)-.5)*grit;}`;

// Unlit ink that multiplies onto whatever is already printed. Multiplying is
// order-independent, so the blocks need no depth test and no sorting.
const inkMat = () => new THREE.ShaderMaterial({
  uniforms: {fade: {value: 0}, dpr: shared.dpr, grit: shared.grit, show: shared.show, shade: shared.shade, solid: shared.solid, paper: shared.paper, pal: shared.pal},
  vertexShader: `attribute float ink;attribute vec2 info;uniform vec3 pal[9];varying vec3 c;varying vec2 v;
    void main(){c=pal[int(ink+.5)];v=info;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 c;varying vec2 v;uniform float fade,show,shade,solid;uniform vec3 paper;${NOISE}
    void main(){
      vec3 k=c;
      k*=mix(vec3(1.),c*.55+.45,smoothstep(.1,1.,v.x)*min(1.,(v.y>.5?.3:.6)*shade));
      if(solid<.5&&!gl_FrontFacing&&v.y<.5)k=mix(vec3(1.),k,show);
      k+=grain();
      gl_FragColor=vec4(mix(clamp(k,0.,1.),solid>.5?paper:vec3(1.),fade),1.);
    }`,
  side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor
});
const starMat = phase => new THREE.ShaderMaterial({
  uniforms: {size: {value: 1}, time: shared.time, twinkle: shared.twinkle, phase: {value: phase}, fade: {value: 0}},
  vertexShader: `uniform float size,time,phase,twinkle;varying vec2 p;varying float on;
    void main(){p=position.xy;
      on=smoothstep(.0,.35,normalize(mat3(modelViewMatrix)*vec3(0.,0.,1.)).z);
      float s=size*on*(.86+twinkle*sin(time*1.7+phase));
      vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=p*s;
      gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec2 p;varying float on;uniform float fade;
    void main(){vec2 q=abs(p);q.x*=1.75;if(p.y>0.)q.y*=1.25;
      float d=pow(q.x,.52)+pow(q.y,.52)-.98;
      float a=1.-smoothstep(-fwidth(d),fwidth(d)*.5,d);
      gl_FragColor=vec4(1.,1.,.985,a*on*(1.-fade));}`,
  depthTest: false, depthWrite: false, transparent: true
});

const shared = {pal: {value: []}, paper: {value: null}, grit: {value: 0}, show: {value: 0}, shade: {value: 1}, solid: {value: 0}, twinkle: {value: 0}, dpr: {value: 1}, time: {value: 0}, aspect: {value: 1}};

/* ---------- Scene ---------- */
function start() {
  const canvas = $('c');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 2, 60);
  const H = 10; cam.position.z = H / 2 / Math.tan(14 * Math.PI / 180);

  const paper = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: {dpr: shared.dpr, grit: shared.grit, paper: shared.paper, aspect: shared.aspect},
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform float aspect;uniform vec3 paper;${NOISE}
      float line(float x,float w){float d=abs(u.x-x)*aspect;return 1.-smoothstep(w,w+.0016,d);}
      void main(){
        vec3 c=paper;float g=grain()/.085;
        vec2 q=u-.5;float v=smoothstep(.34,.78,length(q))*(.35+.65*u.y);
        c=mix(c,paper*vec3(.74,.84,.8),v*(.5+g*.7));
        vec3 o=vec3(.93,.38,.2);
        c=mix(c,o,line(.065+.002*sin(u.y*9.),.0011)*smoothstep(.3,.5,u.y)*.9);
        c=mix(c,o,line(.945,.0011)*(1.-smoothstep(.1,.24,u.y))*.8);
        gl_FragColor=vec4(c+g*.02,1.);}`,
    depthTest: false, depthWrite: false
  }));
  paper.frustumCulled = false; paper.renderOrder = -1; scene.add(paper);

  const quad = new THREE.PlaneGeometry(2, 2);
  let letters = [];
  function make(ch, i, shift = 0) {
    const g = GLYPHS[ch], node = new THREE.Group(), geo = build(g, i, shift), mat = dress(inkMat());
    const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 1; node.add(mesh);
    const stars = geo.userData.stars.map((p, j) => {
      const s = new THREE.Mesh(quad, starMat(i * 2.4 + j)); s.position.copy(p);
      s.renderOrder = 2; s.frustumCulled = false; node.add(s); return s;
    });
    scene.add(node);
    return {ch, i, shift, g, node, mesh, mat, stars, home: {x: 0, y: 0, s: .01, z: 0}, cur: null, ry: still.matches ? 0 : lead.y - (TYPING ? 2.4 : 1.5 + i * .06), rx: 0, vy: 0, vx: 0};
  }
  function dress(mat) {                  // see-through or solid ink
    mat.blending = S.overlap ? THREE.CustomBlending : THREE.NoBlending;
    mat.depthTest = mat.depthWrite = !S.overlap;
    return mat;
  }
  const lead = {x: 0, y: 0};             // where the drag is pulling the letters to

  let W = 10, vw = 1, vh = 1, focus = null, stale = false, swayT = 0;
  function layout() {
    const w = vw = canvas.clientWidth || 1, h = vh = canvas.clientHeight || 1;
    renderer.setPixelRatio(shared.dpr.value = Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    cam.aspect = shared.aspect.value = w / h; cam.updateProjectionMatrix();
    W = H * w / h;
    const unit = H / h, foot = ($('all').offsetHeight || $('one').offsetHeight || 50) * unit + 6 * unit, side = Math.max(14 * unit, W * .035);
    const boxW = W - side * 2, boxH = H - foot - 14 * unit;
    if (TYPING) return wrap(boxW, boxH, (foot - 14 * unit) / 2);
    let best;
    for (const rows of ROWS) {
      const tilt = .035;
      const lines = rows.map((row, r) => {
        let x = 0;
        const items = [...row].map((ch, j) => {
          const i = AZ.indexOf(ch), s = .99 + S.vary * (hash(i + 90) - .5), wd = GLYPHS[ch].w * s + 34;
          const it = {i, s, x: x + wd / 2, dy: (hash(i + 20) - .5) * 9}; x += wd; return it;
        });
        return {items, len: x, k: 1000 / x};
      });
      const tall = lines.reduce((s, l) => s + 134 * l.k, 0) + 1000 * tilt;
      const scale = Math.min(boxW / 1000, boxH / tall);
      const cover = tall * scale * scale;   // sheet area filled
      if (!best || cover > best.cover) best = {lines, tall, scale, tilt, cover};
    }
    const {lines, tall, scale, tilt} = best;
    // Loosen the leftover direction a little so the sheet fills.
    const sx = Math.min(1.14, boxW / (1000 * scale)), sy = Math.min(1.14, boxH / (tall * scale));
    let y = tall / 2 - 500 * tilt; const cy = (foot - 14 * unit) / 2;
    for (const l of lines) {
      y -= 67 * l.k;
      for (const it of l.items) {
        const X = it.x * l.k - 500;
        Object.assign(letters[it.i].home, {x: X * scale * sx, y: (y + X * tilt + it.dy * l.k) * scale * sy + cy, s: it.s * l.k * scale, z: (hash(it.i + 60) - .5) * .12});
      }
      y -= 67 * l.k;
    }
  }

  // Typed text: try many line widths and keep the breaks that print biggest.
  let typed = [];                        // letters, ' ' and '\n' in reading order
  const widthOf = t => t === ' ' ? 48 : t.g.w * sizeOf(t) + 32, sizeOf = l => l.g.star.length ? .99 + S.vary * (hash(l.i + 90) - .5) : 1;
  function wrap(boxW, boxH, cy) {
    const paras = [[]];                  // paragraphs of words of letters
    let word = [];
    const endWord = () => { while (word.length) paras.at(-1).push(word.splice(0, word.length > 16 ? 12 : 16)); };
    for (const t of typed) {
      if (t === '\n') { endWord(); paras.push([]); }
      else if (t === ' ') endWord();
      else word.push(t);
    }
    endWord();
    const wide = w => w.reduce((s, t) => s + widthOf(t), 0);
    const words = paras.flat();
    if (!words.length) return;
    const total = words.reduce((s, w) => s + wide(w) + 48, 0), min = Math.max(...words.map(wide));
    let best;
    for (let n = 0; n <= 40; n++) {
      const limit = min + (total - min) * (n / 40) ** 2, lines = [];
      for (const p of paras) {
        let line = {words: [], len: -48};
        for (const w of p) {
          const add = wide(w) + 48;
          if (line.words.length && line.len + add > limit + .01) { lines.push(line); line = {words: [], len: -48}; }
          line.words.push(w); line.len += add;
        }
        lines.push(line);
      }
      const longest = Math.max(...lines.map(l => l.len));
      let tall = 0;
      for (const l of lines) {           // short lines grow to match, up to a point
        l.k = l.words.length ? Math.min(longest / l.len, 1.7) : .5;
        l.up = l.words.flat().some(t => t.g.tall) ? 30 : 0;
        tall += (134 + l.up) * l.k;
      }
      const lean = longest * .035, scale = Math.min(boxW / (longest + 20), boxH / (tall + lean), H * .5 / 100 / Math.max(...lines.map(l => l.k)));
      const area = lines.reduce((s, l) => s + l.len * l.k * l.k, 0) * scale * scale;
      if (!best || area > best.area * 1.001) best = {lines, tall, scale, area};
    }
    let y = best.tall / 2;
    for (const l of best.lines) {
      y -= (67 + l.up) * l.k;
      let x = -l.len / 2 * l.k;
      for (const w of l.words) {
        for (const t of w) {
          const wd = widthOf(t) * l.k, X = x + wd / 2; x += wd;
          t.home = {x: X * best.scale, y: (y + X * .035 + (hash(t.i + 20) - .5) * 9 * l.k) * best.scale + cy, s: sizeOf(t) * l.k * best.scale, z: (hash(t.i + 60) - .5) * .12};
        }
        x += 48 * l.k;
      }
      y -= 67 * l.k;
    }
    for (const l of letters) l.cur ||= {x: l.home.x, y: l.home.y, s: 0, f: 0};
  }

  // Keep the letters on either side of the edit, so only what changed is redrawn.
  let made = 0;
  function setText(text) {
    const {out, missing} = glyphs(text), is = (t, c) => (t.ch || t) === (/\s/.test(c) && c !== '\n' ? ' ' : c);
    let a = 0, b = 0;
    while (a < typed.length && a < out.length && is(typed[a], out[a])) a++;
    while (b < typed.length - a && b < out.length - a && is(typed.at(-1 - b), out.at(-1 - b))) b++;
    const gone = typed.slice(a, typed.length - b).filter(t => t.ch);
    const fresh = out.slice(a, out.length - b).map(c => {
      if (/\s/.test(c)) return c === '\n' ? c : ' ';
      const seen = letters.some(l => l.ch === c && !l.gone);
      const l = make(c, made, seen ? 1 + made * 4 % 8 : 0); made++;
      letters.push(l); return l;
    });
    for (const l of gone) l.gone = true;
    typed = [...typed.slice(0, a), ...fresh, ...typed.slice(typed.length - b)];
    if (focus?.gone) setFocus(null);
    $('miss').hidden = !missing.length;
    $('miss').textContent = missing.length ? 'No shape yet for ' + missing.slice(0, 6).join(' ') : '';
    canvas.setAttribute('aria-label', text.trim() ? 'Your text in three-dimensional overlapping inks: ' + text : 'Empty sheet of paper');
    layout();
  }
  function drop(l) {
    scene.remove(l.node); l.mesh.geometry.dispose(); l.mat.dispose(); l.stars.forEach(s => s.material.dispose());
  }

  /* ---------- Input ---------- */
  const order = () => TYPING ? typed.filter(t => t.ch) : letters;
  const label = canvas.getAttribute('aria-label');
  const setFocus = l => {
    focus = l; $('all').hidden = !!l; $('one').hidden = !l;
    canvas.setAttribute('aria-label', l ? l.ch + ', enlarged' : TYPING ? 'Your text in three-dimensional overlapping inks: ' + $('text').value : label);
  };
  const step = d => { const o = order(), i = o.indexOf(focus); setFocus(i < 0 ? o.at(d < 0 ? -1 : 0) : o[(i + d + o.length) % o.length]); };
  const at = e => {
    const x = (e.clientX / vw - .5) * W, y = (.5 - e.clientY / vh) * H;
    let hit = null, near = 1;
    for (const l of order()) {
      const d = Math.max(Math.abs(x - l.home.x) / ((l.g.w / 2 + 14) * l.home.s), Math.abs(y - l.home.y) / (62 * l.home.s));
      if (d < near) { near = d; hit = l; }
    }
    return hit;
  };
  let drag = null;
  canvas.addEventListener('pointerdown', e => { if (drag) return; drag = {id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, from: at(e)}; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!drag) { canvas.classList.toggle('hit', !focus && !!at(e)); return; }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    lead.y += dx * .011; lead.x = Math.max(-1.2, Math.min(1.2, lead.x + dy * .008));
  });
  const settle = () => { lead.x = 0; lead.y = Math.round(lead.y / (2 * Math.PI)) * 2 * Math.PI; };
  canvas.addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved < 7) setFocus(focus ? null : at(e));
    drag = null; settle();
  });
  canvas.addEventListener('pointercancel', () => { drag = null; settle(); });
  addEventListener('keydown', e => {
    if (e.target.matches('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    const i = TYPING ? -1 : AZ.indexOf(e.key.toUpperCase());
    if (i >= 0) setFocus(letters[i]);
    else if (e.key === 'Escape') setFocus(null);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    // Typing with nothing selected goes into the text box.
    else if (TYPING && !focus && e.key.length === 1 && e.key !== ' ') $('text').focus();
  });
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  $('back').onclick = () => { setFocus(null); $('spin').focus({preventScroll: true}); };
  $('spin').onclick = () => { lead.y += 2 * Math.PI; };

  /* ---------- Control panel ---------- */
  function reshape() {                   // shape settings need new geometry
    for (const l of letters) {
      l.mesh.geometry.dispose(); l.mesh.geometry = build(l.g, l.i, l.shift);
      l.mesh.geometry.userData.stars.forEach((p, j) => l.stars[j].position.copy(p));
    }
  }
  function apply() {                     // everything else is a live value on the graphics chip
    shared.pal.value = SLOT.map(k => rgb(S.ink[k]));
    const p = shared.paper.value = rgb(S.ink.paper);
    $('all').style.color = p.x * .3 + p.y * .59 + p.z * .11 < .5 ? '#fff' : '';
        shared.grit.value = S.grain; shared.show.value = S.show; shared.shade.value = S.shade; shared.twinkle.value = S.twinkle;
    shared.solid.value = S.overlap ? 0 : 1;
    for (const l of letters) dress(l.mat);
  }
  function save() { try { localStorage.setItem('overprint-settings', JSON.stringify(S)); } catch {} }
  const text = (v, step) => (+v).toFixed(step >= 1 ? 0 : step >= .1 ? 1 : step >= .01 ? 2 : 3);
  function sync() {
    for (const [k, , , , st] of SLIDERS) { $('s-' + k).value = S[k]; $('o-' + k).textContent = text(S[k], st); }
    for (const k in INKS) $('i-' + k).value = S.ink[k];
    $('s-overlap').checked = S.overlap;
  }
  $('inks').innerHTML = Object.entries(INKS).map(([k, v]) => `<label><input type="color" id="i-${k}">${v[0]}</label>`).join('');
  $('sliders').innerHTML = Object.entries(GROUPS).map(([name, list]) => `<h2>${name}</h2>` + list.map(([k, label, lo, hi, st]) =>
    `<div class="row"><label for="s-${k}">${label}</label><output id="o-${k}" for="s-${k}"></output><input type="range" id="s-${k}" min="${lo}" max="${hi}" step="${st}"></div>`).join('')).join('');
  $('panel').addEventListener('input', e => {
    const [kind, k] = e.target.id.split('-');
    if (kind === 'i') S.ink[k] = e.target.value;
    else if (k === 'overlap') S.overlap = e.target.checked;
    else { S[k] = +e.target.value; $('o-' + k).textContent = text(S[k], +e.target.step); }
    if (['depth', 'back', 'lean', 'wobble'].includes(k)) stale = true;
    if (k === 'vary') layout();
    apply(); save();
  });
  $('shuffle').onclick = () => {
    const pool = SLOT.map(k => S.ink[k]);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    SLOT.forEach((k, i) => S.ink[k] = pool[i]);
    sync(); apply(); save();
  };
  $('reset').onclick = () => { Object.assign(S, defaults()); stale = true; sync(); apply(); layout(); save(); };
  let note;
  $('copy').onclick = async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(JSON.stringify(S, null, 2)); } catch { ok = false; }
    $('copy').textContent = ok ? 'Copied' : 'Copy blocked'; clearTimeout(note);
    note = setTimeout(() => $('copy').textContent = 'Copy settings', 1600);
  };
  const panel = on => { document.body.classList.toggle('open', on); $('panel').hidden = !on; $('open').hidden = on; layout(); };
  $('open').onclick = () => { panel(true); $('close').focus(); };
  $('close').onclick = () => { panel(false); if (!focus) $('open').focus(); };

  /* ---------- Loop ---------- */
  // Sparkles come and go: every few seconds each letter rolls the dice again, on its own clock.
  function glint(i, t) {
    const beat = 3.5 + 3 * hash(i + 11), at = t / beat + hash(i + 33), n = Math.floor(at), u = (at - n) * beat;
    const lit = n => hash(i * 7.31 + n * 3.17 + 5) < S.often;
    if (!lit(n)) return 0;
    const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    return (lit(n - 1) ? 1 : ease(u / .5)) * (lit(n + 1) ? 1 : ease((beat - u) / .5));
  }
  let last = 0;
  function frame(now) {
    const dt = Math.min(.04, (now - last) / 1000 || .016); last = now;
    const calm = still.matches, t = calm ? 0 : now / 1000;
    shared.time.value = t;
    swayT += calm ? 0 : dt * S.pace;
    if (stale) { stale = false; reshape(); }
    letters = letters.filter(l => !(l.gone && (calm || l.cur.s < l.home.s * .04) && (drop(l), true)));
    const sway = calm ? 0 : S.sway, big = Math.min((H * .62) / 118, (W * .72) / 150);
    for (const l of letters) {
      const {home, cur, node, g, i} = l, isF = l === focus, ease = calm ? 1 : 1 - Math.exp(-dt * S.zoom);
      const to = l.gone ? [cur.x, cur.y, 0, cur.f] : isF ? [0, H * .03, big, 0] : [home.x, home.y, home.s, focus ? 1 : 0];
      cur.x += (to[0] - cur.x) * ease; cur.y += (to[1] - cur.y) * ease; cur.s += (to[2] - cur.s) * ease; cur.f += (to[3] - cur.f) * ease;
      // Each letter chases the drag on its own spring, so a turn ripples through the alphabet.
      const ty = !focus || isF ? lead.y : Math.round(lead.y / 6.2832) * 6.2832, tx = !focus || isF ? lead.x : 0;
      if (calm) { l.ry = ty; l.rx = tx; }
      else {
        const k = S.spring * (isF ? 1.9 : 1 + S.ripple * (2 * hash(i + 5) - 1)), c = 2 * Math.sqrt(k) * (1 - S.bounce);
        l.vy += ((ty - l.ry) * k - l.vy * c) * dt; l.ry += l.vy * dt;
        l.vx += ((tx - l.rx) * k - l.vx * c) * dt; l.rx += l.vx * dt;
      }
      node.position.set(cur.x, cur.y, 0);
      node.scale.setScalar(Math.max(cur.s, .0001));
      node.rotation.set(g.rot[0] * S.pose + l.rx + sway * .05 * Math.sin(swayT * .7 + i), g.rot[1] * S.pose + l.ry + sway * .1 * Math.sin(swayT * .55 + i * 1.7), home.z);
      l.mat.uniforms.fade.value = cur.f; l.mesh.visible = cur.f < .98;
      for (const s of l.stars) { s.material.uniforms.size.value = cur.s * S.star * glint(i, t); s.material.uniforms.fade.value = cur.f; }
    }
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  addEventListener('resize', layout);
  sync(); apply();
  $('msg').hidden = true; $('all').hidden = false;
  if (!TYPING) letters = AZ.map((ch, i) => make(ch, i));
  panel(innerWidth >= 900);
  new ResizeObserver(layout).observe($('all'));
  document.fonts?.ready.then(layout);
  if (!TYPING) for (const l of letters) l.cur = {x: l.home.x, y: l.home.y, s: l.home.s, f: 0};
  if (TYPING) {
    const box = $('text'), grow = () => { box.style.height = 'auto'; box.style.height = Math.min(box.scrollHeight + 6, 118) + 'px'; };
    try { box.value = localStorage.getItem('overprint-text') ?? box.value; } catch {}
    box.addEventListener('input', () => {
      if (focus) setFocus(null);
      grow(); setText(box.value);
      try { localStorage.setItem('overprint-text', box.value); } catch {}
    });
    // On a phone the keyboard covers the page: lift the sheet and the text box above it.
    const view = window.visualViewport;
    const lift = () => { document.body.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - view.height - view.offsetTop)) + 'px'); layout(); };
    if (view) { view.addEventListener('resize', lift); view.addEventListener('scroll', lift); }
    box.addEventListener('focus', () => { if (innerWidth <= 640) panel(false); });
    grow(); setText(box.value);
    if (matchMedia('(hover: hover)').matches) { box.focus({preventScroll: true}); box.select(); }
  }
  requestAnimationFrame(frame);
}

try {
  if (!window.THREE) throw new Error('The 3D library did not load. Keep the vendor folder next to index.html, then reload.');
  start();
} catch (err) {
  $('msg').hidden = false;
  $('msg').textContent = window.THREE ? 'This browser could not start 3D graphics (WebGL). Try another browser or turn on hardware acceleration.' : err.message;
  console.error(err);
}
}
