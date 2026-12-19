# Notification Batcher

A browser playground that takes a stream of raw social events (likes, comments, follows, tags) and turns them into the notifications a person actually sees. It groups related events, removes repeats, enforces an hourly cap, and holds things back during quiet hours. You can change the rules and replay the day to watch the inbox change.

**Live:** https://ssikder2.github.io/notification-batcher/

Inspired by problems in social app notifications. All people, posts and events are fictional.

## What you can do

- **Grouping window** (0–60 min): events of the same type on the same post that arrive within the window become one notification, such as "Priya, Leo and 3 others commented on your post". 0 turns grouping off.
- **Hourly cap** (1–12): once the cap is reached, more notifications wait for the next hour.
- **Quiet hours** (default 22:00–07:00): nothing is sent; held items go out together when quiet hours end.
- **Timeline + Replay**: scrub or play through the day. The left column shows raw events as they arrive, with each one's status. The right column shows what is still waiting and what has been delivered.
- **Stats**: events in, notifications out, percent reduced, repeats merged, items held (by reason) and digests sent.

## Sample data

About 160 made-up events for one user, "Jordan", over 24 hours (`js/data.js`):

- a viral photo that gets a burst of 60 likes around midday (one person likes it twice)
- a busy comment thread on a vacation post
- new followers spread across the day
- two tags in a friend's album
- late-night activity that falls into quiet hours

The data is built with plain loops, not random numbers, so every load is the same.

## How it works

```
SAMPLE_EVENTS (sorted by time)
      │
      ▼
groupEvents(events, window)            js/grouping.js
  key = type + post (follows share one key)
  open a group at the first event; related events inside the window join it
  same person twice in a group → counted as a "repeat", not a new name
  group is ready when its window closes
      │
      ▼
planDelivery(groups, rules)            js/delivery.js
  walk groups in the order they become ready:
    quiet hours?        → hold until quiet hours end
    cap hit this hour?  → hold until the next open hour
    otherwise           → send now
  held items are rolled into ONE digest, sent at the release time
      │
      ▼
render (stats, raw feed, waiting, inbox)   js/render.js
```

Each group moves through a small state flow: **grouping → held (sometimes) → sent**. `groupStatusAt(group, time)` answers "where is this group at this moment" by comparing the time with the group's `readyMinute` and `sentMinute`, which is what drives the timeline view.

Times are stored as minutes after midnight (07:00 next day is 1860), so all scheduling is simple addition and comparison.

### Files

| File | Purpose |
| --- | --- |
| `index.html` | Page layout and controls |
| `styles.css` | Styles; responsive at 860px and 480px |
| `js/data.js` | Fictional sample events and post titles |
| `js/grouping.js` | Windowed grouping and repeat removal |
| `js/delivery.js` | Quiet hours, hourly cap, digests, stats |
| `js/format.js` | Notification sentences and clock times |
| `js/render.js` | Builds the DOM for the stats and lists |
| `js/main.js` | Reads controls, runs the pipeline, replay timer |

## Run it

Open `index.html` in a browser. Some browsers block ES modules from `file://`; if the page stays empty, serve the folder with any static server (for example `python3 -m http.server`) and open `http://localhost:8000`. No build step, no dependencies, no network requests.

## Design decisions and tradeoffs

- **Fixed window from the first event** rather than a sliding window that stays open while events keep coming. It is easier to explain and guarantees a notification goes out at most `window` minutes after the first event. The cost is that a long burst becomes several notifications instead of one.
- **One digest for everything held.** Simpler for the reader than many delayed notifications, but it hides which post was busiest. A held group that is alone is sent as a normal notification marked "delayed".
- **The digest always goes out** at release time, even if that hour is already busy. Holding a digest behind the cap could delay it forever on a busy day.
- **The pipeline is pure** (rules in, results out) and the whole day is recomputed on every change. With about 160 events this is instant and avoids keeping state in sync.
- **Repeats are merged per group**, not globally: someone who likes a photo at noon and comments at 3pm still shows up in both notifications.

## What I'd do next

- A sliding window option and a side-by-side comparison of the two.
- Priority rules (for example, comments from close friends skip the cap).
- Several users with their own time zones and quiet hours.
- Unit tests for `groupEvents` and `planDelivery` with small hand-written streams.
- Let visitors paste their own event stream as JSON.

## Credits

Built by Shams Sikder with [Claude Code](https://claude.com/claude-code). This project was AI-assisted: the code and this README were written with Claude Code.
