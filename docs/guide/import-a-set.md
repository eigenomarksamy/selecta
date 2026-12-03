# Bring in a playlist or a tracklist

A set made somewhere else, brought into setcraft in its order, with each line
found in your library.

## What you need

- Your library loaded in **Sets** first, so the lines are found in it
  ([Build a set](build-a-set.md), step 1).
- One of these files:
  - a tracklist: a text file of one `Artist - Title` or `Title - Artist` a
    line. Numbers and timestamps at the start are left out.
  - an `.m3u8` or `.m3u` playlist;
  - a playlist Rekordbox exported to a file (`.txt`);
  - your Rekordbox collection XML, whose playlists you choose from a list;
  - a set setcraft exported (`.setcraft.json`).

## Steps

1. Click **Sets** in the sidebar, and check **Library** names your library.
2. Click **Import…** and choose the file.
3. For a tracklist, say which side of each line is the artist, **Artist -
   Track** or **Track - Artist**: the first lines show both ways. Click
   **Import**.
4. For a collection XML, tick the playlists to bring in, or **All**, and click
   **Import**. Each becomes a set.
5. Read the notice: how many lines it found, and which it could not place.
6. For each line it could not place, choose one of the tracks it offers,
   search the library for the right one, or click **Keep as placeholder**.

<details>
<summary>On the command line</summary>

Importing is part of the page, with no command of its own. An `.m3u8` can
come from anywhere, and a tracklist from
[Save a Spotify playlist as a list](save-a-playlist.md).

</details>

## What you get

A new set, its tracks in the file's order. Each line is found by Rekordbox's
own id where the file has one, then by the file's path, then by artist, title
and length. A line that matches nothing, or more than one track, keeps its
place in the order and is listed, on the import and on the set's page, until
you settle it. A placeholder you keep stays in the set as the file wrote it,
flagged `not in the library`.

> **Get more out of it**
>
> - Loading another library later finds the set's tracks again in it, and the
>   lines still unplaced are offered against the new one.
> - A set exported with **Export** imports into another tab or another
>   computer the same way, its order, notes and artwork included
>   ([Keep your work](keep-your-work.md)).
> - The file is read in the tab and never uploaded, and nothing in it
>   changes.

## Next

- [Build a set](build-a-set.md): order it, read its flags, and take it into
  Rekordbox
- [Keep your work](keep-your-work.md)
