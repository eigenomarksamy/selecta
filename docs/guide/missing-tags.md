# Find the tracks missing a title or an artist

A list of every track that would show up blank or "Unknown" on a CDJ, so you
know what to tag.

## What you need

- A music folder: every audio file in it is read, MP3, FLAC, WAV, AIFF, M4A
  and OGG alike.
- About 10 seconds for a few thousand tracks on your own computer, or 20 on
  the site.

## Steps

1. In the sidebar, under **Commands**, click **catalog**.
2. Choose the folder beside **directory**: **Choose folder…** on the site,
   **Browse…** in `selecta web` ([how](where-to-run.md#steps)).
3. Tick `--missing-metadata`.
4. Click **Run selecta catalog**. The log lists each track it finds as it
   goes.
5. Under **Wrote**, click the report, `catalog/missing_metadata_Music.csv` for
   a folder named `Music`.

<details>
<summary>On the command line</summary>

```ps1
selecta catalog "D:\Music" --missing-metadata
```

It prints one line per track, and writes the list to
`out\catalog\missing_metadata_Music.csv`.

</details>

## What you get

A table with one row per track to fix:

- **missing** says what is missing: `title`, `artist` or `title+artist`.
- **track name** and **artist** hold whatever the file does have, so a track
  missing only its artist is still recognisable.
- **filepath** is where the file is. A play button beside it plays the track.
- **error** is filled only for a file that could not be read at all. It is
  listed as missing both, and the error says why, so a damaged file is not
  mistaken for an untagged one.

Tag the files in your tagger of choice, then run it again: the list is
rewritten on every run, so what is left is what still needs a tag.

> **Get more out of it**
>
> - A tag holding only spaces counts as missing. A tag reading "Unknown" does
>   not, since that is what the tag says.
> - Untagged files are most often WAV and AIFF: type `.wav` into the table's
>   filter to see them together.
> - selecta reads the tags and never changes them.
> - On the site, the report lives in the tab: **Open raw** keeps a copy
>   ([Keep your work](keep-your-work.md)).

## Next

- [Make a spreadsheet of the whole library](library-spreadsheet.md)
- [Find duplicate tracks](duplicates.md)
