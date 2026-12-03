# Profiles

A **profile** names a browser, where it runs, and how to reach it. Profiles are stored in `~/.agents/browser/profiles/<machine>.yaml`, or `~/.agents/browser/local/profiles.yaml` for ones only this machine sees.

```sh
browser profiles create work --browser chrome            # local Chrome, port picked for you
browser profiles create hl --browser chromium --headless # headless Chromium
browser profiles list
browser use work                                         # the profile a bare `browser start` uses
browser profiles logins                                  # signed-in sites and accounts per profile
browser profiles logins --json
```

- **Firefox** profiles need no `profiles create`: browser-cli reads Firefox's own `profiles.ini` and lists each profile in `browser profiles list`, ready to use.
- **Comet and Arc** profiles use the stores you are already signed into. On macOS every Arc Space is listed as a profile (`arc-home`, `arc-work`) that attaches to the running Arc. Comet's own profiles are listed the same way (`comet-work`): they attach to a running Comet with remote debugging, or launch Comet on its own store. `browser profiles create agents-comet --browser comet --attach-only` adds one that only attaches.
- **Dia** (macOS) profiles are listed the same way (`dia-personal`), pinned to Dia's own store, and driven over CDP like Comet. Dia names `~/Library/Application Support/Dia` as its `--user-data-dir` and keeps the Chromium store in its `User Data` folder. When Dia is already open without remote debugging, quit it and run the relaunch the error prints. A new, empty Dia store opens Dia's account sign-up and shows no page until someone signs in once, and that includes the `/tmp` store an `ssh://` profile launches when nothing serves its port. Start the signed-in Dia on the remote Mac first (`open -n -g -a Dia --args --remote-debugging-port=<port>`), and the profile attaches to it.
- **Separate profiles keep logins apart.** Each profile has its own cookies, so an agent working in `work` cannot reach what you are signed into in `personal`.

`logins` reads each profile's cookie store where its browser keeps it and reports which supported sites (Google, GitHub, LinkedIn, X and Reddit) have a live session, with the account name from the browser's saved logins. It checks that session cookies exist and never decrypts them. A profile with no rows had its store read and has no live session. A store it cannot read here (a profile declared on another device, a browser reached over `ssh://`, Firefox, a profile never launched on this machine) is listed as `(not read: <reason>)`, and in `--json` as one `{"profile", "service": null, "account": null, "unread"}` row.

Each profile resolves to an endpoint, shown in `browser profiles list`:

- `cdp://127.0.0.1:9222`: a Chromium-family browser over the DevTools Protocol
- `bidi=firefox-bidi://127.0.0.1:9674`: Firefox over WebDriver BiDi
- `ssh://user@box?port=9222`: a browser on another machine, reached over SSH
