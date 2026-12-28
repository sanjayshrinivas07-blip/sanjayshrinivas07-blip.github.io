# Sanjay Shrinivas, portfolio v2

A pop-up book you scroll through. Plain HTML, CSS and JavaScript modules, with no build step. It must be served over http; opening `index.html` as a file will not load the scripts.

    python3 -m http.server 8080

| To change | Edit |
|---|---|
| Text on the page | `index.html` |
| The sentences inside the fingerprint, moon, heart and network | `js/words.js` |
| Later novels ("More novels" shelf) | `js/books.js`, covers in `images/` |
| Colours of each spread, camera positions | `TONE` and `VIEW` at the top of `js/world.js` |
| Paper scenery | `js/paper.js` |
| The four project demos | `js/lab.js` |

`vendor/three.js` is three.js 0.188 (MIT) reduced to the parts used here. Fonts are Rozha One and Anek Latin (SIL Open Font License), served from `fonts/`.

**Publish:** put the contents of this folder in a repository named `sanjayshrinivas07-blip.github.io`. In Settings, Pages, choose the `main` branch and the root folder. The link preview image in `index.html` uses that address, so change it there if the site lives elsewhere.
