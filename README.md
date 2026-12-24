<div align="center">

# browser-cli

**Browser automation for your coding agent, in the browser you're already signed into.**<br>
Several agents at once, each in its own tabs. Chrome, Arc, Brave, Edge, Comet, Dia, Firefox or the browser built into VS Code, on this machine or another one over SSH.

<img src="docs/assets/three-agents.gif" alt="Three Claude Code agents work at once in one Brave window, each in its own tab: one finds the cheapest mystery book, one fills a pizza order form, one checks out two items. Each pane shows the agent's current browser command, then its answer." width="100%">
  <br><sub>A real run on 2026-10-19, shown at 2×: three Claude Code agents, one browser, each in the tab its task owns.</sub>

<a href="#supported-browsers"><img src="docs/assets/logos/chrome.png" width="32" height="32" alt="Chrome" title="Chrome"></a>&nbsp;
<a href="#supported-browsers"><img src="docs/assets/logos/arc.png" width="32" height="32" alt="Arc" title="Arc"></a>&nbsp;
<a href="#supported-browsers"><img src="docs/assets/logos/brave.png" width="32" height="32" alt="Brave" title="Brave"></a>&nbsp;
<a href="#supported-browsers"><img src="docs/assets/logos/edge.png" width="32" height="32" alt="Edge" title="Edge"></a>&nbsp;
<a href="#supported-browsers"><img src="docs/assets/logos/comet.png" width="32" height="32" alt="Comet" title="Comet"></a>&nbsp;
<a href="#supported-browsers"><img src="docs/assets/logos/dia.png" width="32" height="32" alt="Dia" title="Dia"></a>&nbsp;
<a href="#supported-browsers"><img src="docs/assets/logos/chromium.png" width="32" height="32" alt="Chromium" title="Chromium"></a>&nbsp;
<a href="#supported-browsers"><img src="docs/assets/logos/firefox.png" width="32" height="32" alt="Firefox" title="Firefox"></a>&nbsp;
<a href="#supported-browsers"><img src="docs/assets/logos/vscode.png" width="32" height="32" alt="VS Code" title="VS Code"></a>

[![npm](https://img.shields.io/npm/v/@phnx-labs/browser-cli?style=flat-square&color=C9A962&labelColor=0d1117)](https://www.npmjs.com/package/@phnx-labs/browser-cli)
[![CI](https://img.shields.io/github/actions/workflow/status/phnx-labs/browser-cli/test.yml?branch=main&style=flat-square&label=tests&labelColor=0d1117)](https://github.com/phnx-labs/browser-cli/actions/workflows/test.yml)
[![skills.sh](https://img.shields.io/badge/skills.sh-npx%20skills%20add%20phnx--labs%2Fbrowser--cli-555?style=flat-square&labelColor=0d1117)](https://skills.sh/phnx-labs/browser-cli)
[![License](https://img.shields.io/badge/license-Apache--2.0-555?style=flat-square&labelColor=0d1117)](LICENSE)

[Install](#install) · [Features](#features) · [Benchmark](#benchmark) · [How it compares](#how-it-compares) · [FAQ](#faq) · [Docs](#docs)

[browser-cli.sh](https://browser-cli.sh/?ref=github) · [Why we open-sourced it](https://phoenix.so/blog/browser-cli?ref=github)

</div>

Agents usually get a fresh browser that is signed in to nothing, so they stop at login pages and CAPTCHAs. `browser` is one command Claude Code, Codex or Cursor runs from its shell to read, click and type in your own browser instead.

- **Your logins.** The agent works in a profile you already use, or one you sign into once.
- **Several agents, no collisions.** Every `browser start` opens a task that owns its tabs, so agents sharing one browser don't read, type into or close each other's pages.
- **Passwords stay on their site.** `browser type --secret stripe.com/PASSWORD` types a saved password the agent never sees, and a bundle named after a site types only on that site: on any other page it is refused and nothing is typed ([how](docs/use-cases/fill-forms-and-check-out.md)).

**Measured, with every run published:** of 20 large sites (Delta, Ticketmaster, Walmart, Indeed, Expedia and more), a fresh headless Chrome failed to get in on 42 of 60 page loads, while browser-cli in a Chrome profile already in use, on the same network, failed on 1 of 60 (2026-12-09, [sites and block pages](docs/benchmarks/README.md#2026-12-09-20-sites-that-block-bots-a-fresh-browser-against-your-own)). Against Microsoft's Playwright MCP and Playwright CLI on the same eight tasks (2026-12-16), browser-cli was the cheapest ($0.057 per task, against $0.066 and $0.077) with the fewest turns, about as fast as Playwright MCP (13.5 s against 14.5 s; Playwright CLI 19.3 s), and with three agents in one browser none of its agents saw another's tab in 9 runs, against 9 of 9 and 8 of 9. On eight web tasks in Claude Code (2026-11-27, each tool's latest release), browser-cli 0.2.18 was the fastest (13.9 s per task) and cheapest ($0.056) of four tools, against 17.8 s and $0.061 for Browser Use, 20.6 s and $0.088 for agent-browser, and 27.8 s and $0.065 for browser-harness. [Benchmark](#benchmark)


## Install

```sh
npx skills add phnx-labs/browser-cli              # teaches your agents to use it
npm install -g @phnx-labs/browser-cli
browser profiles create work --browser chrome     # once: chrome, brave, edge, chromium, comet, dia or arc
browser use work
```

npm needs Node 22.5 or newer; `browser` itself is a compiled binary for macOS, Linux and Windows. In Claude Code the skill also installs as a plugin: `/plugin marketplace add phnx-labs/browser-cli`, then `/plugin install browser@browser-cli`.

Or let your agent set it up. Paste this into Claude Code, Codex, Cursor or any agent with a shell:

```text
Set up browser-cli so you can use my web browser: https://github.com/phnx-labs/browser-cli

1. Install the CLI: npm install -g @phnx-labs/browser-cli (needs Node 22.5 or newer), then check it with: browser --version
2. Install its skill once, the way that fits you:
   - Claude Code: claude plugin marketplace add phnx-labs/browser-cli, then claude plugin install browser@browser-cli
   - Codex, Cursor, OpenCode or another agent: npx skills add phnx-labs/browser-cli -g -y -a <your agent's name, such as codex or cursor>
   Then read the skill now, before you use the browser: browser skills get
3. Set up the browser profile I asked for (this one setup step is the exception to the skill's rule against creating profiles): browser profiles create work --browser chrome, or brave or edge if I use one of those, then: browser use work. That profile starts signed out, so tell me I can sign in once, in the window it opens, to the sites I want you to use. If I use Arc, create it with --browser arc; for Comet add --attach-only. Both attach to the browser I already have open and signed in.
4. Try it: browser start --url https://news.ycombinator.com --snapshot, then browser done. Tell me the title of the top story.

Run browser <command> --help before guessing at a flag.
```

### Supported browsers

| | Browser | `--browser` | Runs on | Connects |
|---|---|---|---|---|
| <img src="docs/assets/logos/chrome.png" width="20" height="20" alt="Chrome logo"> | Chrome | `chrome` | macOS, Linux, Windows | DevTools Protocol |
| <img src="docs/assets/logos/arc.png" width="20" height="20" alt="Arc logo"> | Arc | `arc` | macOS | attaches to the running Arc; every Space is a profile |
| <img src="docs/assets/logos/brave.png" width="20" height="20" alt="Brave logo"> | Brave | `brave` | macOS, Linux, Windows | DevTools Protocol |
| <img src="docs/assets/logos/edge.png" width="20" height="20" alt="Edge logo"> | Edge | `edge` | macOS, Linux, Windows | DevTools Protocol |
| <img src="docs/assets/logos/comet.png" width="20" height="20" alt="Comet logo"> | Comet | `comet` | macOS, Windows | DevTools Protocol, on your signed-in store |
| <img src="docs/assets/logos/dia.png" width="20" height="20" alt="Dia logo"> | Dia | `dia` | macOS | DevTools Protocol, on your signed-in store |
| <img src="docs/assets/logos/chromium.png" width="20" height="20" alt="Chromium logo"> | Chromium | `chromium` | macOS, Linux, Windows | DevTools Protocol, headless too |
| <img src="docs/assets/logos/firefox.png" width="20" height="20" alt="Firefox logo"> | Firefox | listed from `profiles.ini` | macOS, Linux, Windows | WebDriver BiDi |
| <img src="docs/assets/logos/vscode.png" width="20" height="20" alt="VS Code logo"> | VS Code's built-in browser | listed per open window | wherever VS Code runs | the editor's own window |

The Chromium-family browsers also run on another machine and are driven over SSH (`ssh://` endpoints in [profiles](docs/guide/profiles.md)).

## Quick start

```console
$ browser start --url https://example.com --snapshot
readme-qs

Example Domain — https://example.com/
- link "Learn more" [ref=1]

$ browser click 1 --snapshot
Clicked

Example Domains — https://www.iana.org/help/example-domains
- link [ref=1]
- link "Domains" [ref=2]
- link "Protocols" [ref=3]
...

$ browser done
Completed task: readme-qs
```

Captured in Arc. In Chromium-family browsers `click --text "Learn more"` also clicks by name, and every action returns once the page has settled; everywhere, `--snapshot` prints the page it left, so an agent chains known steps in one shell call. Refs, `type`, `select`, dialogs, iframes and the rest are in [Driving a page](docs/guide/driving-a-page.md); every flag is in the [command reference](docs/command-index.md).

## Features

<table>
<tr>
<td width="50%" valign="middle">

### Set up in a minute

Install the CLI and its skill, create a profile for the browser you already use, and the first page with its clickable elements is one command away.

[Docs →](docs/use-cases/set-up-in-a-minute.md)

</td>
<td width="50%">
  <a href="docs/use-cases/set-up-in-a-minute.md"><picture><source srcset="docs/assets/readme-features/set-up-in-a-minute.webp" type="image/webp"><img src="docs/assets/readme-features/set-up-in-a-minute.poster.jpg" alt="A terminal creates a Brave profile, makes it the default, opens Hacker News with its elements listed and clicks &quot;new&quot;" width="100%" /></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Keep work and personal apart

Each profile has its own logins. Sign in once in the profile an agent uses, and your other profiles never share that session.

[Docs →](docs/use-cases/work-and-personal-profiles.md)

</td>
<td width="50%">
  <a href="docs/use-cases/work-and-personal-profiles.md"><picture><source srcset="docs/assets/readme-features/work-and-personal-profiles.webp" type="image/webp"><img src="docs/assets/readme-features/work-and-personal-profiles.poster.jpg" alt="After signing in on the work profile, the same secure page opens for work and sends personal to the login page" width="100%" /></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Research papers and sources

Search, open the source and pull out the numbers that matter. `text --grep` and `text --css` keep a long paper to a few lines.

[Docs →](docs/use-cases/research.md)

</td>
<td width="50%">
  <a href="docs/use-cases/research.md"><picture><source srcset="docs/assets/readme-features/research.webp" type="image/webp"><img src="docs/assets/readme-features/research.poster.jpg" alt="An agent searches arXiv, opens a 2026 paper on web-browsing agents and reads its headline result" width="100%" /></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Check a page on a phone

Emulate an iPhone, iPad or any viewport, reload and screenshot, to check the layout your users see.

[Docs →](docs/use-cases/check-on-a-phone.md)

</td>
<td width="50%">
  <a href="docs/use-cases/check-on-a-phone.md"><picture><source srcset="docs/assets/readme-features/check-on-a-phone.webp" type="image/webp"><img src="docs/assets/readme-features/check-on-a-phone.poster.jpg" alt="Books to Scrape switches from its desktop layout to the iPhone 14 layout" width="100%" /></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Download files

Pick a folder, click the link and wait until the file is on disk, then open it. The agent gets the real path back.

[Docs →](docs/use-cases/download-files.md)

</td>
<td width="50%">
  <a href="docs/use-cases/download-files.md"><picture><source srcset="docs/assets/readme-features/download-files.webp" type="image/webp"><img src="docs/assets/readme-features/download-files.poster.jpg" alt="An agent downloads a full-size photo from Unsplash, opens the file and describes it" width="100%" /></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Keep proof of what it did

Recordings, PDFs and screenshots are saved per task, and `browser sessions` lists them, so you can check the work.

[Docs →](docs/use-cases/keep-proof.md)

</td>
<td width="50%">
  <a href="docs/use-cases/keep-proof.md"><picture><source srcset="docs/assets/readme-features/keep-proof.webp" type="image/webp"><img src="docs/assets/readme-features/keep-proof.poster.jpg" alt="An agent records itself on a GitHub release page, saves a PDF and a screenshot, then opens the PDF" width="100%" /></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Fill forms and check out

Type into fields by their label, pick options and click by name. In Chromium-family browsers each action waits for the page to settle, so steps chain.

[Docs →](docs/use-cases/fill-forms-and-check-out.md)

</td>
<td width="50%">
  <a href="docs/use-cases/fill-forms-and-check-out.md"><picture><source srcset="docs/assets/readme-features/fill-forms-and-check-out.webp" type="image/webp"><img src="docs/assets/readme-features/fill-forms-and-check-out.poster.jpg" alt="An agent logs in to Sauce Demo, adds the two cheapest items and completes the order" width="100%" /></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Use the sites you are signed into

Sign in once and your agent works in that session: HR, CRM and admin tools, including ones with no API or MCP server.

[Docs →](docs/use-cases/signed-in-sites.md)

</td>
<td width="50%">
  <a href="docs/use-cases/signed-in-sites.md"><picture><source srcset="docs/assets/readme-features/signed-in-sites.webp" type="image/webp"><img src="docs/assets/readme-features/signed-in-sites.poster.jpg" alt="An agent adds an employee in an HR system the browser was already signed into" width="100%" /></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Several agents, one browser

Every `browser start` opens a task that owns its tabs, so several agents share one signed-in browser without touching each other's pages.

[Docs →](docs/use-cases/several-agents.md)

</td>
<td width="50%">
  <a href="docs/use-cases/several-agents.md"><picture><source srcset="docs/assets/readme-features/several-agents.webp" type="image/webp"><img src="docs/assets/readme-features/several-agents.poster.jpg" alt="Three Claude Code agents work at once in one Brave window, each in its own tab" width="100%" /></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Design in Figma

In canvas apps the agent works the way a person does: shortcuts, clicks at a position, and the properties panel by label.

[Docs →](docs/use-cases/design-in-figma.md)

</td>
<td width="50%">
  <a href="docs/use-cases/design-in-figma.md"><picture><source srcset="docs/assets/readme-features/design-in-figma.webp" type="image/webp"><img src="docs/assets/readme-features/design-in-figma.poster.jpg" alt="An agent builds an Apple-style mobile landing page in Figma" width="100%" /></picture></a>
</td>
</tr>
</table>

Each clip is a real run, sped up. Its page shows the task, the commands and what came back.

**Also in the box:** `console` and `errors` read a tab's logs, `requests --format har` and `responsebody` read its network traffic, `evaluate` runs JavaScript in the page, `upload` fills file inputs and drop targets, and `stream` keeps one process open for many commands. Every command is in the [reference](docs/command-index.md).

## Benchmark

### Against Playwright MCP and Playwright CLI

The same eight tasks and the several-agents test against Microsoft's [Playwright MCP](https://github.com/microsoft/playwright-mcp) 0.0.87 and [Playwright CLI](https://github.com/microsoft/playwright-cli) 0.1.26, each attached to the same Chrome, on 2026-12-16:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/playwright-dark.svg">
  <img src="docs/assets/playwright-light.svg" alt="2026-12-16: browser-cli 0.2.26 took 13.5 s and $0.057 per task against 14.5 s and $0.066 for Playwright MCP and 19.3 s and $0.077 for Playwright CLI; with three agents in one browser, agents saw another agent's tab in 0 of 9 runs with browser-cli, 9 of 9 with Playwright MCP and 8 of 9 with Playwright CLI" width="100%">
</picture>

- **Cheapest, fewest turns, about as fast as Playwright MCP:** browser-cli 0.2.26 took 13.5 s and $0.057 per task, against 14.5 s and $0.066 for Playwright MCP and 19.3 s and $0.077 for Playwright CLI. Playwright MCP was as fast or faster on 5 of the 8 tasks. It used 5.5 turns and 85k tokens per task, against 7.7 and 110k for Playwright MCP and 6.1 and 112k for Playwright CLI. The gap is widest on multi-step shops (demoblaze: 7 turns for browser-cli, 16 for Playwright MCP) and closes on single-page reads.
- **Each agent keeps to its own tabs:** with three agents at once, none saw another's tab with browser-cli (0 of 9), against 9 of 9 with Playwright MCP, whose tab list shows every tab in the browser, and 8 of 9 with Playwright CLI, whose agents all used its default session (its skill documents named sessions, `-s=`, but no agent used one). browser-cli's trials took longer: 100 s each, against 68 s for Playwright MCP.
- **Every tool answered all 16 task runs correctly.**

### Against Browser Use, browser-harness and agent-browser

Four browser tools on eight web tasks, Claude Sonnet 5.5 in Claude Code, 2 runs per task, each tool's latest release on 2026-11-27:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/benchmark-dark.svg">
  <img src="docs/assets/benchmark-light.svg" alt="Seconds, cost and tokens per task for browser-cli and three other browser tools over 8 tasks on 2026-11-27; browser-cli is fastest at 13.9 s, cheapest at $0.056 and uses the fewest tokens (82k)" width="100%">
</picture>

- **Fastest and cheapest:** browser-cli 0.2.18 took 13.9 s and $0.056 per task, against 17.8 s and $0.061 for Browser Use 1.0.9, 20.6 s and $0.088 for agent-browser 0.45.0, and 27.8 s and $0.065 for browser-harness 0.1.15.
- **Fewest tokens and turns:** browser-cli used 82k tokens and 5.6 turns per task, against 90k and 5.8 for Browser Use.
- **Every tool answered all 16 runs correctly.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/crossed-tabs-dark.svg">
  <img src="docs/assets/crossed-tabs-light.svg" alt="Runs where an agent saw another agent's tab, out of 6, on 2026-11-27: browser-cli 0, browser-harness 0, Browser Use 4, agent-browser 5" width="100%">
</picture>

- **No agent saw another's tabs with browser-cli or browser-harness** when three agents worked in one browser at once; browser-harness keeps each agent to its own tabs from 0.1.14. With Browser Use and agent-browser, agents saw each other's tabs in 4 and 5 of 6 runs.

Method, per-task results and the run records: [Benchmarks](docs/benchmarks/README.md). Rerun it with [`bench/`](bench/README.md).

## How it compares

| Tool | Several agents in one browser | Another machine | Your signed-in browser |
| --- | --- | --- | --- |
| **browser-cli** | [Each task owns its tabs](docs/use-cases/several-agents.md) | [Over SSH](docs/guide/remote.md) | [Yes, any profile](docs/guide/profiles.md) |
| [browser-harness](https://github.com/browser-use/browser-harness) | [Each agent's own tabs (`BH_OWNER`), from 0.1.14](https://github.com/browser-use/browser-harness/blob/78dca5346138ab2bebd372308eeaeba6788f14cc/SKILL.md?plain=1#L28-L30) | Any CDP URL | Yes, after Chrome's Allow dialog |
| [agent-browser](https://agent-browser.dev) | [A browser per session, or opt-in `--pin-tab`](https://agent-browser.dev/sessions) | [Any CDP URL](https://agent-browser.dev/cdp-mode) | [Copies or attaches to your profile](https://agent-browser.dev/sessions) |
| [Browserbase `browse`](https://github.com/browserbase/stagehand/tree/main/packages/cli) | A browser per session | Any CDP URL | `--auto-connect` to local Chrome |
| [Playwright CLI](https://github.com/microsoft/playwright-cli) | A browser per session | CDP URL or Playwright server | After Chrome's toggle, or the extension |
| [Playwright MCP](https://github.com/microsoft/playwright-mcp) | A tab group per client (extension) | CDP URL or Playwright server | Through the extension |
| [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Any session can close any page | Any CDP URL | After an Allow dialog, Chrome 144+ |
| [Claude in Chrome](https://code.claude.com/docs/en/chrome) | [A tab group per session](https://code.claude.com/docs/en/chrome) | Not documented | [Yes, through the extension](https://code.claude.com/docs/en/chrome) |
| [Playwriter](https://playwriter.dev) | [Tabs shared across sessions](https://playwriter.dev/docs/sessions) | [`playwriter serve` over a LAN or tunnel](https://playwriter.dev/docs/remote-access) | [Yes, through the extension](https://playwriter.dev) |

Read from each tool's own docs and code on 2026-11-07; browser-harness re-read at 0.1.14 on 2026-11-24. The source for every cell is in [docs/comparison.md](docs/comparison.md).

## Security and privacy

- **An agent with `browser` acts as you.** It can read and click anything your signed-in profile can. Give it a dedicated profile, signed in only to the sites it needs, when it should not see your personal accounts.
- **No telemetry.** `browser` talks only to the browsers and machines you point it at. The exceptions: the first recording on a machine without ffmpeg installs it, and once a day in a terminal it runs `browser doctor --json` in the background. That asks registry.npmjs.org for the latest version, runs your login shell (`$SHELL -l -i`, so your rc files) to see what `browser` resolves to, runs `--version` on each `browser` on PATH, and, with `browser.device` set, runs `browser --version` on that hub over ssh or the relay. A global npm install runs the shell and PATH checks once. `BROWSER_NO_UPDATE_NOTIFIER=1`, `CI`, `CODESPACES`, `BUILD_NUMBER` or `RUN_ID` turns all of it off.
- **Remote control is off by default.** Another machine can drive this browser only after `browser remote-control on`.

Details: [SECURITY.md](SECURITY.md).

## FAQ

- [Why a CLI instead of an MCP server, or plain Playwright?](https://github.com/phnx-labs/browser-cli/discussions/56)
- [How many tokens does browsing cost?](https://github.com/phnx-labs/browser-cli/discussions/57)
- [Can a web page trick my agent?](https://github.com/phnx-labs/browser-cli/discussions/55)
- [Will sites block it, or show CAPTCHAs?](https://github.com/phnx-labs/browser-cli/discussions/40)
- [Does it handle iframes, date pickers, dialogs and canvas apps?](https://github.com/phnx-labs/browser-cli/discussions/61)
- [Does it work headless, in CI or in Docker?](https://github.com/phnx-labs/browser-cli/discussions/43)
- [Is it free?](https://github.com/phnx-labs/browser-cli/discussions/33) Yes: Apache-2.0, no account, and it runs on your machine.

Every question: [Discussions → Q&A](https://github.com/phnx-labs/browser-cli/discussions/categories/q-a). Ideas and what you built are welcome there too.

## Docs

| For | Read |
| --- | --- |
| **Start** | [Getting started](docs/guide/getting-started.md) · [Command reference](docs/command-index.md) |
| **Use cases** | [All ten, with recorded runs](docs/use-cases/README.md) |
| **Guide** | [Driving a page](docs/guide/driving-a-page.md) · [Profiles](docs/guide/profiles.md) · [Remote browsers](docs/guide/remote.md) · [Agent skill](docs/guide/agent-skill.md) · [Troubleshooting](docs/guide/troubleshooting.md) · [History and logs](docs/guide/history-and-logs.md) |
| **Benchmarks** | [Results](docs/benchmarks/README.md) · [How it compares](docs/comparison.md) · [Rerun with `bench/`](bench/README.md) |
| **Contributing** | [Development](docs/development.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) |

browser-cli is built by [Phoenix](https://phoenix.so/?ref=github) ([why we open-sourced it](https://phoenix.so/blog/browser-cli?ref=github)). Apache-2.0.
