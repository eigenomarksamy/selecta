# Build a set

Put tracks from your library in the order you will play them, see what each
is missing, and take the set into Rekordbox.

## What you need

- Your library, one of two ways:
  - **a Rekordbox collection XML:** in Rekordbox, **File › Export Collection
    in xml format**. It has every track with the BPM and key Rekordbox found.
  - **a library selecta read,** from a `master.db`, a USB or a folder: run
    **library** under **Commands** on it first. A folder's library has only
    what the files' tags say, and tags rarely carry a BPM.
- Setcraft, **Sets** in the sidebar. It works the same on the site and in
  `selecta web`.

## Steps

1. Click **Sets** in the sidebar. Under **Library**, load yours: choose the
   XML in **Load a library**, or pick a library selecta read from the list
   beside it and click **Open**.
2. Click **New set**. Give it a **Name**, and a **Target length** such as
   `2:00` if you like. A set with a target length is built by slots: under
   **Order**, **Make 30 slots** makes one place for every 4 minutes, or type
   your own average or a count. Prefer to add tracks one after another?
   Choose **Build by: free-form**.
3. In the set's **Library** section, search or filter by artist, title, BPM,
   length or key, tick the tracks you want, choose where in **add to**, the
   end of the order, a position in it, or the pool, and click **Add**.
   To see only the tracks that mix with the last track of the order, or with
   the one before the position you are adding at, click **Mixes with…**.
   Click **⇄** on any track's row, in the library, the order or the pool, to
   match that track instead, and **✕** to clear it. The **Mix** column says
   why each track fits, such as `8A → 9A (+1 mix), +2.1%`, and sorts by the
   closest.
   Or let setcraft suggest: under **Suggestions**, click **Suggest tracks…**
   and choose **for** the end of the order or a position in it. It lists the
   tracks that mix with the track before that place and the one after it,
   the closest key move first, then the closest BPM, each with why. Tick
   **From the pool only** to choose among the tracks you set aside, and
   click **add here** on the one you want; the next suggestions are for the
   place after it.
4. Put the **Order** right: drag a track by its handle, or focus the handle
   and move it with ↑ ↓, Home and End, or type a position and press Enter.
   The **Pool** holds tracks you are keeping in mind but have not placed.
   Built by slots, give each slot a **purpose**, such as `warm-up`, and
   candidates: in the library, choose **add to: a slot's candidates** and
   its number; on a pool track, type the slot's number in its **slot** box
   and press Enter, or drag the track onto the slot. Choose one of a slot's
   candidates with the round buttons under it, or the arrow keys. A slot
   with candidates and none chosen is **incomplete**, and the **Order**
   heading counts the filled, incomplete and empty slots. **+ slot** inserts
   a slot before another, **empty** sends a slot's tracks to the pool, and
   **✕** removes the slot, its tracks to the pool too.
5. Read the **Flags** column, and fill in a track's playing BPM, playing
   length or a note where you need them.
6. Read **Warnings**, under the pool: each pair of tracks whose keys or BPMs
   do not mix, and what each track lacks. Click **seen** to keep one in the
   list as read, or **dismiss** to leave it out; **Checks** below the list
   says which keys and BPMs count as mixing. On a pair that does not mix,
   **instead of #9** or **instead of #10** lists the tracks that would fit
   between their neighbours in that one's place; **swap in** puts one there
   and moves the track it replaces to the pool. An empty slot in the order
   has **suggest**, which does the same for the slot.
7. Under **Export**, choose **.m3u8** and click **Download .m3u8**. In
   Rekordbox, import it as a playlist: **File › Import › Import Playlist**.

<details>
<summary>On the command line</summary>

Setcraft is part of the page, with no command of its own. The command line
reads the library it builds from:

```ps1
# your Rekordbox library, into out\library\library_master.json
selecta library
selecta library E:/            # a USB
selecta library "D:\Music"     # a folder, from its tags
```

</details>

## What you get

A set with its tracks in order, each with its own BPM, key and length, and
the flags that tell you what to check:

- `no artist`, `no title`, `no BPM`, `no key`, `key not read`, `no length`:
  the library lacks it, so that track cannot be checked against the others.
- `repeat of #5`: the track is already in the set, at that position.
- `not in the library`: the library loaded now does not have it. The set
  keeps it as it was added.
- `key 9A → 3A`, `BPM +14.8%`: the track before this one does not mix with
  it. By default, keys mix by a perfect mix (the same key), a -1 or +1 mix
  (one step round the Camelot wheel) or a scale change (the relative major
  or minor), and BPMs within 10% at 1:1, half or double, or 3:4 and 4:3.

The same appear in **Warnings**, as one list for the set. Dismissing a
warning is kept with those two tracks: put another track between them and
the new pair is checked afresh. A dismissed warning stays dismissed in the
set's file.

The **.m3u8** is a playlist of the tracks' files, which Rekordbox reads as a
playlist of tracks it already has. **Text** gives the tracklist as lines to
copy or download, and **HTML** a page with the columns you choose, artwork and
notes included, that opens in any browser.

> **Get more out of it**
>
> - A library read from a folder lacks most BPMs. The box above the library's
>   table, which says how many tracks have no BPM, fills the gaps from your
>   collection XML or a library read from a `master.db` or a USB: **Fill from
>   a file…**, or pick one and click **Fill**. Fill before you build, since
>   a track keeps the values it was added with.
> - A track's own BPM and length never change. Its playing BPM and playing
>   length are yours, for a track you will pitch or cut.
> - Keys read in Camelot (`8A`), Open Key (`1m`) or musical names (`Am`), and
>   show as your library writes them.
> - Under **Checks**, turn **key lock** off if you play without it: a track
>   you pitch with a playing BPM is then checked in the key it is heard in.
> - **Checks** also has four moves for an effect, off until you switch them
>   on: an **energy boost** (two steps up, 1A → 3A), a **diagonal mix**
>   (1A → 12B, 1B → 2A), a **jaw's mix** (seven steps up, a semitone,
>   1A → 8A) and a **mood shifter** (1A → 4B, 1B → 10A). Switched on, the
>   suggestions offer them after the closer moves, and the warnings pass
>   them.
> - On the site, a library read from a picked folder has paths only the tab
>   knows, so the **.m3u8** export asks where that folder is on your
>   computer.

## Next

- [Bring in a playlist or a tracklist](import-a-set.md)
- [Keep your work](keep-your-work.md): the tab forgets your sets when it
  closes
