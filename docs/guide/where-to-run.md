# Choose where to run selecta

selecta runs in three places, and they do the same things: pick the one that
suits you, then open a music folder in it.

## What you need

- **The site,** [selecta.eigenomar.com](https://selecta.eigenomar.com/): a
  current Chrome, Edge or Firefox, and nothing to install. Your files are read
  in the tab and never uploaded. It is the quickest start, and slower on big
  jobs.
- **`selecta web`:** the same page, run by selecta on your own computer. It
  needs Python, selecta installed, and Node once to build the page (the
  README's [Install](../../README.md#install)). It runs at full speed, and its
  reports stay on disk.
- **The command line:** selecta installed, and a terminal. Every how-to has
  its version, folded under its steps.
- A music folder, or a Rekordbox USB plugged in.

## Steps

1. Open [selecta.eigenomar.com](https://selecta.eigenomar.com/), or type
   `selecta web` in a terminal, which opens the page in your browser. The
   site starts Python in the tab, which takes a few seconds.
2. In the sidebar, under **Commands**, click the command you want, such as
   **catalog**. Each command has a form: its boxes are the command's options,
   and an empty box means the default.
3. Choose the folder:
   - on the site, click **Choose folder…** beside **directory**. Chrome and
     Edge ask to let the page view the folder's files: allow it. Firefox may
     call it an upload, but nothing leaves the tab.
   - in `selecta web`, click **Browse…**, open the folder, and click **Use
     this folder**, or type its path into the box.
4. On the site, wait for **Picked:** and the number of audio files it found.
   A large folder takes the browser a few seconds to list. Chrome and Edge
   leave out a file or folder whose name starts with two dots, without
   saying so: rename it first
   ([Files the site leaves out](troubleshooting.md#files-the-site-leaves-out)).
5. Click **Run selecta catalog**, or the command's own **Run** button. The job's
   page shows what it prints as it goes.

<details>
<summary>On the command line</summary>

```ps1
pip install -e ".[all]"      # once, from a clone of selecta
selecta --help               # every command
selecta catalog "D:\Music"   # a command, on a folder
selecta catalog --help       # every option of one command
```

</details>

## What you get

The job's page: its log, a progress bar with the time left once the command
reports how far it is, and **Cancel**. When it ends, **Wrote** lists the
reports it wrote, and each opens in a view made for it. **Jobs** and
**Reports** in the sidebar list them again later.

> **Get more out of it**
>
> - The site and `selecta web` remember what you typed in each form, so the
>   next run starts from it. **Reset** clears it.
> - Each job page shows the run as a `selecta …` command line, ready to paste
>   into a terminal.
> - On the site, log in to Spotify before choosing a folder: the login
>   reloads the page, and a reload forgets picked folders.
> - On the site, `quality` measures at most 100 files a run, and decoding
>   audio is slower than on your own computer: for a whole library, use
>   `selecta web` or the command line.

## Next

- [Find the tracks missing a title or an artist](missing-tags.md), a quick
  first run on any folder
- [Keep your work](keep-your-work.md): where reports go, on the site and off
  it
