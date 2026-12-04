#!/usr/bin/env python3
"""Build events/<feed>.xml (RSS 2.0) from events/<feed>.json.

Only events that haven't ended are included, soonest first. WordPress's RSS block
sorts by pubDate (newest first), so each item gets a pubDate a minute apart, counting
down from build time: the soonest event shows first. The real date is in the title.

Usage: python3 tools/build.py [feed ...]   (default: every events/*.json)
"""
import json, sys, glob, os, datetime as dt
from email.utils import format_datetime
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://adspinmedia.github.io/btd-feeds/"
ET = dt.timezone(dt.timedelta(hours=-5))


def end_of(e):
    s = e.get("end") or e["start"]
    if "T" in s:
        return dt.datetime.fromisoformat(s)
    d = dt.date.fromisoformat(s)
    return dt.datetime(d.year, d.month, d.day, 23, 59, tzinfo=ET)


def build(path):
    data = json.load(open(path, encoding="utf-8"))
    now = dt.datetime.now(ET)
    events = [e for e in data["events"] if end_of(e) >= now]
    events.sort(key=lambda e: (e.get("sort", e["start"])[:10], e["start"]))
    out = []
    for i, e in enumerate(events):
        pub = now - dt.timedelta(minutes=i)
        desc = f'{e["where"]}. {e["about"]} {e.get("ours", "")}'.strip()
        img = e.get("image")
        if img and not img.startswith("http"):
            img = BASE + img
        enc = f'\n      <enclosure url="{escape(img)}" type="image/jpeg" length="0"/>' if img else ""
        out.append(f"""    <item>
      <title>{escape(e["when"] + " · " + e["title"])}</title>
      <link>{escape(e["url"])}</link>
      <guid isPermaLink="false">btd-{escape(e["id"])}</guid>
      <pubDate>{format_datetime(pub)}</pubDate>
      <description>{escape(desc)}</description>{enc}
    </item>""")
    feed = os.path.splitext(os.path.basename(path))[0]
    xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>{escape(data["title"])} · Beyond the Deed</title>
    <link>{escape(data["page"])}</link>
    <atom:link href="{BASE}events/{feed}.xml" rel="self" type="application/rss+xml"/>
    <description>Upcoming events near Beyond the Deed's stays, checked against each organizer's own calendar. Updated {data["updated"]}.</description>
    <language>en-us</language>
    <lastBuildDate>{format_datetime(now)}</lastBuildDate>
{chr(10).join(out)}
  </channel>
</rss>
"""
    open(os.path.join(ROOT, "events", feed + ".xml"), "w", encoding="utf-8").write(xml)
    print(f"{feed}: {len(events)} upcoming of {len(data['events'])}")


if __name__ == "__main__":
    feeds = sys.argv[1:] or [os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(ROOT, "events", "*.json"))]
    for f in feeds:
        build(os.path.join(ROOT, "events", f + ".json"))
