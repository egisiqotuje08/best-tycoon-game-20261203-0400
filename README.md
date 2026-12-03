# CIRRUS REACH: SKYPORT TYCOON — READ 3 WINDS, PRICE 6 SERVICES, FILL 24 PLOTS IN 30 DAYS

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/egisiqotuje08/best-tycoon-game-20261203-0400/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/egisiqotuje08/best-tycoon-game-20261203-0400/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

A skyport tycoon on a floating island: read the 3-day wind forecast, price six
services against shifting guest demand, and fill 24 plots in a 30-day season.

- **3 winds** — CALM, TRADEWIND, STORM — drive ship arrivals, guest moods, and
  willingness to pay. Prices ration queues of at most 4; guests turn away labeled
  TOO PRICEY, QUEUE TOO LONG, or NO STORES.
- **6 buildings** — Dock Tower (berths), Cargo Crane (stores), Sky Inn, Balloon
  Depot, Observatory, Market Kiosk — with upgrades that add capacity and payout
  premiums.
- **Crew** — Dockhands add berths, Hosts speed service, a Mechanic prevents
  $220 storm damage and the debris that closes a berth lane.
- **Compounding** — served guests lift the rating, a higher rating makes guests
  pay more and brings word-of-mouth ships; the nightly ledger settles revenue,
  upkeep, wages, and repairs.
- **Goal** — net worth $11,500 and rating 4.0 by Day 30 (Silver $13,500, Gold
  $15,500), with a final profit ledger that names the bad stretch you could
  have avoided.

Play: `node serve.ts`, then open http://localhost:8080. Keyboard and mouse:
1–6 pick a build card, arrows move the plot cursor, Enter builds, +/− set the
selected price, Space pauses, F changes speed, S opens staff & customers.

Static files only, no network: `game/index.html` plus ES modules under
`game/src/`, one file per job (config, wind, buildings, travelers, economy,
crew, events, render, hud, screens, audio, shots, main).
