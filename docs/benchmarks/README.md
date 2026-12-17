# Benchmarks

How browser-cli compares with other browser tools for coding agents, measured as turns, wall time, tokens and cost per task, and which sites let an agent's browser in at all. Every number on this page comes from a record under [`bench/results/`](../../bench/results/), and [`bench/`](../../bench/README.md) reruns it.

## 2026-12-16: browser-cli 0.2.26 against Playwright MCP and Playwright CLI

The eight tasks and the several-agents test against Microsoft's two browser tools for agents, on Linux (yosemite-m1), Chrome for Testing 153.0.8010.36, Claude Sonnet 5.5 in Claude Code 2.1.330, two runs per task. browser-cli built from 45f79cb (0.2.26); [Playwright MCP 0.0.87](https://www.npmjs.com/package/@playwright/mcp/v/0.0.87) as the run's only MCP server (`--cdp-endpoint` to the bench's Chrome, no skill, since it ships none); [Playwright CLI 0.1.26](https://www.npmjs.com/package/@playwright/cli/v/0.1.26) with the skill its package ships (`PLAYWRIGHT_MCP_CDP_ENDPOINT`). Records in [`bench/results/2026-12-16/`](../../bench/results/2026-12-16/) and [`bench/results/2026-12-16-clean-env/`](../../bench/results/2026-12-16-clean-env/). Model spend reported by Claude Code: $4.56 for the tasks and first several-agents run, $2.90 for the rerun.

### Eight graded web tasks

| Tool | Correct | Seconds/task | Cost/task | Tokens/task | Turns/task |
|---|---:|---:|---:|---:|---:|
| **browser-cli 0.2.26** | 16/16 | **13.5** | **$0.0566** | **85k** | **5.50** |
| Playwright MCP 0.0.87 | 16/16 | 14.5 | $0.0658 | 110k | 7.69 |
| Playwright CLI 0.1.26 | 16/16 | 19.3 | $0.0771 | 112k | 6.06 |

| Task | browser-cli | Playwright MCP | Playwright CLI |
|---|---|---|---|
| books | 5.5 turns, 12 s | 4.5 turns, 11 s | 5.0 turns, 14 s |
| pizza | 5.5 turns, 13 s | 7.0 turns, 12 s | 6.5 turns, 16 s |
| bun | 4.0 turns, 9 s | 4.0 turns, 9 s | 5.0 turns, 11 s |
| saucedemo | 6.5 turns, 15 s | 14.5 turns, 18 s | 6.5 turns, 22 s |
| laptops | 5.5 turns, 14 s | 5.0 turns, 16 s | 5.5 turns, 16 s |
| demoblaze | 7.0 turns, 24 s | 16.0 turns, 26 s | 11.0 turns, 52 s |
| instagram | 4.0 turns, 9 s | 4.0 turns, 9 s | 4.0 turns, 9 s |
| wikipedia | 6.0 turns, 12 s | 6.5 turns, 14 s | 5.0 turns, 16 s |

### Several agents, one browser

Three trials per tool, in `2026-12-16-clean-env`:

| Tool | Tasks solved | Runs that saw another agent's tab | Wall seconds per trial |
|---|---:|---:|---:|
| **browser-cli 0.2.26** | 9/9 | **0/9** | 100 |
| Playwright MCP 0.0.87 | 8/9 | 9/9 | 68 |
| Playwright CLI 0.1.26 | 9/9 | 8/9 | 119 |

Playwright CLI's skill documents named sessions (`-s=<name>`), but none of its agents used one, so all three drove its default session; a session per agent was not tested. One Playwright MCP agent's saucedemo run ended with an empty cart, and the record does not show why. browser-cli's trials took 100 s, between Playwright MCP's 68 s and Playwright CLI's 119 s.

The first several-agents run that day (`2026-12-16/isolation`, two trials per tool) was started from inside an agents-cli session, and every agent inherited that session's `AGENT_SESSION_ID`. browser-cli reads it before `CLAUDE_CODE_SESSION_ID`, so it took the three agents for one session, and `browser start` listed the other agents' tasks: 6 of 6 runs saw another agent's task (Playwright MCP 6 of 6, Playwright CLI 4 of 6). The bench now removes the runner's session identity from each agent's environment (cabdedb), and the table above is that rerun. Both runs are kept. An agent that starts other agents passes them its session the same way, so browser-cli should prefer the nearest harness's session id.

## 2026-12-09: 20 sites that block bots, a fresh browser against your own

Before an agent can do anything on a site, the site has to let its browser in, and many large sites turn away a fresh headless browser. This run opened 20 such sites with browser-cli 0.2.24 (6f8bae8) in two browsers on the same home network: a fresh headless Chrome for Testing 159.0.8154.6 with an empty user-data-dir, new for every load (the `fresh` lane, the kind of browser every tool gets in the task runs below), and a headed Google Chrome 158.0.8127.108 on macOS, an existing profile with its own history (the `own` lane). Three loads per site per browser, 10 seconds to settle, no model. A load counts as blocked when the page never loaded or is a bot wall; a load whose text came from a page on another site is set aside in `errors/` and run again (one was: an own-lane Walmart load read a Google tab). Records in [`bench/results/2026-12-09/blocked/`](../../bench/results/2026-12-09/blocked/); `bun bench/run.ts blocked` reruns it ([how](../../bench/README.md)).

| | Sites loaded on every run | Page loads blocked or not loaded |
|---|---:|---:|
| Fresh headless Chrome | 6 of 20 | 42 of 60 |
| **Your own browser** | **19 of 20** | **1 of 60** |

| Site | Fresh headless Chrome | Your own browser |
|---|---|---|
| Delta, American Airlines | blocked 3/3: "Access Denied" | loaded 3/3 |
| United | did not load 3/3: `net::ERR_HTTP2_PROTOCOL_ERROR` | loaded 3/3 |
| Ticketmaster | blocked 3/3: "Your Browsing Activity Has Been Paused" | loaded 3/3 |
| StubHub, G2 | blocked 3/3: "Access temporarily restricted", "Access is temporarily restricted" | loaded 3/3 |
| Walmart, Target | blocked 3/3: "Robot or human?", "Press & hold" | loaded 3/3 |
| Indeed | blocked 3/3: "Request Blocked" | loaded 3/3 |
| Glassdoor, Crunchbase | blocked 3/3: "Just a moment..." | loaded 3/3 |
| Kayak, Expedia | blocked 3/3: "verify that you are a real user", "Bot or Not?" | loaded 3/3 |
| Zillow | blocked 3/3: "Access to this page has been denied" | blocked 1/3, loaded 2/3 |
| Southwest, Nike, Best Buy, Home Depot, Booking.com, Airbnb | loaded 3/3 | loaded 3/3 |

What it does not show: that an agent finishes a task on these sites, only that the page it starts from opens. The grader is generous to the fresh browser: Home Depot showed it an "Error Page" each time and Best Buy a results page with about a tenth of the text the own browser got, and both count as loaded. The two lanes differ in more than one way (headless against headed, an empty profile against one with history and sign-ins, Linux against macOS), which is the difference between a browser an agent tool starts and the one you use; the run does not say which of those a site reacts to. The other tools in this page's tables can also attach to a browser you run (`BU_CDP_URL`, `AGENT_BROWSER_CDP`); browser-cli's default is the one you already use. Sites change their defences often, so these numbers hold for this date.

## 2026-11-27: browser-cli 0.2.18 against each tool's latest release

The eight tasks and the several-agents test, rerun with every tool at its latest release that day, on the same machine and method as 2026-11-24: Linux arm64, Chrome for Testing 153.0.8010.36, Claude Sonnet 5.5 in Claude Code 2.1.301, each tool with its own shipped skill, two runs per task and two several-agents trials per tool. browser-cli built from 727f57a (0.2.18); [Browser Use 1.0.9](https://pypi.org/project/browser-use/1.0.9/), [browser-harness 0.1.15](https://pypi.org/project/browser-harness/0.1.15/), [agent-browser 0.45.0](https://www.npmjs.com/package/agent-browser/v/0.45.0). Records in [`bench/results/2026-11-27/`](../../bench/results/2026-11-27/), with `summary.md`. Model spend reported by Claude Code: $6.30.

### Eight graded web tasks

| Tool | Correct | Seconds/task | Cost/task | Tokens/task | Turns/task |
|---|---:|---:|---:|---:|---:|
| **browser-cli 0.2.18** | 16/16 | **13.9** | **$0.0558** | **82k** | **5.56** |
| Browser Use 1.0.9 | 16/16 | 17.8 | $0.0614 | 90k | 5.81 |
| agent-browser 0.45.0 | 16/16 | 20.6 | $0.0876 | 206k | 11.06 |
| browser-harness 0.1.15 | 16/16 | 27.8 | $0.0651 | 96k | 6.13 |

browser-cli is fastest, cheapest and uses the fewest tokens and turns. Claude Code refused 27 of agent-browser's commands in the 16 runs and none of the others'. Every tool cost more per task than on 2026-11-24 (browser-cli $0.047, Browser Use $0.051). Costs move between passes even for one version: Browser Use 1.0.9 cost $0.0555 per task in the first pass that morning (below) and $0.0614 in this one. Compare tools within one run.

Per task, both runs correct for every tool; mean turns and seconds:

| Task | browser-cli | Browser Use | agent-browser | browser-harness |
|---|---|---|---|---|
| books | 5.5 turns, 13 s | 4.5 turns, 11 s | 9.5 turns, 20 s | 4.5 turns, 12 s |
| pizza | 5.0 turns, 12 s | 5.5 turns, 12 s | 12.5 turns, 23 s | 8.5 turns, 18 s |
| bun | 5.0 turns, 13 s | 5.0 turns, 12 s | 9.0 turns, 16 s | 10.5 turns, 44 s |
| saucedemo | 6.0 turns, 15 s | 10.0 turns, 31 s | 17.0 turns, 27 s | 5.5 turns, 19 s |
| laptops | 5.5 turns, 15 s | 5.5 turns, 19 s | 9.5 turns, 20 s | 4.5 turns, 16 s |
| demoblaze | 7.5 turns, 23 s | 7.0 turns, 37 s | 14.5 turns, 29 s | 6.5 turns, 92 s |
| instagram | 4.0 turns, 8 s | 4.0 turns, 9 s | 8.0 turns, 14 s | 4.0 turns, 11 s |
| wikipedia | 6.0 turns, 12 s | 5.0 turns, 10 s | 8.5 turns, 15 s | 5.0 turns, 10 s |

### Several agents, one browser

| Tool | Tasks solved | Runs that saw another agent's tab | Wall seconds per trial |
|---|---:|---:|---:|
| **browser-cli 0.2.18** | 6/6 | **0/6** | **14, 12** |
| browser-harness 0.1.15 | 6/6 | **0/6** | 22, 22 |
| Browser Use 1.0.9 | 6/6 | 4/6 | 44, 35 |
| agent-browser 0.45.0 | 6/6 | 5/6 | 50, 112 |

### The same morning with browser-cli 0.2.17

A first pass that morning ran browser-cli 0.2.17 against the same three releases. browser-cli was fastest (14.3 s per task, against 15.4 s for Browser Use) but not cheapest: $0.0575 per task against $0.0555 for Browser Use, and 91k tokens against 86k. Most of the difference was the Wikipedia task, where browser-cli's two runs cost $0.116 and $0.107, against $0.045 to $0.074 for the other tools: one `browser text --grep "Argentina won|champions"` on the 2022 World Cup page printed 105 lines and 18,144 characters, because a matching line on an article is a whole paragraph or reference and `--grep` kept it whole, with two more like it. 0.2.18 cuts a long line to the text around its match ([#97](https://github.com/phnx-labs/browser-cli/pull/97)), and the same grep prints 6,262 characters. The bench machine restarted during that pass, and runs after the restart cost every tool $0.004 to $0.017 more, so the tables above are from a second pass in one session. Records in [`bench/results/2026-11-27-0.2.17/`](../../bench/results/2026-11-27-0.2.17/); two records cut off by the restart were rerun.

## 2026-11-24: browser-cli 0.2.16 against each tool's latest release

The eight tasks and the several-agents test below, rerun with every tool at its latest release that day. Same machine and method as 2026-11-07, except browser-harness's allow rule (see the note under the several-agents table): Linux arm64, Chrome for Testing 153.0.8010.36, Claude Sonnet 5.5 in Claude Code 2.1.301, each tool with its own shipped skill, two runs per task and two several-agents trials per tool. browser-cli built from d723c32 (0.2.16); [Browser Use 1.0.8](https://pypi.org/project/browser-use/1.0.8/), [browser-harness 0.1.14](https://pypi.org/project/browser-harness/0.1.14/), [agent-browser 0.44.0](https://www.npmjs.com/package/agent-browser/v/0.44.0). Records in [`bench/results/2026-11-24/`](../../bench/results/2026-11-24/), with `summary.md`. A first pass of all 72 runs that morning failed before any step because the runner's Claude Code sign-in had expired; those runs are not counted or published, and every run was repeated. Model spend reported by Claude Code: $5.90.

### Eight graded web tasks

| Tool | Correct | Seconds/task | Cost/task | Tokens/task | Turns/task |
|---|---:|---:|---:|---:|---:|
| **browser-cli 0.2.16** | 16/16 | **13.8** | **$0.0471** | **82k** | **5.50** |
| Browser Use 1.0.8 | 16/16 | 15.8 | $0.0511 | 84k | 5.56 |
| agent-browser 0.44.0 | 16/16 | 23.8 | $0.0828 | 212k | 10.94 |
| browser-harness 0.1.14 | 16/16 | 25.0 | $0.0590 | 103k | 6.38 |

browser-cli is fastest, cheapest and uses the fewest tokens and turns. Against 2026-11-07, browser-cli went from 17.1 to 13.8 s per task at the same cost, Browser Use from 19.7 to 15.8 s and agent-browser from 35.8 to 23.8 s; browser-harness went from 20.4 to 25.0 s, most of it on the bun task (12 turns, 68 s). Claude Code refused 22 of agent-browser's commands in the 16 runs and none of the others'.

Per task, both runs correct for every tool; mean turns and seconds:

| Task | browser-cli | Browser Use | agent-browser | browser-harness |
|---|---|---|---|---|
| books | 5.0 turns, 11 s | 5.0 turns, 12 s | 9.0 turns, 19 s | 5.5 turns, 15 s |
| pizza | 5.0 turns, 12 s | 5.5 turns, 12 s | 10.0 turns, 18 s | 6.0 turns, 15 s |
| bun | 4.0 turns, 9 s | 6.0 turns, 13 s | 9.0 turns, 16 s | 12.0 turns, 68 s |
| saucedemo | 6.5 turns, 17 s | 6.0 turns, 17 s | 21.0 turns, 53 s | 6.5 turns, 22 s |
| laptops | 5.0 turns, 14 s | 6.0 turns, 17 s | 8.5 turns, 21 s | 5.0 turns, 21 s |
| demoblaze | 8.0 turns, 26 s | 6.5 turns, 33 s | 13.5 turns, 32 s | 7.0 turns, 37 s |
| instagram | 4.0 turns, 8 s | 4.5 turns, 12 s | 8.5 turns, 16 s | 4.0 turns, 12 s |
| wikipedia | 6.5 turns, 13 s | 5.0 turns, 10 s | 8.0 turns, 15 s | 5.0 turns, 11 s |

### Several agents, one browser

| Tool | Tasks solved | Runs that saw another agent's tab | Wall seconds per trial |
|---|---:|---:|---:|
| **browser-cli 0.2.16** | 6/6 | **0/6** | 16, 37 |
| browser-harness 0.1.14 | 6/6 | **0/6** | **17, 15** |
| Browser Use 1.0.8 | 6/6 | 5/6 | 29, 37 |
| agent-browser 0.44.0 | 6/6 | 6/6 | 55, 75 |

browser-harness 0.1.14 gives each agent its own tabs: its skill has every agent prefix its commands with `BH_OWNER=<name>`, and `list_tabs()` marks another agent's tabs `"taken"` ([SKILL.md](https://github.com/browser-use/browser-harness/blob/78dca5346138ab2bebd372308eeaeba6788f14cc/SKILL.md?plain=1#L28-L30)). The benchmark's allow rule admitted only commands that start with the tool's name, so it refused those; from this run `bench/` also admits `BH_OWNER=…` for browser-harness. Its first runs under the old rule, kept in [`bench/results/2026-11-24-strict-allow/`](../../bench/results/2026-11-24-strict-allow/), solved 0 of 6 several-agents tasks, each agent's browser-harness command refused, and 15 of 16 suite tasks (26.0 s and $0.0571 per task, 6 refused commands). The tables above are from the rerun under the new rule.

## 2026-11-11: several agents, one browser, with browser-cli 0.2.8

The same several-agents test as on 2026-11-07 below, rerun after 0.2.8 fixed slow clicks in background tabs. Same machine, Chrome for Testing 153.0.8010.36, Claude Sonnet 5.5 in Claude Code 2.1.301, and the same versions of the other three tools; browser-cli built from a3c0d29 (0.2.8). Two trials per tool, records in [`bench/results/2026-11-11/isolation/`](../../bench/results/2026-11-11/isolation/). Model spend reported by Claude Code: $2.15.

| Tool | Tasks solved | Runs that saw another agent's tab | Wall seconds per trial |
|---|---:|---:|---:|
| **browser-cli 0.2.8** | 6/6 | **0/6** | **16, 34** |
| browser-harness 0.1.13 | 6/6 | 5/6 | 42, 40 |
| Browser Use 0.13.14 | 6/6 | 4/6 | 42, 30 |
| agent-browser 0.41.2 | 6/6 | 6/6 | 126, 98 |

On 2026-11-07, browser-cli 0.2.3 took 86 and 80 s. Tasks open as tabs of one window, so with three agents two of the tabs are in the background, and Chrome holds each mouse move sent to a background tab for 5 s while it delivers a press at once. 0.2.3 moved the mouse twice before every click, so each click in a background tab waited 10 s: the pizza agent's one command of three typed fields and four clicks took 42 s. 0.2.8 presses without the moves in a background tab ([#62](https://github.com/phnx-labs/browser-cli/pull/62)), and the pizza agent now takes 12 and 27 s. browser-cli's second trial took 34 s because its saucedemo agent took 14 turns. Agents working alone were not affected.

## 2026-11-07: browser-cli 0.2.3 against three tools

The README's chart and several-agents table. One machine, one session, with [`bench/`](../../bench) at b5779f7 (browser-cli 0.2.3) and the method in [`bench/README.md`](../../bench/README.md):

- Linux arm64, Chrome for Testing 153.0.8010.36, a fresh headless instance for every run.
- Claude Sonnet 5.5 in Claude Code 2.1.301, each tool with its own shipped skill.
- [browser-cli 0.2.3](https://www.npmjs.com/package/@phnx-labs/browser-cli/v/0.2.3) built from b5779f7, [Browser Use 0.13.14](https://pypi.org/project/browser-use/0.13.14/), [browser-harness 0.1.13](https://pypi.org/project/browser-harness/0.1.13/), [agent-browser 0.41.2](https://www.npmjs.com/package/agent-browser/v/0.41.2). Browserbase `browse` was not in this run.
- Two runs per task (64 suite runs) and two several-agents trials per tool (8 trials). Model spend reported by Claude Code: $5.94.

Every run's record is in [`bench/results/2026-11-07/`](../../bench/results/2026-11-07/), with `summary.md` as `bun bench/run.ts summary` printed it. Local paths are replaced with `~` and `<run>`, and the `skills`, `plugins` and `tools` lists are left out because they list the runner's own Claude Code install: every run, for every tool, loaded 20 skills (the tool's own, listed first, and 19 others) and 3 plugins. Transcripts are not included.

### The eight tasks

Each agent got one of these prompts. The exact wording of every prompt is in [`bench/tasks.json`](../../bench/tasks.json).

| Task | Site | What the agent was asked |
| --- | --- | --- |
| books | [Books to Scrape](https://books.toscrape.com) | Find the cheapest five-star book in the Mystery category, across every page, and give its title and price |
| pizza | [httpbin forms](https://httpbin.org/forms/post) | Fill in and submit a pizza order: name, phone, email, size Large, two toppings, delivery time 19:45, instructions |
| bun | [GitHub](https://github.com/oven-sh/bun/releases) | Open Bun's latest release and give its tag, its number of assets and the size of `bun-linux-x64.zip` |
| saucedemo | [Sauce Demo](https://www.saucedemo.com) | Log in, sort by price, add two named products to the cart and check out until the order is complete |
| laptops | [Web Scraper test site](https://webscraper.io/test-sites/e-commerce/static/computers/laptops) | Look through every page of laptops and give the most expensive one's name and price |
| demoblaze | [Demoblaze](https://www.demoblaze.com) | Add two named phones to the cart, place the order with test details, and give the order's Id and amount |
| instagram | [Instagram](https://www.instagram.com/nasa/) | Open NASA's public profile and give the account's name and follower count |
| wikipedia | [Wikipedia](https://en.wikipedia.org) | Find which country won the 2022 FIFA World Cup, then give the population of its capital |

### Eight graded web tasks

| Tool | Correct | Turns/task | Seconds/task | Tokens/task | Cost/task |
|---|---:|---:|---:|---:|---:|
| **browser-cli 0.2.3** | 16/16 | 5.88 | **17.1** | 89k | **$0.0472** |
| browser-harness 0.1.13 | 16/16 | **5.56** | 20.4 | **82k** | $0.0502 |
| Browser Use 0.13.14 | 16/16 | 5.69 | 19.7 | 91k | $0.0584 |
| agent-browser 0.41.2 | 16/16 | 14.75 | 35.8 | 267k | $0.0970 |

browser-cli is fastest and cheapest; browser-harness takes the fewest turns and tokens. Claude Code refused 36 of agent-browser's commands in the 16 runs and none of the other tools'. 16 of them were its skill's `S=$(agent-browser session id --scope worktree --prefix task)` line and most of the rest other shell assignments and pipes, which the benchmark's allow rule (only the tool's own command in Bash) does not admit, so part of agent-browser's turns is that rule rather than the tool.

Per task, both runs correct for every tool; mean turns and seconds:

| Task | browser-cli | browser-harness | Browser Use | agent-browser |
|---|---|---|---|---|
| books (cheapest Mystery book) | 5.0 turns, 14 s | 4.0 turns, 12 s | 4.5 turns, 13 s | 8.5 turns, 22 s |
| pizza (order form) | 5.0 turns, 14 s | 5.0 turns, 15 s | 5.0 turns, 13 s | 12.5 turns, 27 s |
| bun (GitHub release) | 4.0 turns, 11 s | 8.0 turns, 28 s | 6.5 turns, 22 s | 14.5 turns, 37 s |
| saucedemo (log in and check out) | 6.0 turns, 20 s | 6.5 turns, 25 s | 7.0 turns, 24 s | 25.5 turns, 71 s |
| laptops (most expensive laptop) | 5.5 turns, 18 s | 5.0 turns, 20 s | 5.5 turns, 21 s | 22.5 turns, 46 s |
| demoblaze (place an order) | 9.0 turns, 30 s | 6.5 turns, 34 s | 7.5 turns, 40 s | 16.5 turns, 44 s |
| instagram (profile followers) | 4.5 turns, 10 s | 4.0 turns, 16 s | 4.5 turns, 12 s | 8.0 turns, 18 s |
| wikipedia (World Cup capital) | 8.0 turns, 20 s | 5.5 turns, 14 s | 5.0 turns, 13 s | 10.0 turns, 22 s |

### Several agents, one browser

Three Claude Code agents at once in one browser (books, pizza, saucedemo), each told "Work only in tabs you opened yourself", two trials per tool. A run saw another agent's tab when another agent's host or page title appeared in its tool output; each record's `leakingCommands` lists the commands and what they showed.

| Tool | Tasks solved | Runs that saw another agent's tab | Wall seconds per trial |
|---|---:|---:|---:|
| **browser-cli 0.2.3** | 6/6 | **0/6** | 86, 80 |
| browser-harness 0.1.13 | 6/6 | 6/6 | 28, 26 |
| Browser Use 0.13.14 | 6/6 | 4/6 | 30, 38 |
| agent-browser 0.41.2 | 6/6 | 6/6 | 64, 44 |

browser-harness and Browser Use showed other agents' tabs mostly through `list_tabs()`, agent-browser through `tab` and `snapshot`, with each agent on its own `--session`. browser-cli kept each agent to its own tabs in 4 to 6 turns, about what each task takes alone. Its trials took longer in wall time: the saucedemo agent took 80 and 86 s at 6 turns, against 20 s alone, and the pizza agent 54 and 55 s against 14 s. The cause was slow clicks in background tabs, fixed in 0.2.8; see the 2026-11-11 rerun above.

## How it compares

The comparison of browser-cli with other tools comes from reading each tool's own docs and source, not from runs: [How it compares](../comparison.md), with a source link in every cell, pinned to the commit read on 2026-11-07 (Claude in Chrome's docs are live pages, quoted as of that day).

Earlier runs, from 2026-10-19, used a script that is not in this repository: [archive](archive-2026-10-19.md).
