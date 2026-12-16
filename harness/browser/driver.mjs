// The regression harness's browser tier (plan, H5c): one command run through
// the page's real form in headless Edge or Chrome, against a served browser
// build, with every report it wrote saved to disk for `regress.py` to compare
// with the native run's.
//
//   node harness/browser/driver.mjs --url http://127.0.0.1:8787 \
//        --folder <the reference clone> --command catalog --out <a folder>
//
// What it does, in the order a person would: open the command's form, pick the
// folder through *use the other picker* (the `<input webkitdirectory>` one,
// which a script can answer; `showDirectoryPicker` needs a person), run it, wait
// for the job page's exit code, then open each report's page and read its
// *Open raw* blob. The page's CSP stops a `fetch` of a `blob:` URL (it is
// connect-src), so the blobs are read from a second tab with the CSP bypassed;
// the tab under test keeps its CSP, so a request the CSP would refuse still
// fails the run as a console error.
//
// It writes `<out>/<report path>` for each report, `<out>/stdout.txt` with the
// job's log, and `<out>/job.json`: the status, exit code, times, what the pick
// mounted, and every console error of the page and its worker. Exit code 0
// when the job succeeded with no console error, 1 when it did not, 2 when the
// driver could not run it.
//
// Two things learned driving this page (CLAUDE.md, the browser build): pass
// `--memory-pressure-off`, and poll from Node rather than `waitForSelector`,
// which never returns under the page's CSP.

import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import puppeteer from "puppeteer-core";

const { values: opts } = parseArgs({
  options: {
    url: { type: "string", default: "http://127.0.0.1:8787" },
    folder: { type: "string" },
    command: { type: "string" },
    out: { type: "string" },
    browser: { type: "string" },
    // The run's own limit, in seconds; booting and picking have theirs.
    timeout: { type: "string", default: "1800" },
    headful: { type: "boolean", default: false },
  },
});

/** Windows' program folders, from the environment, whichever drive they are on. */
const PROGRAMS = [process.env["ProgramFiles(x86)"], process.env.ProgramFiles].filter(Boolean);

/** Edge first, as every earlier browser check used it, then Chrome and Chromium. */
const CANDIDATES = {
  win32: [
    ...PROGRAMS.map((root) => path.join(root, "Microsoft", "Edge", "Application", "msedge.exe")),
    ...PROGRAMS.map((root) => path.join(root, "Google", "Chrome", "Application", "chrome.exe")),
  ],
  linux: ["/usr/bin/microsoft-edge", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"],
  darwin: [
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ],
};

class DriverError extends Error {}

function browserPath() {
  const named = opts.browser || process.env.SELECTA_BROWSER;
  if (named) {
    if (!existsSync(named)) throw new DriverError(`no browser at ${named}`);
    return named;
  }
  const found = (CANDIDATES[process.platform] ?? []).find((p) => existsSync(p));
  if (!found) throw new DriverError("no Edge, Chrome or Chromium found: pass --browser or set SELECTA_BROWSER");
  return found;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** `probe()` until it answers something truthy, or fail after `seconds`. */
async function until(what, seconds, probe, everyMs = 250) {
  const end = Date.now() + seconds * 1000;
  for (;;) {
    const value = await probe();
    if (value) return value;
    if (Date.now() > end) throw new DriverError(`timed out after ${seconds} s waiting for ${what}`);
    await sleep(everyMs);
  }
}

/** The element `find` returns in the page, as a handle that can be clicked, or null. */
async function element(page, find, ...args) {
  const handle = await page.evaluateHandle(find, ...args);
  const el = handle.asElement();
  if (!el) await handle.dispose();
  return el;
}

const seconds = (from, to = Date.now()) => Math.round((to - from) / 100) / 10;

async function main() {
  for (const name of ["folder", "command", "out"]) {
    if (!opts[name]) throw new DriverError(`--${name} is required`);
  }
  const folder = path.resolve(opts.folder);
  const out = path.resolve(opts.out);
  const command = opts.command;
  const url = opts.url.replace(/\/$/, "");
  await mkdir(out, { recursive: true });

  const profile = await mkdtemp(path.join(tmpdir(), "selecta-harness-"));
  const browser = await puppeteer.launch({
    executablePath: browserPath(),
    headless: !opts.headful,
    userDataDir: profile,
    args: ["--memory-pressure-off", "--no-first-run", "--no-default-browser-check"],
  });
  const job = { command, url, browser: await browser.version(), console_errors: [] };
  try {
    const page = await browser.newPage();
    const errors = job.console_errors;
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("workercreated", (w) => w.on?.("console", (m) => m.type() === "error" && errors.push(`worker: ${m.text()}`)));

    const started = Date.now();
    await page.goto(`${url}/#/run/${command}`, { waitUntil: "load" });
    const submitText = `Run selecta ${command}`;
    const findSubmit = (text) => [...document.querySelectorAll("button[type=submit]")].find((b) => b.textContent.trim() === text) ?? null;
    await until("the form, after Python boots", 180, async () => {
      const failed = await page.evaluate(() => document.querySelector(".centered h2")?.textContent ?? null);
      if (failed && /did not start/.test(failed)) throw new DriverError(`the page says: ${failed}`);
      return element(page, findSubmit, submitText);
    });
    job.boot_s = seconds(started);

    // The pick. A real click, so the page's `input.click()` has the user
    // activation a file chooser needs.
    const picking = Date.now();
    const other = await until("the other picker", 30, () =>
      element(page, () => [...document.querySelectorAll("button.link")].find((b) => b.textContent.trim() === "use the other picker") ?? null),
    );
    const [chooser] = await Promise.all([page.waitForFileChooser({ timeout: 30_000 }), other.click()]);
    await chooser.accept([folder]);
    job.picked = await until("the pick to mount", 900, async () => {
      const state = await page.evaluate(() => ({
        picked: [...document.querySelectorAll("p.help")].map((p) => p.textContent).find((t) => t.startsWith("Picked:")) ?? null,
        error: document.querySelector("p.help.error-text")?.textContent ?? null,
      }));
      if (state.error) throw new DriverError(`the pick failed: ${state.error}`);
      return state.picked;
    }, 500);
    job.pick_s = seconds(picking);

    // The run.
    const submit = await element(page, findSubmit, submitText);
    const running = Date.now();
    await submit.click();
    job.id = await until("the job page", 60, async () => {
      const state = await page.evaluate(() => ({
        id: location.hash.match(/^#\/jobs\/(\d+)/)?.[1] ?? null,
        error: document.querySelector(".form .error")?.textContent ?? null,
      }));
      if (state.error) throw new DriverError(`the form refused the run: ${state.error}`);
      return state.id;
    });
    const end = await until(`selecta ${command} to finish`, Number(opts.timeout), () =>
      page.evaluate(() => {
        const status = document.querySelector(".page-head .badge")?.className.match(/status-(\w+)/)?.[1];
        if (!status || status === "running") return null;
        const exit = [...document.querySelectorAll(".page-head p.muted")].map((p) => p.textContent.match(/exit code (-?\d+)/)).find(Boolean);
        return { status, exit_code: exit ? Number(exit[1]) : null };
      }), 1000);
    Object.assign(job, end, { run_s: seconds(running) });

    const log = await page.evaluate(() => [...document.querySelectorAll(".log .log-line")].map((l) => l.textContent));
    await writeFile(path.join(out, "stdout.txt"), log.join("\n") + "\n", "utf8");
    job.outputs = await page.evaluate(() =>
      [...document.querySelectorAll("ul.plain-list a[href^='#/report']")].map((a) => new URLSearchParams(a.getAttribute("href").split("?")[1]).get("path")),
    );

    // Each report's bytes, through its *Open raw* link. The reader tab opens a
    // file of the build, so it gets the same isolation headers as the page:
    // from a page without them (a 404), the fetch of the page's blob fails.
    const reader = await browser.newPage();
    await reader.setBypassCSP(true);
    await reader.goto(`${url}/favicon.svg`, { waitUntil: "load" });
    for (const rel of job.outputs) {
      await page.evaluate((h) => (location.hash = h), `#/report?${new URLSearchParams({ path: rel })}`);
      const blob = await until(`the raw link of ${rel}`, 60, () =>
        page.evaluate(() => [...document.querySelectorAll("a")].find((a) => a.textContent.trim() === "Open raw" && a.href.startsWith("blob:"))?.href ?? null),
      );
      const base64 = await reader.evaluate(async (u) => {
        const data = new Uint8Array(await (await fetch(u)).arrayBuffer());
        let text = "";
        for (let i = 0; i < data.length; i += 0x8000) text += String.fromCharCode(...data.subarray(i, i + 0x8000));
        return btoa(text);
      }, blob);
      const target = path.join(out, ...rel.split("/"));
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, Buffer.from(base64, "base64"));
    }
  } finally {
    await writeFile(path.join(out, "job.json"), JSON.stringify(job, null, 2) + "\n", "utf8");
    await browser.close();
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
  const ok = job.status === "succeeded" && job.exit_code === 0 && job.console_errors.length === 0;
  console.log(JSON.stringify({ ok, ...job }));
  return ok ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(`error: ${e instanceof DriverError ? e.message : e?.stack ?? e}`);
    process.exit(2);
  },
);
