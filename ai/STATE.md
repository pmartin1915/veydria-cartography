# Project State — veydria-cartography

> Append-only.

## Tier 1 roadmap status — Rations + supply pressure
- Status: **IMPLEMENTED**.
- `web/src/utils/journey-supply.ts` exists with full model:
  - `SupplyConfig` (rations/water/encumbrance/pack animals)
  - `computeSupplyTimeline`, `applyDailyBurn`, `summarizeSupplyPressure`
  - Forced-march, arid/semi-arid biomes, winter/summer season, per-mode burn multipliers
  - Resupply tiers and Passage capacity scars
- `web/src/utils/journey-supply.test.ts` exists with 36 tests, all green.
- UI wiring (Supply collapsible in planner, URL hash, saved journeys, markdown export) was shipped in prior sessions.

## Playwright smoke tests
- Status: **IMPLEMENTED**.
- `web/e2e/smoke.spec.ts` has 18 smoke tests (counted 2026-10-26) covering map load, route compute, party mount, save/reload, share link, player MD, multi-party, map key, marginalia, travel vignette, Passage mode.
- `web/package.json` has `test:e2e` / `test:e2e:ui` scripts.
- e2e: run `npm run test:e2e` locally; there is no CI e2e job (ci.yml was deleted in `a072da8`, see the CI CORRECTION below).

## Bundle-size budget
- Status: **IMPLEMENTED**.
- `scripts/check-bundle-size.mjs` gates the gzipped app `index-*.js` chunk at 200 KiB.
- Size check: run `npm run check:size` locally after build; no CI runs it (see the CI CORRECTION below).
- Current build: app chunk ~161.95 KiB gzip, 38 KiB headroom.

## Data sync with worldbuilder
- `scripts/sync-world-data.mjs` syncs canonical geography/canon/encounter data. It compares contents since 2026-12-28. Before, it compared file times, so after a fresh checkout it could call old data up to date, and the coordinate list always counted as out of date on Windows (line endings).
- **When:** at the start of a session that works on the map, and at least once a month.
- **How:** bring the lore to its newest `origin/master` first (`WORLDBUILDER_PATH` names another folder, such as a clean worktree). Then `node scripts/sync-world-data.mjs`, `node scripts/derive-manifest.mjs`, and `npm run check:data` in `web/`. Look at the diff of `data/veydria-topology.yaml`: places or routes that moved need a look at the map, words do not. The result goes on a branch, because a merge to master publishes the map site.
- **Last sync:** 2026-12-28 from worldbuilder `03d081c2`. Changed: one sentence in the topology (no coordinates), `canon.json` and `search-index.json`. `check:data` passes.

## Verification (this session)
- `npm test` → 956 passed
- `npm run build` → success
- `npm run check:size` → within budget
- `node scripts/sync-world-data.mjs --check` → all up to date

## Open loops
- ROADMAP.md still lists Tier 2 (2b player-view rigor; 2a fog of war and 2c multi-party shipped), Tier 3 architectural debt, Tier 4 polish — none are blockers.
- No active claims.

## 2026-09-30 worklist item 18 (next roadmap tier)
- V3 (Tier-4 polish: a04fb28, 65db8df) and V4 (Passage variation + sand-wraith: e0df2fd) are already on master; `.orchestrate/BACKLOG.md` still lists them OPEN (stale).
- Tier 2a fog of war shipped (3746c7f, e34e855) and Tier 2c multi-party shipped.
- Remaining spec'd tier is 2b player-view rigor, partly built (shareMode gates, `playerSafe` log). Gaps and four open decisions are in `ai/PLAYER-VIEW-SPEC.md`; awaiting Perry's approval, nothing built.
- Checkout `fix/overlay-fractional-zoom-quantization` is LIVE: open PR #53, 1 commit ahead / 2 behind master, not merged.
- 2026-10-28: PR #53 is CLOSED unmerged (gh pr view 53); the overlay misalignment fix landed instead as 3d56053 (#57). The branch is left as it is.

## 2026-09-30 player-view built (branch feat/player-view-rigor)
- D1-D4 approved as proposed. InfoPanel `shareMode` hides strategic_value / bottleneck / consequence_if_closed and the AI Lore panel (it re-read those fields); MapViewer route tooltips drop bottleneck/consequence in share mode. D3 was already satisfied (Compare toggle is hidden in share mode and compareMode is not URL-driven).
- Perry decided 2026-09-30: Adventure Hooks and GM Notes are also hidden in share mode (built). REVERSED 2026-10-01 (Perry, D5): bottleneck and consequence-if-closed text is now hidden from players everywhere, via `playerSafeRoute` (journey-graph.ts): the planner holds the stripped route in share mode (Route tab, Days tab, JSON copy, saved journeys), and every playerSafe export (Player MD, share-mode campaign log, saved-journey list) strips it too. The earlier partial hide left the same strings visible in the Route tab and handout. D1-D4 confirmed by Perry the same day.

## 2026-10-26 worklist item 16 (IDEAS note)
- ai/IDEAS.md now records that the Passage onboarding branch was merged to master as ed71396 (2026-06-24); the old "NOT merged" heading is kept as history. No code changed.

## 2026-10-27 worldbuilder sync 2853c0c + generator fixes (branch chore/sync-worldbuilder-2026-10-27)
- Synced 6 stale files (topology, MAP-PROMPT, canon, search-index, encounters, travel-graph). New in topology: `western_route` (ADR-0045, sixth canonical route, off-map terminus Vaucresne).
- `pipeline.py validate` had been failing on master since the 09-29 sync: ADR-0047 D2 moved `copper_for_steel_road` to `treaty_flows`. Validator now expects it there and requires `western_route`. Validate is not in CI, which is why it went unnoticed.
- Exporter: `TopologyData.get_route` falls back to `treaty_flows` and the export loop includes them, so Copper-for-Steel keeps its lore. Regenerated GeoJSON: properties-only refresh (4 civs, 2 chokepoints, Basin, Copper consequence text), zero geometry change.
- `western_route` is NOT drawn: no manifest path, and an off-map route's entry point/styling is Perry's call (IDEAS).
- UPDATE same day (Perry: "add all that as you see fit"): drawn. Manifest path enters off the west edge, Halanimoa placed on Oravan's western shore (canon fixes order, not coords), Halkar Straits, NE across the Basin to Tavakh-Qarat. Style `#5a6e9a`, dash `10,3,2,3`. DISPLAY-ONLY: `journey-graph.ts` skips trade routes carrying `off_map_terminus` (exporter now emits it) in both port-snap and edge building, so journeys and sim baselines are unchanged; test locks it. Making it routable needs authored sea-lane durations (ADR-0018) first.
- CI CORRECTION: `.github/workflows/ci.yml` was deleted 2026-06-29 (`a072da8`, Actions drain); only `deploy.yml` (build only) remains. The "CI runs check:size / e2e" lines above are stale. New local gate: `npm run check:data` (sync --check + topology validate, prefers generator/.venv).
- Verified: validate OK, persistence round-trip OK, tsc clean, 1151 unit, build, size (34 KiB headroom), e2e 20/20, sync --check 8/9 (calendar optional).

## 2026-10-28 worklist item 4 (test count)
- `web/src/utils/journey-supply.test.ts` now has 40 tests, all green (vitest, 2026-10-28); line 12's "36" is the count when that section was written.

## 2026-11-03 worklist item 1 (ROADMAP 2a marked)
- ROADMAP.md "### 2a. Fog of war / explored hexes" now reads "— ✅ SHIPPED 2026-05-22" (shipped in 3746c7f and e34e855). This resolves the 09-30 note that the heading lacked a shipped marker.
- `.orchestrate/BACKLOG.md` already marks V3 and V4 DONE (a04fb28, 65db8df, e0df2fd), so the 09-30 "still lists them OPEN" note is resolved too. No code changed.


## Map hardening (2026-11-10)
- Plan: `research/map-hardening/PLAN.md` (decisions D1-D7, phases, lanes). Evidence: `GEOGRAPHY-AUDIT-2026-11-10.md`.
- Perry ruled to converge cartography onto the canonical spine/schematic layout (supersedes 2026-09-29).
- **Next: Phase 1** (manifest re-derived from worldbuilder positions.yaml, saved-data inventory, 4 km/unit scale, sim before/after gate). Land or rebase `fix/overlay-fractional-zoom-quantization`, `feat/player-view-rigor`, `feat/draggable-planner` first.

## 2026-11-11 map hardening Phase 1 started (branch feat/map-phase1-converge)
- Branch coordination resolved, no rebase needed: `feat/player-view-rigor` landed as #55; `fix/overlay-fractional-zoom-quantization` landed as 3d56053 (#57). `feat/draggable-planner` (0ea4dfa) is unmerged but UI-only, so it does not block Phase 1.
- Worldbuilder #396 (303d96f) adds `authored_places` to positions.yaml: 20 off-schematic places plus 2 undrawn routes, 7 marked `review: true` for Perry.
- Perry decided Q3 (saved data): re-anchor linked pins, reset fog, version links and campaign files (v2), recompute saved journeys.
- Baseline sim at bb76d8b: `traces/pre-phase1/summary.csv`. Full 30-pair matrix, 4320 runs, deterministic (two byte-identical runs). Command: `npm --prefix web run sim:batch` from Git Bash.
- Spec `research/map-hardening/PHASE1-SPEC.md`, reviewed by Sol (7 findings folded in: graph contract for multi-part routes, legend `<line>` exclusion, recoverable migration, sim controls). P1a goes to Kimi via /orchestrate, then P1b.

## 2026-11-12 map hardening Phase 2 Q5: the five unplaced features placed (PR #62)
- Worldbuilder #413 (0b35f36) adds Ngon-Tso, Lha-Drak, Xal-Tzintla, the great white sabkha and the central erg to `authored_places`; Perry approved all five 2026-11-12. This branch syncs it, wires the five into `derive-manifest.mjs` as landmarks (a `name:` override keeps the hyphenated canon spelling), regenerates the manifest and the GeoJSON (+5 features, no other churn), and moves the five from `unplaced` into contract `points:`, keeping `kind`, `relation` and `extent_u` for Phase 3.
- Picture: `research/map-hardening/phase2-q5-placements.png`. All five sit inside their civ polygons; so do the sabkha (r 16 u) and erg (r 18 u) footprints.
- Not run: the full validator against the prototype bundle (it is not on disk; rebuild per `research/map-hardening/prototype/README.md`). All 44 contract points resolve through `resolve_point`; terrain pytest 71/71.
- Sync trap: `sync-world-data.mjs` copies only when the source mtime is newer, so a fresh worktree checkout skips a real change. `touch` the worldbuilder file first.

## 2026-11-12 map hardening Phase 3 spec frozen
- `research/map-hardening/PHASE3-SPEC.md`: terrain synthesis, 13 stages, each with a gate that runs the validator's own code. Written by Fable, reviewed by Sol (Codex, pmartin1913) in three rounds; all findings folded in.
- Next: milestone M1 (protection sets, land mask, build runner; Gate S2), via `/orchestrate`. Then M2 (hydro skeleton and floodplain on a flat upland), which is the first machine check of the routing design.
- Session readings Perry may move are listed in the spec's section 13. None blocks the build.

## 2026-11-12 map hardening Phase 3 M1 built (branch feat/map-phase3-m1)
- `generator/terrain/`: `protect.py` (S1), `mask.py` (S2), `noise.py`, `params.py`, `build.py`; `data/terrain-params.yaml`. Kimi wrote the modules, Sol reviewed the diff (five findings, all fixed), Claude wrote the tests.
- Gates S1, S2a and S2 pass at 2 and 4 px/unit for seeds 1 and 2. On the flat bundle the validator fails only the two shoals, which need relief (M4). Same seed gives the same mask hash. 96 terrain tests pass.
- Run: `python -m generator.terrain.build <outdir> --ppu 4` (about 2 minutes), then `python -m generator.terrain.validate <outdir> --checks C1,C3,C8`.
- Next: M2 (hydro skeleton and floodplain surface on a flat upland; Gate S5). It is the first machine check of the spec's routing design.

## 2026-11-13 map hardening Phase 3 M3 built (branch feat/map-phase3-m3, not merged)

- S3 (provinces.py): province weights from warped signed distances, designed profiles, scarps on the hard lines, relief noise, caps and floors, anchor stamps, the Apu-Yana cone and the sink floors.
- S6 (climate.py): moisture streams, erodibility from rain and rock, Gate S6. S7 (lem.py): priority flood and implicit stream-power incision with the validator's lowest-neighbour receivers; the lock, rim, sinks and cone held.
- hydro.py: bowls are cut into the upland, the cone leaves the lock, trough lowland stays off the shore rim and away from the neck. Gates S3, S5, S6 and S7 pass at 2 and 4 px/unit (seed 1) and 2 px/unit (seed 2). Spec amendments in PHASE3-SPEC section 14.
- M3 built on branch feat/map-phase3-m3 (19dd6cb), not merged; gates S3/S5/S6/S7 per the commit body; next is its PR, then M4.

## 2026-11-12 map hardening Phase 3 M2 built (branch feat/map-phase3-m2)
- `generator/terrain/hydro.py`: S4 (the river skeleton: canon chains, the merge rule, one trunk down distributary 3, long profiles, catchment bowls behind the two wall entries) and S5 (the lock set and a floodplain surface with no pits), with Gates S4 and S5. The upland is one flat height until M3.
- **Gate S5 passes** at 2 and 4 px/unit, seeds 1 and 2, judged by the validator's own flood and routing: all five rivers trace along their chains to the Basin with zero fill, no core cell drains to the ocean, 100% reach the Basin at Ki-Mbuhari, 97.3% pass the neck (limit 95%). C5b still fails, as planned: the channel beds are M4. Two builds give the same hash. 124 terrain tests pass.
- Fable built it. Sol (Codex, pmartin1913) reviewed the diff twice by reading it (its host had no Python): no high finding; two medium findings on the gates, both fixed; nothing new on the second pass.
- Eight amendments to the frozen spec are written into `PHASE3-SPEC.md` section 14. The main one: the eastern rivers join the Qollari rivers at the confluence just north of the neck, not back at the neck cell.
- M1 fix: mouth reservations are now clipped to the Basin polygon, as the spec table says.
- Run: `python -m generator.terrain.build <outdir> --ppu 4` (10 minutes measured with three builds running at once; not timed alone), then `python -m generator.terrain.validate <outdir>/coarse --checks C4,C5`.
- Watch: each validator gate costs about 2 minutes (a pure-Python flood). Four more gates are coming, against a 15-minute build budget. The fix is a faster flood inside `validate.py`, which is a frozen file, so it needs a decision before M4.
- Next: M3 (S3 provinces, S6 rain, S7 coarse erosion; Gate S7). `build_hydro` takes the macro field as an argument, so M3 replaces one line in `build.py`. The bowl's notch profile is a straight line today and will need shaping against the real scarp.

## 2026-11-12 distributaries 4 and 5 drawn through to the Basin (branch fix/distributaries-reach-basin)
- The schematic ended the fourth and fifth Ndjadi channels on land, 5 km and 18 km short of the Basin shore, so the contract's mouth test (C5b) could never pass for them. Perry chose to draw both through to the shore.
- Worldbuilder #427 changes the two curves in `geography/veydria-schematic.svg`. This branch syncs that one file, re-derives the manifest (only those two paths change) and the GeoJSON, and rebuilds the terrain: Gate S5 still passes.
- The schematic here was copied by hand from the worldbuilder branch, because `sync-world-data.mjs` would also have pulled unrelated newer files.

## 2026-11-30 worklist item 9 (Tier 4 ROADMAP bullets marked)
- ROADMAP.md marks three Tier 4 bullets DONE: "Markdown export trims default party fields" and "Comparison cards don't show party in tooltip" (a04fb28), and "Time-of-day filter integration with encounters" (65db8df, a04fb28). Checked by reading the commits: campaign-log.ts uses describeParty/isDefaultParty, JourneyPlanner.tsx tooltip uses describeParty, encounter-roller.ts sets timeOfDay. Exhaustion bullet (Tier 4) left open: Perry's flavor call. ROADMAP "### 3d. Bundle size" item 2 (encounter code-split) still open and not marked.

## 2026-11-30 worklist item 10 (code-split encounters/calendar): already done, no code change
- Before build (master 82dd772): app chunk 168.82 KiB gzip (check:size, 31.18 KiB headroom); Vite reports index 172.70 kB gzip.
- Encounter tables are not in `generated/`; they are `public/encounters.json`, fetched at runtime by `external-encounters.ts`. `generated/calendar-events` is only reached via calendar.ts <- journey-days/JourneyPlanner (lazy); the string `oravan-nw-monsoon` appears only in `journey-days-*.js`, not `index-*.js`.
- Nothing to move, so after == before. ROADMAP 3d item 2 annotated. A dynamic import behind the encounters tab would save nothing and would change calendar from sync to async for no gain.

## 2026-12-06 wl9: PR #67 status check
- Status comment left on PR #67 (https://github.com/pmartin1915/veydria-cartography/pull/67#issuecomment-7458726846): behind master 9, merges clean, terrain pytest 154 passed, web 1258 passed, check:data fails on stale coordinate-manifest (also on master). Merge/rebase is Perry's call.

## 2026-12-07 lane lift-cartography (calibre lift)
- Stranded branches, decided by content vs origin/master: `feat/map-phase3-m1`, `-m2`, `docs/map-phase3-spec`, `fix/distributaries-reach-basin`, `feat/map-phase2-constraints`, `docs/phase2-decisions` are all superseded by squash merges #60, #61, #63, #64, #65, #66 (every file they touch is identical to master or was later changed on master). Dead, Perry may delete. `feat/map-phase3-m3` was the only unmerged work: cherry-picked here as its own commit (clean, no conflicts). Not deleted by this lane.
- Phase 3 M1-M3 now on this branch. Pytest `generator/` 154 passed (12m43s, so opt-in); vitest 72 files / 1258 passed; e2e 20/20 in ~1 min; `check:size` ok (31 KiB headroom). **M4 is next** (not started).
- Root test entry: `npm test` from the repo root (web unit suite). `npm run test:py` adds pytest (needs `generator/.venv` from `generator/requirements.txt`; slow), `npm run test:e2e` runs unit + the Playwright smokes. A failing assertion makes it exit 1 (verified with a throwaway test).
- CI: **staged, not live.** The machine's GitHub token has no `workflow` scope, so the workflow is `docs/ci/ci.yml` (unit + build + check:size, plus e2e, tests only). To activate: `git mv docs/ci/ci.yml .github/workflows/ci.yml` with a workflow-scope token. `deploy.yml` untouched.

### How Claude exercises this end to end
- Unit: `npm test` (root) or `cd web && npm test`. Size: `cd web && npm run build && npm run check:size`. Terrain: `npm run test:py`.
- UI harness = the Playwright smokes: `cd web && npx playwright install chromium && npm run test:e2e` (20 tests, headless, ~1 min). Flake check: `npm run test:e2e:flake` (each test x3).

## Waiting on Perry
1. **Say go on merging PR #68** (Perry: "Hold it until I'm home", 2026-12-07). A merge to master runs `deploy.yml` and republishes the public map site; expected unchanged, since the PR changes the terrain generator and `data/terrain-params.yaml`, not the web app. The staged CI covers the web unit suite and Playwright smokes but NOT the 154 Python generator tests for M3, which ran once locally and passed (12m43s).
2. **Add the `workflow` scope to the GitHub login** when at a browser: `gh auth refresh -h github.com -s workflow`. Then `docs/ci/ci.yml` can move to `.github/workflows/ci.yml`; check the `actions/upload-artifact@v7` tag exists at that point. **Perry, sweep 2026-12-29-a: yes, next time at a browser: he runs the command, then Claude moves `docs/ci/ci.yml` into `.github/workflows`.**

## Moved off Waiting on Perry (sweep 2026-12-29-a)

- **Six dead branches, delete or keep (Perry's call):** `feat/map-phase3-m1`, `feat/map-phase3-m2`, `docs/map-phase3-spec`, `feat/map-phase2-constraints`, `fix/distributaries-reach-basin`, `docs/phase2-decisions` (plus `feat/map-phase3-m3` once #68 merges). **Decided (Perry, sweep 2026-12-29-a): keep the old map branches.**
