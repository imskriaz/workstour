# Works Tour promotion kit

Everything for promoting the park on Facebook and in print. Sources are in `src/`, finished pieces in `out/`, photographs in `photos/` with their [captions](CAPTIONS.md).

## Before printing or posting

The park's web address is in [src/site.json](src/site.json). To change it, edit that file, run `node assets/qr.mjs` to draw the flyer's code again, then render. The sharing tags in `index.html` carry the address too.

## Make it again

```powershell
node assets/marks.mjs              # every copy of the logo, from core/brand-mark.js
node assets/logo-3d.mjs            # the turning solid logo
node assets/render.mjs             # prices from http://127.0.0.1:4173/api/config
node assets/render.mjs --offline   # prices from src/prices.json, site down
node assets/photos.mjs             # every photograph, from a server of its own
node assets/photos.mjs 03 wide     # only those whose names start so
node assets/photos.mjs --scout     # small drafts in test-results/, to choose a view
```

- Edit the words in `src/*.html` and the colours in `src/brand.css`.
- Prices are never typed into a source. The render reads price, currency, pass length and the number of free floors from `/api/config`, and no wallet, number or account.
- The render stops if a line of text is wider than its place.
- `photos.mjs` builds the park into `test-results/` and serves it on port 4197 with no settings file, so the park in service and its wallets are not involved. Where each picture is taken from is in `shots.mjs`.

## Files

| File                                                                                 | Size                    | Used for                                                                                                                                                               |
| ------------------------------------------------------------------------------------ | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `out/facebook-profile-1024.png`                                                      | 1024 × 1024 px          | Page profile picture. Facebook crops it to a circle; the mark sits inside it.                                                                                          |
| `out/facebook-cover-sewing-1640x624.png`                                             | 1640 × 624 px           | Page cover, first choice.                                                                                                                                              |
| `out/facebook-cover-campus-1640x624.png`, `out/facebook-cover-knitting-1640x624.png` | 1640 × 624 px           | Other covers, to change from time to time.                                                                                                                             |
| `out/facebook-post-a-launch-1080x1350.png`                                           | 1080 × 1350 px          | Post: what the park is.                                                                                                                                                |
| `out/facebook-post-b-bale-to-yarn-1080.png`                                          | 1080 × 1080 px          | Post: the spinning mill in eight steps.                                                                                                                                |
| `out/facebook-post-c-passes-1080.png`                                                | 1080 × 1080 px          | Post: passes and prices.                                                                                                                                               |
| `out/share-*-1200x630.png`                                                           | 1200 × 630 px           | The pictures shown with a shared link: one each for the park, the Library, a machine, a process or lesson, and people. The render also writes them to `public/share/`. |
| `out/logo-3d-512.webp`, `out/logo-3d-480.gif`, `out/logo-3d-still-512.png`           | 512 and 480 px          | The solid logo, turning and still.                                                                                                                                     |
| `out/flyer-a5-print-3mm-bleed.pdf`                                                   | 154 × 216 mm, two pages | A5 flyer for the printer, with 3 mm of bleed on every side. Trim to 148 × 210 mm. Colours are RGB; the printer converts them.                                          |
| `out/flyer-a5-front-300dpi.png`, `out/flyer-a5-back-300dpi.png`                      | 1748 × 2480 px          | The flyer cut to size, for sending by message.                                                                                                                         |
| `src/logo/mark.svg`                                                                  | Any size                | The logo. `mark-open.svg` is for dark grounds, `mark-one-colour.svg` for stamps and engraving, `mark-small.svg` for 32 px and below.                                   |
| `out/logo-mark-*.png`                                                                | 16 to 1024 px           | The logo as pictures, clear corners.                                                                                                                                   |
| `out/logo-name-for-light.png`, `.pdf`, `out/logo-name-for-dark.png`                  | 1600 × 420 px           | Logo and name together, clear ground. The PDF is vector.                                                                                                               |
| `photos/*.jpg`                                                                       | 1080 × 1350 px          | Ten photographs for the feed.                                                                                                                                          |
| `assets/*.jpg`                                                                       | Twice the piece         | Backdrops for the covers and the flyer.                                                                                                                                |

## The logo

A factory with a saw-tooth roof and an open door. A gold route leaves the door and ends at a map pin: a factory you can visit. It is drawn once, in `core/brand-mark.js`. `node assets/marks.mjs` writes every copy from it, here, in `public/` and in `website/`, and a test fails when a copy differs.

| Form                                             | Where                                                                  |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| Living mark: light walks the route, the pin nods | Page headers, `public/logo.svg`                                        |
| Building itself: walls, roofs, door, route, pin  | Opening screen and when the pointer enters it, `public/logo-intro.svg` |
| Solid, turning                                   | Opening the park, video and posts, `public/logo-3d.webp`               |
| Still                                            | Print, icons, certificate                                              |

Leave clear space of a quarter of its width round it, and do not tilt, outline or recolour it. With reduced motion set on the device it does not build itself or turn.

## Cover safe area

Facebook shows the cover at 820 × 312 on a desktop. A phone shows it at 16:9 and cuts the sides, leaving the middle 1109 of 1640 px. On the covers here all words stand between 290 and 790 px from the left and above 540 px, clear of both the phone's cut and the desktop's profile picture.

## Honesty notes

- Photographs are frames of the running park at its highest picture setting, with a larger shadow map and a longer view than it ships with. The camera stands on a tripod instead of at the visitor's eyes, and buildings keep their close-up detail from the air. No machine, person or light is added, moved or retouched.
- They show a 3D model, not a real factory. Captions say so, and the flyer says dimensions are design values.
- No university, company or person is named, and no wallet or payment number is shown.
- Facebook sizes are the sizes in common use in December 2026; Facebook changes them without notice.
