# Save a Spotify playlist as a list

A playlist's tracks as a spreadsheet and as plain `Artist - Track` lines, to
keep, to send, or to compare with your folder later without logging in.

## What you need

- A link to a playlist you own or collaborate on: Spotify gives nobody else's
  playlist to an app.
- A Spotify app of your own, made once: [Spotify setup](https://selecta.eigenomar.com/#/spotify)
  walks you through it.

## Steps

1. In the sidebar, under **Commands**, click **playlist-export**.
2. Log in: on the site, paste your app's client ID into the **Spotify login**
   box and click **Log in to Spotify**. In `selecta web`, paste it into
   `--client-id`, unless it is already set.
3. Paste the playlist's link into **playlist**.
4. Click **Run selecta playlist-export**.
5. Under **Wrote**, click `playlist-export/Digging.csv` for a playlist called
   "Digging".
6. Choose **Artist - Track** or **Track - Artist**, and click **Copy as
   list**.

<details>
<summary>On the command line</summary>

```ps1
selecta playlist-export "<playlist link>"
# a name and a place of your own
selecta playlist-export "<link>" --output-csv "D:\exports\digging.csv"
```

</details>

## What you get

- **The CSV,** `Digging.csv`: every track with its artists, album, release
  date, length, ISRC, and who added it and when, under Exportify's column
  names. It opens in a spreadsheet with accented names intact.
- **The list,** on the clipboard, in the playlist's order, one track a line.
  The page remembers which order you chose.

Podcast episodes and tracks Spotify has removed are left out, and the log
counts them.

> **Get more out of it**
>
> - The CSV reads straight back into `playlist-diff`, playlist name and all:
>   export once, then compare it with your folder as often as you like, with
>   no login ([Find the tracks of a Spotify playlist your folder lacks](playlist-gaps.md)).
> - Pasted into a text file, the list imports into setcraft as a set, in its
>   order ([Bring in a playlist or a tracklist](import-a-set.md)).
> - The login only reads: it cannot change, create or follow a playlist.

## Next

- [Find the tracks of a Spotify playlist your folder lacks](playlist-gaps.md)
- [Bring in a playlist or a tracklist](import-a-set.md)
