# When something goes wrong

The usual snags, and what to do about each.

## A folder that will not open

- **Chrome or Edge refuses the folder,** often a drive's top folder or a
  system one: click **use the other picker** under **Choose folder…**. The
  browser may call it an upload. It is not: the files are read in the tab.
- **Nothing seems to happen after picking a big folder or a USB:** the
  browser lists every file first, about ten seconds for a full USB, before
  the page can show progress.
- **Picked: 0 audio files:** only audio files, a USB's Rekordbox analysis and
  its database are read, so a folder of artwork or documents has nothing to
  read. Check you picked the folder with the music in it.
- **A run says to pick the folder again:** the page was reloaded, and a
  reload forgets picked folders. Choose it again.
- **`master.db` cannot be found in the file dialog:** its folder is hidden.
  Type `%APPDATA%\Pioneer\rekordbox` into the dialog's name box and press
  Enter.
- **In `selecta web`, a path is refused:** check the drive is plugged in, or
  click **Browse…** and choose the folder instead of typing it.

## Files the site leaves out

Chrome and Edge do not hand the page some names at all, and say nothing
about it. A file named like that is never read, and neither is anything in a
folder named like that, so a track you have can come out **missing** in
`playlist-diff`, or be absent from every report, with no error.

- **Which names:** after its first dot is taken off, a name that still starts
  with a dot, a space or `~`, or that ends with one. In practice that is a
  name starting with two or more dots, `...Before Dawn.mp3` or an album folder
  `...And Then`. One leading dot is fine, as in `.Hidden Track.mp3`, and so
  are dots inside a name, as in `Mr. Blue.mp3`. Windows reserved names such
  as `CON` or `NUL` are left out too.
- **How to tell:** the count after **Picked:** is lower than the folder's
  number of audio files, or a track you know is there comes out missing.
- **What to do:** rename the file or folder so the name no longer starts with
  two dots, for example `Artist - ...Before Dawn.mp3` or `Before Dawn.mp3`,
  and pick the folder again. Or run the command in `selecta web` or on the
  command line, which read every name
  ([Where to run selecta](where-to-run.md)).

## A slow run

- **`duplicates` and `quality` decode audio,** which takes time: about a
  second for every seven tracks for `duplicates`, two seconds a file for
  `quality`, and about three times that on the site. Try a sample first:
  `--limit` for `quality` and `analyze`, `--require-key` for `duplicates`.
- **The time left says "estimating…"** for the first 20 seconds, and settles
  as the run goes.
- **On the site, keep the tab in front:** a browser slows a hidden tab down.
  For a whole library, use `selecta web` or the command line.
- **To stop a run,** click **Cancel** on its page. It stops the way Ctrl+C
  would. On the site, nothing a cancelled run wrote is kept, and earlier
  reports stay as they were.

## A Spotify playlist that cannot be read

- **Only playlists you own or collaborate on can be read,** Spotify's rule
  for every app. Copy the tracks into a playlist of your own in the Spotify
  app, or export the playlist as CSV with [Exportify](https://exportify.net/)
  and give `playlist-diff` the file.
- **Spotify's page says `INVALID_CLIENT`:** the client ID is mistyped, or the
  app lacks this page's redirect address.
  [Spotify setup](https://selecta.eigenomar.com/#/spotify?section=troubleshooting)
  says which, and how to fix it.
- **The login works but the playlist is refused:** your account is not on the
  app's user list, or its owner's Premium has ended.
  [Letting someone else use your app](https://selecta.eigenomar.com/#/spotify?section=sharing)
  explains the list.
- **On the site, picked folders were forgotten after logging in:** the login
  reloads the page. Log in first, then choose the folder.

## Safari

Safari has not been tried. The engine it is built on was: picking folders,
running commands and cancelling work, and the page retries the file reads that
engine sometimes fails, so a run goes through. Playback there is unchecked.
For now, Chrome, Edge or Firefox is the safe choice.

## The page itself

- **`selecta web` says "Not signed in":** open the link it printed in its
  terminal. It changes on every start, so an old bookmark stops working.
- **"selecta web is not reachable":** the terminal running `selecta web` was
  closed, or the command stopped. Start it again.
- **The site says Python did not start:** use a current Chrome, Edge or
  Firefox, and reload.

For anything else, the [README](../../README.md#feature-status) has every
command's limits, and the [glossary](glossary.md) the words.
