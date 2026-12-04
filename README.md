# btd-feeds

Public events feeds for beyondthedeed.com (Beyond the Deed). Served by GitHub Pages at
https://adspinmedia.github.io/btd-feeds/

Updating these files updates the site, with no WordPress login.

| File | What it is |
|---|---|
| `events/vernon.json` | The source of truth: every verified event near our Vernon stays (Mountain Creek, Crystal Springs, Vernon Township, Heaven Hill Farm) with dates, place, our note, organizer link, graphic. |
| `events/vernon.xml` | RSS feed built from the JSON (upcoming events only, soonest first). Shown on /vernon-nj-events/ by WordPress's built-in RSS block, which renders it into the page HTML. |
| `site/events.js` | Loaded once by beyondthedeed.com (Divi Integration). Rebuilds the slideshow from the feed, adds Event structured data, fills the "last checked" date. |
| `img/` | Event graphics, 1600x900 (web) and 1080x1920 (reels/stories). |
| `tools/` | `build.py` (JSON to RSS), `graphic.html` + `graphics.json` + `render-graphics.js` (make graphics in the brand look). |

## Weekly update
1. Check each organizer's own calendar (links in `checked` inside the JSON). Mountain Creek also has an RSS feed (mountaincreek.com/feed/), Vernon Township an iCal feed (recreation calendar id g-31).
2. Edit `events/vernon.json`: add verified events, fix changes, bump `updated` and `checked`. Past events drop off by themselves.
3. New graphic: add it to `tools/graphics.json`, run `node tools/render-graphics.js <slug>`, point the event's `image`/`imageTall` at it.
4. `python3 tools/build.py`, commit, push. The site shows it within about 10 minutes (the RSS block caches for up to 12 hours).
