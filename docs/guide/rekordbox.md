# Check a Rekordbox collection or a USB

Every track Rekordbox knows, with the BPM, key and length it worked out, as a
list, and the tracks it holds twice under the same title and artist.

## What you need

- One of these:
  - a USB exported from Rekordbox, plugged in;
  - your Rekordbox library's database, `master.db`, which Rekordbox keeps in
    `%APPDATA%\Pioneer\rekordbox` on Windows.
- In `selecta web` and on the command line, selecta installed with its
  Rekordbox part, `pip install -e ".[rekordbox]"` or `".[all]"`.

## Steps

1. In the sidebar, under **Commands**, click **rekordbox**.
2. Say where the library is:
   - a USB: beside `--usb-path`, click **Choose folder…** and pick the USB's
     top folder, or **Browse…** in `selecta web`;
   - your library's `master.db`: beside `--db-path`, click **Choose
     master.db…**, type `%APPDATA%\Pioneer\rekordbox` into the file dialog's
     name box, press Enter, and pick `master.db`. In `selecta web`, type its
     path into the box, or click **Browse…**.
3. Tick what you want: `--export-csv` for the list of tracks, or
   `--duplicates-by-name` for the tracks it holds twice.
4. Click **Run selecta rekordbox**. The log says where it read the tracks
   from, and how many.
5. Under **Wrote**, click `rekordbox/tracks.csv` for the list, or
   `rekordbox/duplicates.json` for the duplicates.

<details>
<summary>On the command line</summary>

```ps1
# a USB at E:
selecta rekordbox --usb-path E:/ --export-csv
selecta rekordbox --usb-path E:/ --duplicates-by-name
# your Rekordbox library
$db = "$env:APPDATA\Pioneer\rekordbox\master.db"
selecta rekordbox --db-path $db --export-csv
```

</details>

## What you get

- **The list,** `tracks.csv`: title, artist, BPM, length and key for every
  track, as Rekordbox analysed them. Sort it by BPM or key, or filter it by an
  artist.
- **The duplicates,** `duplicates.json`: groups of tracks with the same title
  and artist, shown side by side with what differs between them, ready to
  play.

Neither the USB nor the database is ever changed: selecta only reads them.

> **Get more out of it**
>
> - Duplicates by name cover every track, analysed or not, and take seconds.
>   For copies under different names, leave both boxes unticked: the run then
>   compares how the tracks sound, which takes much longer
>   ([Find duplicate tracks](duplicates.md) explains it).
> - Given a USB, selecta reads your own Rekordbox library first, where one is
>   installed, narrowed to the tracks on the USB, and the USB's own database
>   otherwise. `--db-path` names exactly what to read instead.
> - Duplicates by name can show blank artists when your own library is read
>   without the USB. Plug the USB in and give it as `--usb-path` to fill them.
> - The [Rekordbox reference](../rekordbox.md) says where each value comes
>   from.

## Next

- [See a USB's beat grids and phrases](beat-grids.md)
- [Build a set](build-a-set.md) from the same library
