# The port source ports in AHMAD

The port source is a GPL-3.0-or-later fork of AHMAD. Its source is kept read-only in
`reference/port-source/` (see `reference/README.md`): it is never built or run. This page
lists the parts that have landed in AHMAD. Every AHMAD switch here is off by
default unless the table says otherwise. ROADMAP task S3 keeps this page current.
`AHMAD_PORT_PROFILE=1` turns on, in one go, the ones that match the port source's defaults:
[port-profile.md](port-profile.md).

In the table, "port source" paths are under `reference/port-source/`, and "AHMAD file(s)" paths are
AHMAD's own. "Rebar" is what the ROADMAP's **Frozen** section says staff's `rebar` branch does
with the port. The branch is not public, so where the ROADMAP says nothing, the cell says so.

| Switch | What it does (one line) | port source | AHMAD file(s) | Default / values | Known problems | Rebar |
|---|---|---|---|---|---|---|
| `AHMAD_HEAP_FEED` | A submission's long send runs go into the card's copies on a copy queue of their own, not as copies on the drawing queue. | `crates/*-gpu/src/heapfeed.rs`, with `Host::copy_send` and `Host::behind_copies` in `crates/*-gpu/src/host.rs`. Always on in the port source (no switch found). | `crates/ahmad-gpu/src/host/heapfeed.rs`, `host.rs`, `host/send.rs` | Off. `1` turns it on (`heapfeed.rs:38`). | None recorded. Only the transport is ported (note 1). | Removed: rebar deletes `host/heapfeed.rs` and adds `heap_announce.rs` (`AHMAD_HEAP_ANNOUNCE`) (A1). |
| `AHMAD_TEXHEAP` | Host textures that would each be a committed resource are placed in 64 MiB heaps of D3D12 Memory Allocator. | `crates/*-gpu/src/texheap.rs`, `crates/*-gpu/d3d12ma/shim.cpp`. Always on in the port source (no switch found). | `crates/ahmad-gpu/src/texheap.rs`, `crates/ahmad-gpu/d3d12ma/`, `build.rs`, `resource.rs` | Off. Any value but `0` turns it on (`texheap.rs:57`, `switch.rs:14`). | None recorded. | Removed: rebar deletes `texheap.rs` and `d3d12ma/`, and brings `poolheap.rs` and `rebar_pool.rs` (A8). |
| `AHMAD_ALIAS_ON_CARD` | Views mapped inside the title's alias pool are left uncommitted; a page that is touched is committed by a fault handler. | `crates/*-gpu/src/regions.rs` and `crates/*-hle/src/modules/xmem.rs` (the alias pool). Always on in the port source (no switch found). | `crates/ahmad-gpu/src/alias_pool.rs`, `watch.rs`, `crates/ahmad-hle/src/modules/xmem.rs` | Off. `1` turns it on (`alias_pool.rs:51`). | None recorded. | Removed: rebar deletes `alias_pool.rs` and turns on `AHMAD_POOL_OWNED` (A10). |
| `AHMAD_TEX_DISCARD` | Title pages that hold only a final streamed texture's file bytes are given back to Windows, and made again from the same DirectStorage requests before any read. | `crates/*-gpu/src/streamed.rs` (`give_up`). Always on in the port source (no switch found). | `crates/ahmad-gpu/src/texdiscard.rs`, `texture.rs`, `crates/ahmad-hle/src/modules/xmem/texgive.rs`, `modules/dstorage.rs` | Off. `1` turns it on (`texdiscard.rs:48`). | Cases not covered, listed in `texdiscard.rs:34-39` (note 2). | Removed: rebar deletes `texdiscard.rs` (A12). |
| `AHMAD_PORTED_CARD_ONLY_MIPS` | Streamed textures live on the card only: their title pages are given up as soon as the first upload is submitted (no 128-frame / 3 s wait), and the host copy of a released texture is kept on the card, named by the DirectStorage requests that wrote it, so the same levels loaded again are filled by a card copy with no staging, detiling or upload. Turns on `AHMAD_TEX_DISCARD`. | `crates/*-gpu/src/mips.rs` (module comment "Kept textures", "The limit"; `Store`, `kept_limit`, lines 1573-1790), `crates/*-gpu/src/streamed.rs` (`placed`, `give_up`, lines 110-180). Always on in the port source (handles). | `crates/ahmad-gpu/src/ported_mips.rs`, `texture.rs` (`from_kept`, `give_up_after_frames`), `resource.rs` (`Resource::drop`), `texdiscard.rs` (`kept_now`), `crates/ahmad-hle/src/modules/xmem/texgive.rs` (`content_name`), `modules/dstorage.rs` (`Replay::identity`) | Off. `1` turns it on. | Handles not ported (no texture events): a level added in place makes the given-up pages again from the files (counted as `reuploads` in the "card-only mips" line). | Not stated (rebar not public). |
| `AHMAD_PORTED_KEPT_MIPS_MB` | The ceiling of the kept side of `AHMAD_PORTED_CARD_ONLY_MIPS`, in MB; least recently kept dropped first. Also dropped while the card is past its target less the reserve. | `crates/*-gpu/src/mips.rs` (`kept_limit`, `kept_cap`, `parse_kept_cap`, lines 1741-1760). Optional in the port source. | `crates/ahmad-gpu/src/ported_mips.rs` | Unset: the card's target / 24, clamped to 128-512 MB (as the port source). `0`: nothing kept. | None recorded. | Not stated (rebar not public). |
| `AHMAD_WC_ON_DEMAND` | The title's write-combined heap is only reserved; pages are committed as its allocator hands them out and given back when freed. | `crates/*-gpu/src/wcdemand.rs`, hooks in `apps/*/src/hooks.rs`. Always on in the port source (no switch found). | `crates/ahmad-hle/src/wcdemand.rs`, `modules/xmem.rs`, `apps/ahmad/src/run.rs` | Off. `1` turns it on (`wcdemand.rs:63`). | None recorded. Known build only: otherwise the heap is committed whole (`run.rs:972`). | Removed: rebar deletes `crates/ahmad-hle/src/wcdemand.rs` (A12). |
| `AHMAD_DSTORAGE_CACHE` | Decoded BCPack results are kept on disk (`cache\dstorage`) across runs; the same request again is a read and a copy. | `crates/*-hle/src/modules/dstorage/store.rs`. Always on in the port source (`apps/*/src/run.rs:38`). | `crates/ahmad-hle/src/modules/dstorage/store.rs`, `modules/dstorage.rs`, `apps/ahmad/src/run.rs` | Off. `1` turns it on (`store.rs:46`). `AHMAD_DSTORAGE_CACHE_GB` caps it (32 GB); `AHMAD_DSTORAGE_CACHE_CHECK=1` decodes each hit again to compare. | None recorded. | Removed: rebar deletes `dstorage/store.rs` (A12). |
| `AHMAD_TABLEFILL` | The title's two descriptor table fills are hooked, so a draw skips table entries already known to be up to date as a group. | `crates/*-gpu/src/tablefill.rs` (the transient half), `apps/*/src/hooks.rs` (`descriptor_tables`). Always on in the port source (`apps/*/src/run.rs:220`). | `crates/ahmad-gpu/src/tablefill.rs`, `crates/ahmad-hle/src/tablefill.rs`, `draw.rs`, `list/thin.rs`, `apps/ahmad/src/run.rs` | Off. `1` turns it on (`ahmad-gpu` `tablefill.rs:39`). Needs `AHMAD_TABLE_SAME` on (note 3). | None recorded. Marked experimental (`run.rs:1033`); known build only (`run.rs:1041`). | Removed: rebar deletes `tablefill.rs` (D6b; note 3). |
| `AHMAD_INDIRECT_DIRECT` | Indirect draws and dispatches read the title's record directly, with no clamp pass, except a listed set of programs. | `crates/*-gpu/src/indirect.rs` (`bounded`, `OVER`). The port source's default (no switch found). | `crates/ahmad-gpu/src/indirect/direct.rs`, `draw.rs` | Off. `1`, `2` or `3` (`direct.rs:61-67`, note 4). | Nothing bounds a direct record: one its writer did not fill can run until the display driver is reset (`direct.rs:35-39`). | Removed: rebar deletes `indirect/direct.rs` (D6b). |
| `AHMAD_SHARED_ALLOCATORS` | The host lists a thread records in one frame share command allocators; landed lists are reset on a thread of their own. | `crates/*-gpu/src/allocators.rs`. Always on in the port source (no switch found). | `crates/ahmad-gpu/src/allocators.rs`, `host.rs`, `list.rs` | Off. `1` turns it on (`allocators.rs:43`). | None recorded. | Removed: rebar deletes `allocators.rs` (D6b). |
| `AHMAD_LIST_REUSE` | A host list's tables keep up to 256 KiB of room each over a reset. | `crates/*-gpu/src/host.rs` (`Reuse`, `KEEP_BYTES`, lines 3550-3563). Always on in the port source (note 5). | `crates/ahmad-gpu/src/host.rs` (`list_reuse`, lines 5934-5956) | Off. `1` turns it on (`host.rs:5941`). | None recorded. Not measured yet: task D6a. | Not stated (rebar not public). D6a, not frozen, measures it and turns it on or removes it. |
| `AHMAD_RECORD_THREADS` | The title records its render phases on 6 to 8 threads instead of its own 5. | `apps/*/src/subrender.rs`. On in the port source: 8 threads unless `*_SUBRENDER_WORKERS` says otherwise (`subrender.rs:622-627`). | `apps/ahmad/src/subrender.rs`, `crates/ahmad-game/src/subrender.rs`, `crates/ahmad-loader/src/subthreads/mod.rs`, `apps/ahmad/src/run.rs` | Off (unset, empty or `5`). `6`, `7` or `8` (`subrender.rs:635-647`). | None recorded. With it on, the title's async compute is turned off (`subrender.rs:41-44`); known build only (`subrender.rs:658-660`). | Replaced: rebar brings `AHMAD_RECORDING_THREADS` (the port source's subrender) (D6c). |
| `AHMAD_COMPUTE_QUEUE` | Plain submissions of the title's compute queues run on a second direct queue, beside the first queue's earlier work. | `crates/*-gpu/src/queues.rs`. On in the port source: two host queues unless `*_ONE_QUEUE=1` (`queues.rs:87-102`). | `crates/ahmad-gpu/src/host/compute_queue.rs`, `host.rs` | Off. `1` turns it on (`compute_queue.rs:68`). | None recorded. A cut-down port (note 6). | Removed: rebar deletes `host/compute_queue.rs` (D6b). |
| `AHMAD_STREAM_BUDGET_MB` | The title's stream pool and its category budgets are lowered to the given size at the pager's start. | `--stream-budget` and the menu's stream budget (`crates/*-hle/src/settings/extra.rs:71-76`), passed to `crates/*-gpu/src/pager.rs` (`install`, line 162). Off in the port source unless chosen. | `crates/ahmad-hle/src/pager.rs` (lines 920-990), `apps/ahmad/src/run.rs` | Off (unset or `0`). A size in MB; only lowers (`pager.rs:940`). | Not applied when `AHMAD_STREAM_ARENA=1` (`run.rs:900`); known build only (`run.rs:902`). | Removed with the file: rebar deletes `crates/ahmad-hle/src/pager.rs` and brings `crates/ahmad-gpu/src/pager.rs` and `apps/ahmad/src/stream_pager.rs` (A9). |
| `AHMAD_STREAM_ARENA` | The title's streaming pager is replaced by an arena of ours, committed as it is handed out, in place of its physical pool. | `crates/*-gpu/src/pager.rs`, `apps/*/src/hooks.rs` (`stream_pager`). Always on in the port source (`apps/*/src/run.rs:213`), always with its mip streaming replacements (`apps/*/src/mips.rs` `install`, `run.rs:227`). | `crates/ahmad-hle/src/pager.rs`, `apps/ahmad/src/run.rs`, `apps/ahmad/src/mips.rs`, `crates/ahmad-gpu/src/mips.rs`, `crates/ahmad-gpu/src/texevents.rs` | Off. `1` places the arena together with the mip streaming replacements (`mips::install` right after the pager), or neither if the replacements do not match the build. | Not measured in game yet (note 8). | Removed with the file, as `AHMAD_STREAM_BUDGET_MB` (A9). |
| `AHMAD_PORTED_WINDOW_IDLE_MS` | Idle windows of title memory (no list, no slot, 4 frames) are let go after the port source's times instead of AHMAD's five minutes with 12 GiB free. | `crates/*-gpu/src/shadow.rs:1594-1640` (`let_go_idle`), `crates/*-gpu/src/host.rs:702-720` (`ram_idle_ms`). Always on in the port source. | `crates/ahmad-gpu/src/host.rs` (`ported_window_idle_ms`, `ported_idle_for`), `crates/ahmad-gpu/src/shadow.rs` (`let_go_idle`, `ported_line`) | Off (unset or `0`). The port source's value: `10000` (ms); 5,000 under 4 GiB free RAM, 2,000 under 2 GiB, 2,000 for a window on the card while the card is at its target. | Not measured yet. A window let go is copied again at its next read. | Not stated (rebar not public). |
| `AHMAD_PORTED_RAM_FLOOR_MB` | No new card copy (a second side) of a title buffer or window is made while the PC has less free physical RAM than this; the copy stays one buffer in the PC's memory. | `crates/*-gpu/src/shadow.rs:289-316` (`card_for`), `crates/*-gpu/src/host.rs:722-750` (`host_ram_ok`, its `*_HOST_RAM_FLOOR_MB`, default 768). Always on in the port source. | `crates/ahmad-gpu/src/host.rs` (`ported_ram_floor_refuses`), `crates/ahmad-gpu/src/shadow.rs` (`card_for`, `window_card_for`) | Off (unset or `0`). The port source's value: `768` (MiB). | Not measured yet. The port source gates title buffers' copies only; AHMAD also gates windows' card sides. | Not stated (rebar not public). |
| `AHMAD_PIPELINE_RELEASE` | A graphics pipeline made ahead that no draw has asked for is let go once made; a draw that needs it later loads it from the pipeline library. | `crates/*-gpu/src/pipeline/make.rs` (`Pending::make`, lines 174-190). Always on in the port source (no switch found). | `crates/ahmad-gpu/src/pipeline/make.rs` (lines 493-511) | **On.** `0` turns it off (`make.rs:509-510`). | The doc comment still ends "Off by default until measured" (`make.rs:503`); the code is on (note 7). | Not stated (rebar not public). |
| `AHMAD_RELEASE_HELD` | A submission or queue wait can leave held work to the thread already releasing it. | `crates/*-gpu/src/queue.rs` and `perf_flags.rs` (`*_OPT_RELEASE_HELD`, on by default in the port source). | `crates/ahmad-gpu/src/queue.rs` | Off. `1` enables the try-lock path. | The queue's `behind` line handles its own work. Fences, presents and forced passes still wait (note 9). | Not stated. D2b covers a possible default change. |
| `AHMAD_SHADER_REPLACE` | Loads replacement DXIL by program hash and stage while keeping the translated shader's binding interface. | `crates/*-gpu/src/shader_replace.rs`. The port source can find a default replacement folder. | `crates/ahmad-gpu/src/pipeline/replace.rs`, `pipeline.rs` | Off when unset, empty, `0`, `off` or `none`. A folder path enables it. | `.views` and `.interface` companions are read; a program whose companion is invalid or that binds more than they declare uses the original translation when available (note 10). | Not stated. |
| `AHMAD_KEYBOARD_DRIVING` | In the driver's seat, the native mouse path adds a configurable handbrake key and maps Shift and Ctrl to lean. | `crates/*-hle/src/vehicle.rs` and `modules/gameinput/mouse.rs` (`*_KEYBOARD_DRIVING=1`, opt-in). | `crates/ahmad-hle/src/modules/mnk.rs`, `modules/mnk/vehicle.rs`, `modules/gameinput.rs` | Off. `1` enables the driver bindings. `DriverHandbrake` in `bindings.ini` defaults to Space. | The port is scoped to the native mouse path and the driver seat. | Not stated. |

## Replacement shaders made at run time (`AHMAD_PORTED_SHADERS`)

The port source replaces a number of the title's programs with hand-written shaders. AHMAD
ships none of them and no title code: with `AHMAD_PORTED_SHADERS=1` the translator makes the
same change at run time, from the title's own program, for the programs the port source
replaces (named by hash only). A program whose rule does not hold, or whose form does not
translate, is translated as before, with the reason in the log. Off by default (unset or any
value but `1`); the shader cache keys on it (`SWITCHES` in `crates/ahmad-shader/src/lib.rs`).

| Programs | What changes | AHMAD file |
|---|---|---|
| Ray-tracing compute programs (64) | Each walk of the console's ray-tracing structure becomes a host DXR 1.1 ray query, as `AHMAD_HW_RT=1` does for every program; not with `AHMAD_HW_RT=1` or `AHMAD_BVH_BUILDER=1`, or on a host without inline ray queries. Log tag `PORTED-RT`. | `crates/ahmad-shader/src/emit/ported_rt.rs`, `crates/ahmad-gpu/src/rt.rs`, `hwrt.rs`, `draw.rs` |
| Water and volumetric compute programs (8) | The console wave kept whole (folded form), and the console's own loop exits in place of the 4,096-round guard. Log tag `PORTED-WATER`. | `crates/ahmad-shader/src/emit/ported_water.rs` |
| Projected-decal and tile programs | The by-hash forms without `AHMAD_PORTED_BY_HASH`, quad-gradient sampling in the two resolves, batched LDS clears. | `crates/ahmad-shader/src/emit/ported_misc.rs` |
| Light atlas, two tile filters, binning pass, final pass | The console wave's values for every lane, and a loop limit of their own. Log tag `PORTED-MISC2`. | `crates/ahmad-shader/src/emit/ported_misc2.rs` |

Tests that need captured console programs read them from `AHMAD_PORTED_CAPTURE` or
`AHMAD_PORTED_RT_SHADERS` and are skipped without them. `ported_match_tests.rs` (ignored by
default, `PORTED_MATCH_*` variables) compares the translation with a locally compiled
replacement on the host GPU; neither the programs nor the replacements are in the repository.

## Notes

1. **Heap feed.** The port source feeds the title's whole graphics heap to one buffer on the card, from
   hooks that say which ranges the title wrote. AHMAD's port takes only the transport: the
   ranges are AHMAD's own dirty ranges, and the copy queue first waits for the drawing queue
   ([heapfeed.rs:5-27](../crates/ahmad-gpu/src/host/heapfeed.rs#L5)). It takes precedence over
   `AHMAD_UPLOAD_QUEUE` when both are on (commit faa631a0b).
2. **Texture discard, not covered** ([texdiscard.rs:34-39](../crates/ahmad-gpu/src/texdiscard.rs#L34)):
   pages the title's own code reads after the texture is placed; a given-up page the title
   writes with its CPU while a texture over it is alive (the restore would put the file's
   bytes back over it); a given-up page mapped at a new title address later; and Wine, whose
   shared mappings keep their pages. The switch is read at `texdiscard.rs:48`, and the feature
   also needs the runtime's half (`texdiscard.rs:59-61`).
3. **Table fills.** The skip uses `AHMAD_TABLE_SAME`'s cache
   ([tablefill.rs:21-22](../crates/ahmad-gpu/src/tablefill.rs#L21)); play mode turns
   `AHMAD_TABLE_SAME` on ([play.rs:225](../apps/ahmad/src/play.rs#L225)). Only the transient
   tables are ported; the persistent tables go the old way. ROADMAP row D6b names
   `tablefill.rs` without saying whether that is `crates/ahmad-gpu/src/tablefill.rs`,
   `crates/ahmad-hle/src/tablefill.rs`, or both.
4. **Indirect modes** ([direct.rs:24-34](../crates/ahmad-gpu/src/indirect/direct.rs#L24)):
   `1` as the port source, no wait of ours; `2` as 1, plus the clamp's wait before each direct execution
   when something was written since the last full wait; `3` as 1, but mesh dispatches stay
   clamped. Any other value is off. Dispatches of the programs that can pass 65,535 groups in
   x, and records or counts that are not 4-byte aligned, stay clamped in every mode.
5. **List reuse in the port source.** The port source's `Reuse` (keep a table's room up to `KEEP_BYTES` over a reset)
   has no switch. The port source's `*_OPT_LIST_REUSE` (`crates/*-gpu/src/perf_flags.rs:36-39`, on
   unless `0`) is a different thing: the command list reset and recycle path
   (`crates/*-gpu/src/host.rs:10152`, `crates/*-gpu/src/list.rs:329`).
6. **Compute queue.** The port source runs the title's compute work on a host compute queue. AHMAD uses a
   second *direct* queue, and the first queue waits for each submission on it before it
   signals the one host fence, so only work sent *before* a compute submission can overlap it
   ([compute_queue.rs:1-22](../crates/ahmad-gpu/src/host/compute_queue.rs#L1)). Open pull
   request #530 (`AHMAD_ASYNC_QUEUE`) works on the same question.
7. **Pipeline release.** Turned on by default in commit d17debbc4. The comment records the
   owner's call of 2026-12-05 and an A/B with no RAM change (28.4 against 29.2 GB committed,
   [make.rs:493-495](../crates/ahmad-gpu/src/pipeline/make.rs#L493)). Compute pipelines are
   always kept.
8. **Stream arena.** With the arena placed, the title's own `xmem_pager_init` never runs, so the
   pool's page table it builds (its pointer at title+0x71bfb08) stays null, and the title's mip
   streaming reads pool pages through it (log ahmad-play-20261207-163805: read of 0x0 at
   title+0x523885b under the mip functions at title+0x43c4839). The port source never runs that
   code: its `apps/*/src/mips.rs` `install` replaces 15 functions and 8 view fills, and mip levels
   and loaded textures are held under handles of `crates/*-gpu/src/mips.rs`. AHMAD now compiles
   both (`apps/ahmad/src/mips.rs`, `crates/ahmad-gpu/src/mips.rs`) and the texture registry they
   need (`crates/ahmad-gpu/src/texevents.rs`, serving the handles only; AHMAD's own placed
   textures stay). `AHMAD_STREAM_ARENA=1` checks the replacements first and places the arena,
   then the replacements; `AHMAD_PORTED_HOOKS=1` installs them right after the port source's
   pager. The arena is reserved with the port source's XMem flags (0x21, `PAGE_READWRITE`).
   AHMAD's links for the handles: MIP view records and their host slots from the registry
   (`descriptor.rs` `write_mip_view`, `descriptor/host.rs` `mirror_mip`, `make_mip`), the
   handles' copies on a list of their own ahead of each submission (`host/mipsend.rs`), objects
   at loaded handles (`resource.rs` `at_handle`), storage reads into the handles' buffers
   (`dstorage.rs`), the loaded textures' pages given up at a place (`streamed.rs`). All of it is
   inert until the replacements are installed. Every 10 s the log says the arena's MB committed
   of reserved and the handles alive and their MB (`ahmad stream memory` thread).

9. **Held queue work.** AHMAD ports the try-lock and the unforced recheck in
   [`queue.rs`](../crates/ahmad-gpu/src/queue.rs#L372). The port source's switch also
   covers a bounded COM reaper. The try-lock in AHMAD applies to the path
   outside the `behind` line, which wakes its own queue worker.
10. **Replacement shader cache.** B1a keeps the original translation in the
   shader cache. Pipeline library names already hash the final code, which
   is why the ROADMAP marked B2 unnecessary. Binding companions (`.views`) and an
   interface for programs the translator refuses (`.interface`) are B1b
   ([#827](https://git.gtahub.st/TrustNo1/AHMAD/pulls/827)).

## F1 menu

[F6a (#723)](https://git.gtahub.st/TrustNo1/AHMAD/pulls/723) brings the
text-fit and value-list behaviour from the port source's menu rendering
(`crates/*-hle/src/settings/look.rs` under `reference/port-source/`).
AHMAD's [F1 menu](../crates/ahmad-gpu/src/host/menu.rs) shortens text that
doesn't fit and lists the possible values near the current setting.

## Where each port came from

The original set landed in the maintainer's ports of 2026-12-05. The later entries link their PRs.

| Switch | Commit |
|---|---|
| `AHMAD_HEAP_FEED` | faa631a0b |
| `AHMAD_TEXHEAP` | ea947e133 |
| `AHMAD_ALIAS_ON_CARD` | 290430956 |
| `AHMAD_TEX_DISCARD` | 2b239cc77, then f6d87e70a (the prelude upload path) |
| `AHMAD_WC_ON_DEMAND` | 247215f80 |
| `AHMAD_DSTORAGE_CACHE` | e93a8dbcc |
| `AHMAD_TABLEFILL` | 2f22e4111 |
| `AHMAD_INDIRECT_DIRECT` | b43f04d4b |
| `AHMAD_SHARED_ALLOCATORS`, `AHMAD_LIST_REUSE` | 9d7347c98 |
| `AHMAD_RECORD_THREADS` | 3fa26046a |
| `AHMAD_COMPUTE_QUEUE` | ace6ee425 |
| `AHMAD_STREAM_BUDGET_MB`, `AHMAD_STREAM_ARENA`, `AHMAD_PIPELINE_RELEASE` | d17debbc4 |
| `AHMAD_PORTED_WINDOW_IDLE_MS`, `AHMAD_PORTED_RAM_FLOOR_MB`; `AHMAD_STREAM_ARENA=1` refused | p-win branch, 2026-12-07 |
| `AHMAD_RELEASE_HELD` | [b8cb69d70 (#740)](https://git.gtahub.st/TrustNo1/AHMAD/pulls/740) |
| `AHMAD_SHADER_REPLACE` | [e76f1894d (#745)](https://git.gtahub.st/TrustNo1/AHMAD/pulls/745) |
| `AHMAD_KEYBOARD_DRIVING` | [6bed6e7f2 (#750)](https://git.gtahub.st/TrustNo1/AHMAD/pulls/750) |

The initial comparison used `git grep -n <switch>` and `git log -S<switch>` at
`33ff92cc4`, the matching files in `reference/port-source/` and the ROADMAP's Frozen section.
S3 checked the new entries against `main` at `8f2b058` and their merge PRs.
The notes describe behaviour documented in code, commits or review; none of these
switches was run for this page.
