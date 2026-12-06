# Arc

An Arc profile is driven natively through Apple Events, not CDP. The task's tabs open in an Arc window of their own, the agent window, which `browser` opens behind the user's apps the first time a task needs it and reuses after that. Arc shares a Space's tabs between its windows, so your tabs also list in the user's sidebar, but the user's window keeps the tab they had and Arc is not brought forward. If the agent window is the only visible Arc window, the user may be working in it, so a new tab there hands their tab back right after it loads.

## Screenshots

`browser screenshot` selects your tab in the agent window and captures that window without raising it. The image is the page only: Arc's sidebar, which lists the user's tabs, and the toolbar are cropped off. It needs the Computer helper (`computer setup`), which holds the macOS Screen Recording permission, and the agent window on screen with its sidebar showing, not minimized or on another desktop. `-q raw` is a PNG of a quality-100 JPEG capture. A capture is kept only when macOS titles the window with your tab's title, so a page whose title keeps changing (an unread count, say) can fail with `did not show the task's tab`. The service reads Arc's layout from the signed-in user's `~/Library/Application Support/Arc`, so a service started under a redirected `HOME` refuses every capture.

Do not minimize or close the agent window. A closed one, and possibly a minimized one, is replaced by a new window on the next `start`, and tasks in the old one cannot take screenshots.

A task started before the agent window existed has its tab in the user's own window, and its screenshot is refused. Start a new task.

## What Arc cannot do

These fail with `Native Arc does not support <capability>`, and the line after it names what to do in Arc instead:

- asynchronous JavaScript: `evaluate` runs synchronous expressions only
- the page's own JavaScript variables: `evaluate` and `wait --fn` run beside the page and share only its DOM, so `window.app` reads as undefined. Check the page instead, for example `browser wait --selector '.loaded'` or `--fn "document.body.innerText.includes('Done')"`
- `console` and `errors` capture, `requests` and `responsebody`
- `record`, `pdf`, `upload`, `download`, `set viewport`
- key presses other than `press Enter`, `press Tab` and `press Escape`, and mouse moves: `hover`, `click --at X,Y` and `scroll --at-x/--at-y`. Click by ref instead (`browser refs`, then `browser click <ref>`). `press Enter` acts as a real Enter on what has focus: the page's own Enter handling first (a chat composer sends), then a line break in a textarea or editor, a click on a button or link, or the form's submission for a field. When nothing takes it, `press` fails and says so. `press Tab` moves focus to the next field, button or link in tab order unless the page handles Tab itself; it fails past the last one, and when focus is inside a frame or shadow root. `press Escape` always succeeds: it reaches the page's own handlers (a menu closes), hides the open popover or closes the open modal `<dialog>`, so check the page afterwards. `browser scroll` without `--at-x/--at-y` scrolls the page
- `click --text`: click by ref

`click` and `type` work with Arc behind the user's apps: `click` sends the pointer events a real click does, and `type` reaches the page as trusted input, so React forms and rich editors accept it.

Never switch to a different browser because Arc cannot do a step. Read the page as text instead, for example `browser evaluate "document.body.innerText.slice(0, 4000)" --task <task>`, and say the capture was not possible. Never pick another profile from `browser profiles list` to get around it.

Never drive Arc with `computer` (`click`, `key`, `type`, `type-text`, `raise`) or AppleScript `activate`. They take the user's pointer, keyboard and clipboard and bring Arc in front of their work. When `browser` cannot do a step, tell the user which step and why.

Do not pass an async function to `evaluate`. Arc starts running it before the CLI rejects it, so side effects such as clicks still happen and a retry repeats them. Write the step as one synchronous expression.

## Sharing the user's Arc

- The user can click your tab in their own sidebar. Before any step that writes data (a note, a message, a form submit), check the page is still yours: `browser evaluate "location.href" --task <task>`. If the URL changed, stop and tell the user. Do not write into whatever page is showing.
- Do not run `browser tab focus`; `screenshot` selects the tab it captures.
- A screenshot is refused while another Arc window shows your tab: selecting it in the agent window would take it from that window.

## Errors

- `Creation marker did not resolve exactly one tab`: Arc created the tab late. Run your next command with the same `--task`; the task adopts the tab once it appears.
- `Arc Apple Event timed out`: Arc was busy. Retry once.
- `Owned Arc tab … is missing from its original window/Space`: the tab was closed or moved, or the agent window was closed. Start a new task; it opens a new agent window.
- `ScreenCaptureKit timed out` or `did not show the task's tab when it was captured`: three captures failed. Retry the screenshot once.
- `does not show its sidebar anchored`: the agent window's sidebar is hidden. Tell the user; a capture would not know where the page starts.
- `The agent's Arc window is not on screen`: it is minimized or on another desktop. Tell the user; do not raise it.
