| Tool | Version | Correct | Turns/task | Seconds/task | Tokens/task | Cost/task |
|---|---|---:|---:|---:|---:|---:|
| browser-cli | 0.2.26 (45f79cb) | 16/16 | 5.50 | 13.5 | 85k | $0.0566 |
| playwright-mcp | 0.0.87 | 16/16 | 7.69 | 14.5 | 110k | $0.0658 |
| playwright-cli | 0.1.26 | 16/16 | 6.06 | 19.3 | 112k | $0.0771 |

| Task | browser-cli | playwright-mcp | playwright-cli |
|---|---|---|---|
| books | 2/2, 5.5 turns, 12 s | 2/2, 4.5 turns, 11 s | 2/2, 5.0 turns, 14 s |
| pizza | 2/2, 5.5 turns, 13 s | 2/2, 7.0 turns, 12 s | 2/2, 6.5 turns, 16 s |
| bun | 2/2, 4.0 turns, 9 s | 2/2, 4.0 turns, 9 s | 2/2, 5.0 turns, 11 s |
| saucedemo | 2/2, 6.5 turns, 15 s | 2/2, 14.5 turns, 18 s | 2/2, 6.5 turns, 22 s |
| laptops | 2/2, 5.5 turns, 14 s | 2/2, 5.0 turns, 16 s | 2/2, 5.5 turns, 16 s |
| demoblaze | 2/2, 7.0 turns, 24 s | 2/2, 16.0 turns, 26 s | 2/2, 11.0 turns, 52 s |
| instagram | 2/2, 4.0 turns, 9 s | 2/2, 4.0 turns, 9 s | 2/2, 4.0 turns, 9 s |
| wikipedia | 2/2, 6.0 turns, 12 s | 2/2, 6.5 turns, 14 s | 2/2, 5.0 turns, 16 s |

| Tool | Version | Tasks solved | Agent runs that saw another agent's tab | Wall seconds/trial |
|---|---|---:|---:|---:|
| browser-cli | 0.2.26 (45f79cb) | 6/6 | 6/6 | 113 |
| playwright-mcp | 0.0.87 | 6/6 | 6/6 | 20 |
| playwright-cli | 0.1.26 | 5/6 | 4/6 | 49 |

Runs: 48 suite, 6 isolation trials. Model spend reported by Claude Code: $4.56.
