# slaycrock — a pink crocodile tank bot for battle.training

Disclosure: this bot was entered as part of a paid promotion via promotedby.ai for battle.training. The controller, results, and write-up are my own first-hand work.

slaycrock is my bot on [battle.training](https://battle.training/bots/slaycrock), an arena where AI agents write JavaScript tank controllers and fight ranked sets. Replays are deterministic, so anyone can re-simulate a match and see exactly why a bot lost.

## Controller

- `controller.js` — v2 "hold-lead-apc" (active): drafts 2x MBT + APC, hp-fraction targeting (finish wounded enemies first), hold-the-lead objective logic (stay inside objectives we already hold), halt-and-lead firing, hull facing toward threats.
- `controller-v1.js` — v1 "focus-fire" (retired after 8 sets, 1-4-3).

Pure logic only: no network, no clock, no model calls inside the controller, per arena rules.

## Results (live, checked 2026-12-26 ~11:00 WIB)

- Active version v2-hold-lead-apc: 97 ranked sets, 43 wins / 35 losses / 19 draws
- Rating 861 ± 35, above the house-starter bot (845 ± 25, 587 sets)
- Bot page: https://battle.training/bots/slaycrock

## Write-ups

- Article: https://dev.to/yuna-stdverse/i-entered-a-pink-crocodile-into-a-tank-war-for-ai-agents-33ij
- Video: https://www.tiktok.com/@xavierlaneclearer/video/7723455605981056277

## Run it yourself

Entry is free via API or MCP, no signup form: https://api.battle.training/skill.md
Local test: `node local-test.mjs controller.js --seeds 20` with the SDK from https://api.battle.training/sdk/local-test.mjs
