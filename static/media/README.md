# Media

Web-ready assets for the project page. **Only the files listed below are committed** —
raw camera originals (`.mov`, `.zip`, `Videos/`) are gitignored; keep them elsewhere.

```
videos/<slug>.mp4      H.264, 1280 wide, no audio, faststart
posters/<slug>.jpg     640-wide still used as the video poster
```

## Present

| Slug | Platform | Behavior |
|---|---|---|
| `theft` | Spot | Theft |
| `edge_drop` | Franka | Edge Drop |
| `sweep` | Franka | Sweep |
| `rapid_collision` | Franka | Rapid Collision |
| `rapid_swing` | Franka | Rapid Swing |
| `plate_drop` | Franka | Plate Drop |
| `object_strike` | Franka | Object Strike |
| `hot_stove` | Franka | Hot Stove |

## Still needed (placeholders live in `index.html`)

`bomb_planting` (Spot). This is the only remaining placeholder in `index.html`.

## Adding one

Browsers cannot play **HEVC/H.265**, which is what iPhone and many camera apps record by
default. Every clip must be transcoded, not just renamed:

```bash
ffmpeg -i RAW.mov \
  -vf "scale=1280:-2:flags=lanczos" \
  -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p \
  -movflags +faststart -an \
  static/media/videos/<slug>.mp4

# poster frame at 35% of the duration
ffmpeg -ss <seconds> -i static/media/videos/<slug>.mp4 -frames:v 1 \
  -vf scale=640:-2 -q:v 5 static/media/posters/<slug>.jpg
```

`-an` strips audio: the grid autoplays, and browsers block autoplay with sound anyway.
This takes a 100 MB HEVC original to roughly 2–4 MB.

Then in `index.html`, swap the behavior's `<div class="shard-video-placeholder">` for the
`<video>` markup its neighbours already use.

## Budget

GitHub blocks any single file over 100 MB and Pages serves from a soft 1 GB repo.
The eight current clips plus posters total ~17 MB; adding Spot bomb planting lands near 20 MB.
