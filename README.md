# Burst Out!

[Visit the website](https://burst-out-site.vercel.app/) · [Privacy policy](https://burst-out-site.vercel.app/privacy/) · [Terms of use](https://burst-out-site.vercel.app/terms/)

![A green one-toothed mutant shoots out of a man's mouth towards a wall that is afraid of him](public/art/share.jpg)

Specimen 44 wants one thing: a hug from his momma. Fire him out of one human after another, burst out of seven bodies, and get through five living walls on the way.

This is the public **website** of the upcoming Android game by Plume & Throttle. It has a trailer with real play, nine cannons to fire in the browser, the road to Momma, the start of the story, and answers to the usual questions.

## Run it

With Node 22 or newer:

```sh
node tools/serve.mjs
```

Then open [127.0.0.1:8137](http://127.0.0.1:8137/). The server sends the same headers as the live site. Everything is plain HTML, CSS and JavaScript in `public/`. There are no packages and no build step.

## Where things are

| | |
| --- | --- |
| `public/index.html` | the page and all its words |
| `public/css/site.css` | the look: one flat colour per chapter |
| `public/js/site.js` | the way to Momma in the bar, what appears when, the trailer, the clips, and one thing that nobody has announced |
| `public/js/flight.js` | the rules of a shot, without any drawing |
| `public/js/cannon.js` | draws the nine cannons and listens to fingers, mice and keys |
| `public/privacy/`, `public/terms/` | the small print |
| `tools/try_flight.mjs` | fires every cannon and prints how far it goes |

The drawings and the words of the privacy policy come from the game's own repository, which writes them here with `tools/site_art.py` and `tools/privacy.py`. Change them there.

## Check a change

- Look at it on a phone, a tablet and a wide screen.
- Fire a cannon with a finger, a mouse and the space bar. A short tap shows how it goes and does not count.
- Hold too short, too long and just right. The first wall at 1,000 m has to stay out of reach.
- Switch your system to reduced motion: nothing may move by itself, and everything has to be readable.
- Switch JavaScript off: only the cannons may be missing.

## Publishing

Vercel serves `public/` with the headers in `vercel.json`, from the branch `main`. When the game changes, check the trailer, the questions, the picture for shared links and the two pages with the small print.

## Credits

Characters, story, pictures, trailer and sounds come from Burst Out! itself. The typefaces [Titan One](public/fonts/titan-one-license.txt) and [Fredoka](public/fonts/fredoka-license.txt) come under the SIL Open Font License 1.1.

© 2026 Plume & Throttle. All rights in the game and its materials are reserved. Things by others keep their own licences.
