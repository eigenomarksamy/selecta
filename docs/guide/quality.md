# Find files that are not the quality they claim

What each file's audio really is, beside what its tags and Rekordbox say it
is: a "320 kbps" that was made from a 128, a file that clips, one that is
damaged.

## What you need

- A music folder or a Rekordbox USB. Every audio file in it is measured.
- Time: about two seconds a file on your own computer, and five or six on the
  site, which measures at most 100 files a run. Start with a sample.
- In `selecta web` and on the command line, `ffmpeg` and `ffprobe` installed,
  and selecta's quality part, `pip install -e ".[quality]"` or `".[all]"`. On
  the site, nothing.

## Steps

1. In the sidebar, under **Commands**, click **quality**.
2. Choose the folder or the USB beside **directory**
   ([how](where-to-run.md#steps)).
3. Type `50` into `--limit` for a first sample.
4. To compare with your Rekordbox library: on the site, choose its
   `master.db` beside `--db-path` (in `%APPDATA%\Pioneer\rekordbox`).
   `selecta web` reads your library on its own, and a USB's own database is
   read without asking.
5. Click **Run selecta quality**.
6. Under **Wrote**, click `quality/quality_Music.csv`, then tick **with an
   issue only**, or click one of the issues above the table.

<details>
<summary>On the command line</summary>

```ps1
selecta quality "D:\Music" --limit 50   # a sample first
selecta quality "D:\Music"              # every file
selecta quality E:/ --db-path "D:\backup\master.db"
# the files' own claims only
selecta quality "D:\Music" --no-rekordbox
```

</details>

## What you get

A table of every file measured, with what its tags and Rekordbox claim written
under each measurement, and any claim the audio contradicts highlighted. Above
it, how many files have an issue, the median loudness, and how many peak above
0 dBTP. The **+** beside a file opens the full comparison: measured, file
metadata and Rekordbox, side by side. Its play button plays the file.

The issues it names:

- `transcode?`: a lossy file whose sound stops short of its bitrate. A
  "320 kbps" cut at 16 kHz sounds like a 128.
- `lossy source?`: a lossless file made from a lossy one.
- `upsampled?`: a high sample rate with nothing above the original's.
- `padded bits`: 16-bit audio stored as 24-bit.
- `clipping`, `decode errors`, `undecodable`: too many samples at full scale,
  damaged frames, or no audio at all.
- `mono in stereo`, `out of phase`: both channels alike, or channels that
  cancel on a mono system.
- `header …` and `rekordbox …`: a bitrate, sample rate, bit depth or length
  that the audio contradicts.

> **Get more out of it**
>
> - An issue with a "?" is evidence, not a verdict: a few honest encoders and
>   lo-fi masters stop short too. Play the file before you replace it.
> - Sort by **lowest spectral cutoff first** to put the likeliest transcodes
>   at the top, or by **loudest first** to find the tracks that will jump out
>   of a mix.
> - A whole library is a job for `selecta web` or the command line, where
>   `--jobs` measures several files at once.

## Next

- [Find duplicate tracks](duplicates.md), to keep the better copy
- [The glossary](glossary.md): transcodes, LUFS, true peak and clipping
