# Keep your work

Where reports and sets live, what survives closing the tab, and how to keep
the rest.

## What you need

- The reports and sets you want to keep, on the site or in `selecta web`.

## Steps

1. In `selecta web` and on the command line, reports are already on disk, in
   a folder named for each command under `out`, in the folder selecta was
   started in. Nothing to do for them.
2. On the site, reports live in the tab and are gone when it reloads or
   closes. To keep one, open it from **Reports** in the sidebar, click **Open
   raw**, and save the tab that opens with Ctrl+S (⌘S on a Mac), naming it
   with its own name, such as `missing_metadata_Music.csv`.
3. For sets, on the site and in `selecta web` alike: click **Sets** in the
   sidebar, then **Export**, or **Export all 3 sets** when there are three.
   It downloads one `.setcraft.json` file.
4. Keep the library beside it: your collection XML, or the `library_….json`
   that **library** wrote.
5. Next time, load the library in **Sets**, then click **Import…** and choose
   the `.setcraft.json` file.

<details>
<summary>On the command line</summary>

```ps1
# reports under D:\reports\catalog\
selecta catalog "D:\Music" --out-dir "D:\reports"
# the same for every command in this terminal
$env:SELECTA_OUT_DIR = "D:\reports"
# and for selecta web's runs
selecta web --out-dir "D:\reports"
```

</details>

## What you get

What lasts, and for how long:

- **Reports** in `selecta web` and on the command line stay in `out`
  until you delete them. A new run of the same command replaces its report
  of the same name.
- **Jobs**, the runs and their logs, last until `selecta web` stops, or on the
  site until the tab reloads. Their reports stay where they are.
- **Sets** last through a reload of the tab, and are forgotten when it closes.
  A `.setcraft.json` file keeps them for good, order, notes and artwork
  included.
- **What you typed in a form** is remembered by the browser for the next
  run.
- **On the site, a picked folder** is forgotten on a reload: pick it again.
  **The Spotify login** is kept in the browser until **Log out**.

> **Get more out of it**
>
> - A very large artwork may not fit in what the tab keeps through a reload.
>   The Sets page then says what a reload would lose, so export first.
> - A set's **Export** section writes the set itself as text, `.m3u8` or HTML:
>   a tracklist to share, a playlist for Rekordbox, or a page to keep.
> - On the site, nothing is ever uploaded: an export is a download, and
>   **Open raw** opens the tab's own copy.

## Next

- [Bring in a playlist or a tracklist](import-a-set.md), a saved set
  included
- [When something goes wrong](troubleshooting.md)
