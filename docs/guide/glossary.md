# Glossary

The words the how-tos cannot do without, in a line or two each.

- **Beat grid:** where Rekordbox placed every beat of a track, and the tempo
  that follows from them. A CDJ syncs and quantizes by it.
- **BPM:** beats per minute, a track's tempo. The grid's BPM is measured; a
  BPM tag in a file is only what someone wrote there.
- **Camelot key:** a key written as a number and a letter, such as `8A` for A
  minor, so keys that mix well sit next to each other: the same number, or
  one step around. **Open Key** writes the same as `1m`, and setcraft reads
  either, or a musical name such as `Am`.
- **Client ID:** the name of a Spotify app, 32 letters and digits, which lets
  selecta read your playlists through it. Made once, in
  [Spotify setup](https://selecta.eigenomar.com/#/spotify).
- **Clipping:** samples at or past the loudest a file can hold. They distort
  on any player, a CDJ's included.
- **Collection XML:** your whole Rekordbox library in one file, from
  **File › Export Collection in xml format** in Rekordbox.
- **CSV:** a table as plain text, one row a line, which any spreadsheet opens.
  Most of selecta's reports are CSV.
- **`export.pdb`:** the database Rekordbox writes onto a USB, with each
  track's BPM and key. selecta reads it with no Rekordbox installed.
- **Fingerprint:** a short summary of how a recording sounds, so two files of
  the same recording match whatever their names, formats or tags.
- **Job:** one run of a command, with its log and the reports it wrote.
- **LUFS:** the unit of loudness as people hear it. The lower the number, the
  quieter: -8 is loud for club music, -14 is a streaming service's level.
- **`master.db`:** your Rekordbox library's own database, on your computer.
  selecta reads it and never changes it.
- **`.m3u8`:** a playlist file: a list of paths to audio files, which
  Rekordbox and most players import.
- **Mood:** high, mid or low, the energy Rekordbox decided a track has. It
  decides what its phrases are called.
- **Phrase:** a part of a track as Rekordbox heard it, such as an intro, a
  verse, a chorus or an outro, with the beat it starts and ends on.
- **Placeholder:** a line of an imported set that matched no track in your
  library, kept in its place as the file wrote it.
- **Pool:** the tracks a set holds without a place in its order yet.
- **Report:** the file a command writes, usually a CSV, which the page opens
  in a view made for it.
- **Spectral cutoff:** the highest pitch a file has any sound at. An encoder
  cuts it off to save space, so a low cutoff gives away a low bitrate.
- **Transcode:** a file converted from a lower quality one, such as a
  "320 kbps" MP3 made from a 128. It sounds no better than its source.
- **True peak:** the loudest point of the audio once played back, which can be
  above any one sample. Above 0 dBTP, it clips on playback.
- **USB:** here, a drive exported from Rekordbox for CDJs: the music under
  `Contents`, and Rekordbox's database and analysis under `PIONEER`.

[Every how-to](README.md)
