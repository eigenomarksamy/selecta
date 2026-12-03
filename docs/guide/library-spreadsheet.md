# Make a spreadsheet of the whole library

One row per track, with its file name, title and artist, and proof that no
file was left out.

## What you need

- A music folder. This list covers MP3 files only: for every format's tags,
  see [Find the tracks missing a title or an artist](missing-tags.md), or
  [Check a Rekordbox collection or a USB](rekordbox.md) for a Rekordbox
  library.

## Steps

1. In the sidebar, under **Commands**, click **catalog**.
2. Choose the folder beside **directory** ([how](where-to-run.md#steps)).
3. Leave `--missing-metadata` unticked.
4. Click **Run selecta catalog**.
5. Look for `'is_valid': True` at the end of the log, then click the report
   under **Wrote**: `catalog/mp3_file_list_Music.csv` for a folder named
   `Music`.

<details>
<summary>On the command line</summary>

```ps1
selecta catalog "D:\Music"
# a name of your own, in out\catalog\
selecta catalog "D:\Music" --output-csv music.csv
```

</details>

## What you get

- **The spreadsheet,** `mp3_file_list_Music.csv`: a number, the file name,
  the title and the artist of each MP3, which any spreadsheet program opens.
- **A list of every path** it visited, the `_x_val.txt` file beside it.
- **In the log,** tracks that share a title and an artist once "(Original
  Mix)" and the like are set aside, and the check: the folder is walked a
  second time and compared with the export. `'is_valid': True` means every
  file on disk is in it, and nothing in it is gone. A failed check ends the run
  with exit code 1, and the log says which files differ.

> **Get more out of it**
>
> - Run it again after adding music: the check tells you the export is
>   complete, not just written.
> - Tags that could not be read are reported per file, and the export carries
>   on.
> - The page opens the CSV as a table you can filter and sort: click a
>   column's heading.

## Next

- [Find duplicate tracks](duplicates.md), by how they sound rather than their
  names
- [Keep your work](keep-your-work.md)
