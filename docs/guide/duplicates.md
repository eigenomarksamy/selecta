# Find duplicate tracks

Tracks you have twice, found by how they sound: a copy saved under another
name, or an MP3 and a FLAC of the same recording, which names and sizes miss.

## What you need

- A music folder. Every folder inside it is searched.
- Time: about a second for every seven tracks on your own computer, so ten
  minutes for a few thousand, and about three times that on the site. A big
  folder is worth starting before a break.
- Nothing to install: selecta brings the fingerprinting program it needs.

## Steps

1. In the sidebar, under **Commands**, click **duplicates**.
2. Choose the folder beside **directory** ([how](where-to-run.md#steps)).
3. If your files carry a musical key in their tags, as most do once Rekordbox
   or a key tool has seen them, tick `--require-key`: the run is much faster.
4. Click **Run selecta duplicates**. The progress bar shows how far it is and
   the time left. You can open other pages meanwhile; **Jobs** brings you
   back.
5. When it ends, click `duplicates/duplicates.json` under **Wrote**.
6. For each group, play the copies and decide which to keep.

<details>
<summary>On the command line</summary>

```ps1
selecta duplicates "D:\Music"
# faster, when keys are tagged
selecta duplicates "D:\Music" --require-key
# sizing only, see below
selecta duplicates "D:\Music" --skip-fingerprint
```

The report is `out\duplicates\duplicates.json`, with a CSV of the same groups
beside it. `selecta web` opens either as groups.

</details>

## What you get

The duplicate groups: how many, and how many tracks are in them. Each group
shows its copies side by side, with what differs between them highlighted:
title, BPM, key, format or folder. Press play on one copy, then on
another: the second starts where the first was, so you hear the same moment of
both. **Copy path** copies a file's path, to find it in your file manager.

selecta only reports. It never moves, renames or deletes a file: removing the
copy you do not want is yours to do.

Which copy to keep: usually the lossless one or the higher bitrate, the one
with the better tags, and the one your Rekordbox library already points at.

> **Get more out of it**
>
> - `--skip-fingerprint` is a sizing run, not an answer: it groups tracks by
>   length alone, so its groups are far too big. Use it to see how long the
>   real run will take.
> - `--require-bpm` sounds like `--require-key` but is not: BPM tags are
>   often missing, and every file without one is left out of the run.
> - `--fingerprint-threshold` sets how alike two recordings must sound, 0.85
>   by default. Unrelated music scores about 0.5, not 0.

## Next

- [Find files that are not the quality they claim](quality.md), to choose
  between two copies
- [Check a Rekordbox collection or a USB](rekordbox.md), for duplicates in
  Rekordbox by name
