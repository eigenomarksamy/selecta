# Find the tracks of a Spotify playlist your folder lacks

The shopping list between what you listen to and what you can play out: each
track of a playlist, owned, missing, or close enough to check.

## What you need

- A music folder.
- The playlist, one of two ways:
  - **a link** to a playlist you own or collaborate on. Spotify gives nobody
    else's playlist to an app. It needs a Spotify app of your own, made once
    in about five minutes, and Spotify Premium on the account that makes it:
    [Spotify setup](https://selecta.eigenomar.com/#/spotify) walks you through
    it.
  - **a CSV** of any playlist, from [Exportify](https://exportify.net/),
    [TuneMyMusic](https://www.tunemymusic.com/) or
    [Save a Spotify playlist as a list](save-a-playlist.md). No app and no
    login.

## Steps

1. In the sidebar, under **Commands**, click **playlist-diff**.
2. For a link, log in:
   - on the site, paste your app's client ID into the **Spotify login** box
     above the form and click **Log in to Spotify**. Do it before choosing a
     folder: the tab goes to Spotify and back, and comes back logged in.
   - in `selecta web`, paste the client ID into `--client-id`, unless it is
     already set where `selecta web` was started.
3. Paste the playlist's link into **playlist**. For a CSV, click **Choose
   CSV…** there on the site, or **Browse…** in `selecta web`.
4. Choose the folder beside **directory** ([how](where-to-run.md#steps)).
5. Click **Run selecta playlist-diff**. In `selecta web`, a link opens a
   Spotify login in a new tab: agree, and close it when it says so.
6. Under **Wrote**, click `playlist-diff/missing_Digging.csv` for a playlist
   called "Digging".

<details>
<summary>On the command line</summary>

```ps1
# once, then open a new terminal
setx SELECTA_SPOTIFY_CLIENT_ID "<your client id>"
# a link
selecta playlist-diff "<playlist link>" "D:\Music"
# a CSV: no login
selecta playlist-diff "D:\exports\Digging.csv" "D:\Music"
```

</details>

## What you get

How much of the playlist is in the folder, and four tabs:

- **Missing:** nothing in the folder comes close. **Open ↗** opens the track
  on Spotify, and **Copy … as a list** copies the tab's tracks as
  `Artist - Title` lines, to paste into a shop's search. On the site in
  Chrome or Edge, a track you do have can be missing because the browser
  left its file out: a name starting with two dots, such as
  `...Before Dawn.mp3`, is never handed to the page
  ([Files the site leaves out](troubleshooting.md#files-the-site-leaves-out)).
- **Maybe:** something close, listed with the file: a different version, a
  file with no artist tag to confirm it, or a title or artist that only
  nearly agrees. Play the file to decide.
- **Mismatch:** a file under the track's name that is not the track: a mix or
  a podcast saved under it, a preview clip, a download that stopped. Replace
  it.
- **Owned:** the track, with the file it matched and how.

"Extended Mix" and "Radio Edit" count as the same track; a named remix, a dub
or a VIP does not.

> **Get more out of it**
>
> - On the site, the login is kept in the browser until **Log out**. In
>   `selecta web` it is asked for on every run: export the playlist once
>   ([Save a Spotify playlist as a list](save-a-playlist.md)) and compare the
>   CSV as often as you like.
> - For someone else's playlist, copy its tracks into one of your own in the
>   Spotify app (select all, *Add to playlist*), or export it as CSV.
> - Badly tagged files are still read: a title of `Artist - Title`, or a file
>   name such as `03 Artist - Title.mp3`.

## Next

- [Save a Spotify playlist as a list](save-a-playlist.md)
- [When something goes wrong](troubleshooting.md#a-spotify-playlist-that-cannot-be-read)
