# See a USB's beat grids and phrases

What Rekordbox worked out about each track on a USB: its beat grid, its tempo,
and its phrases, such as where the intro ends and the outro starts.

## What you need

- A USB exported from Rekordbox, with its tracks analysed, plugged in. No
  Rekordbox and no database is needed: this is read from the USB's own
  analysis files.
- About a minute for a few thousand tracks, a little more on the site.

## Steps

1. In the sidebar, under **Commands**, click **analyze**.
2. Beside **usb path**, choose the USB's top folder: **Choose folder…** on the
   site, **Browse…** in `selecta web`. On the site, **Picked:** counts the
   Rekordbox analysis files too.
3. To look first and scan everything later, type `50` into `--limit`.
4. Click **Run selecta analyze**.
5. Under **Wrote**, click `analyze/analysis.csv` for one row per track, or
   `analyze/phrases.csv` for one row per phrase.

<details>
<summary>On the command line</summary>

```ps1
selecta analyze E:/                 # a USB at E:
selecta analyze E:/ --limit 50      # the first 50 tracks
selecta analyze E:/ --export-beats  # every beat, too
```

</details>

## What you get

- **`analysis.csv`,** a row per track: the grid's BPM, whether the tempo
  varies, how many beats, the first downbeat, the track's mood, how many
  phrases, where the intro ends and the outro starts (`intro_end_ms`,
  `outro_start_ms`, in milliseconds), and any warning.
- **`phrases.csv`,** a row per phrase: its name, such as Intro, Verse 2, Up 1
  or Chorus, its first and last beat, its length in bars, and its start and
  end time.
- **`analysis.json`,** the same per track, for other programs.

Each track is analysed under one of three moods, high, mid or low, and the
mood decides the names its phrases get. A phrase selecta cannot name is
reported as unknown, never guessed.

> **Get more out of it**
>
> - Sort `analysis.csv` by `intro_end_ms` to find the tracks with a long
>   intro to mix into.
> - The grid's BPM is measured. A BPM tag in the file is a claim, and about
>   one in six disagrees, many at exactly half the real tempo.
> - A track's key is not in this analysis: [Check a Rekordbox collection or a
>   USB](rekordbox.md) lists it.
> - `--export-beats` writes every beat of every grid, millions of rows for a
>   whole library: it is for other programs, not for reading.

## Next

- [Build a set](build-a-set.md)
- [The glossary](glossary.md): beat grids, phrases and moods
