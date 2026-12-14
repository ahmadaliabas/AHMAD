# Port profile (`AHMAD_PORT_PROFILE=1`)

A start with `AHMAD_PORT_PROFILE=1` runs AHMAD with the switches that make it do what the port
source (`reference/port-source/`, read-only) does by default on Windows. It is for comparing the
two. Off by default.

You can turn it on in three ways:

- add `AHMAD_PORT_PROFILE=1` to `ahmad-settings.txt`
- pass `--set AHMAD_PORT_PROFILE=1`
- set it in the environment (it is one of the kept variables)

The profile sits on top of play's built-in defaults. If you set a switch in the settings file or
with `--set`, your value stays. F1's ULTRA PERFORMANCE still applies on top of the profile. The
code is in `apps/ahmad/src/port_profile.rs` (`SWITCHES`), and `play::settings` applies it.
`ahmad shaders`, `warm` and `preload` apply it too, so the shader cache keys match.

**Caveats:**

- **First start:** the profile turns on 20 translator switches that are part of the shader cache
  key, so the first start with it translates every shader again.
- **Not measured:** nothing in this table has been run. The values come from reading both code
  bases at `port-base` (14d67b0a).
- **Launcher settings:** the port source's launcher scripts are not in `reference/`. Its own docs
  say they turn DualSense trigger forwarding on and set its folders. AHMAD's default already
  forwards DualSense effects, so that matches. Any other value its launchers set is not known here.

Machine assumed: Series X, Windows, NVIDIA RTX 5070 12 GB.

## Status key

| Status | Meaning |
|---|---|
| **matched** | AHMAD already does this without the profile. |
| **profile** | The value shown makes AHMAD match, and the profile sets it. |
| **conflict** | A AHMAD default does something else. The cell says which default and what the profile does about it. |
| **held** | Kept out of the profile for now: other work is on it and main decides. |
| **not ported** | AHMAD has no switch that does it. The cell names the gap. |
| **n/a** | A diagnostic, test-only, build-time or Wine-only switch, or one with no effect in AHMAD. |

## GPU_UPLOAD windows on a 12 GB card

The port source puts windows in card memory that the CPU maps, up to 4096 MB
(`crates/*-gpu/src/shadow.rs:342`, `WINDOW_MAPPED_MOST`). It has no card-size gate. A window is
made only while the card's use plus the window stays under 80 % of the budget
(`cardmem.rs:242-249`).

AHMAD's default is different (`crates/ahmad-gpu/src/shadow.rs`, `window_mapped_default`). On
a card under 14 GB, with a host that is not small, `AHMAD_WINDOWS_BAR_MB` is 0 by design:
render targets, the texture floor and card copies arrive after the windows and need the room.

**Can 4096 MB fit?** Yes, with a limit. A 12 GB card has a budget of about 11 GB. AHMAD's gate
(`window_mapped_fits_budget`) is the same 80 % line, or `room_line`, so a window that would pass
the line is not made, and the rest stay in the PC's memory. So 4096 MB is a cap that holds only
while the card has room; it is never reserved up front.

The difference from the port source is the drop of idle windows. The port source lets card
windows go within 2 s when the card's memory is tight. That drop is held out of this profile (see
"Held out"). Without it, windows made early stay in place, and what arrives later gets less room.

**Chosen:** `AHMAD_WINDOWS_BAR_MB=4096`, the port source's value. `--set AHMAD_WINDOWS_BAR_MB=0`
turns it off again.

## Table

Port-source paths are under `reference/port-source/`, with `*` for its crate prefix.

### Memory and card resources

| Port source default | Port source code | AHMAD switch | AHMAD default | Profile | Status |
|---|---|---|---|---|---|
| Windows in a GPU_UPLOAD heap, up to 4096 MB, 80 % gate | `crates/*-gpu/src/shadow.rs:342`, `cardmem.rs:242` | `AHMAD_WINDOWS_BAR_MB` | 0 on a 12 GB card | `4096` | conflict: by design AHMAD uses 0 under 14 GB; the profile sets 4096 (see above) |
| Alias (scene) pool patched to 0x8000 pages (2 GiB) | `apps/*/src/hooks.rs:327`, `run.rs:224` | `AHMAD_SCENE_POOL_MB` | stock 710 MB; play uses 1600 for Series X 4K+DLAA | `2048` (Series X only; a bigger value play set is kept) | profile |
| Alias pool views never committed; a page is committed on fault | `crates/*-hle/src/modules/xmem.rs:501-571` | `AHMAD_ALIAS_ON_CARD` (the port's own `AHMAD_PORTED_ALIAS_POOL` needs `AHMAD_PORTED_HOOKS`) | off | `1` | profile |
| Write-combined heap of 0xF000_0000 (3840 MiB), committed on demand | `apps/*/src/hooks.rs:324-405` | `AHMAD_WC_ON_DEMAND`, `AHMAD_RT_HEAP_MB` | off; heap committed whole at 2199 MB | `1`, `3840` (play's 8000 for 4K+DLAA is kept) | profile |
| 16 MiB staging arenas | `crates/*-gpu/src/staging.rs:33` | same constant (`crates/ahmad-gpu/src/staging.rs`), used by the owned path | same constant | none | matched (constant); used only with `AHMAD_PORTED_OWNED`, which is left out |
| Texture heaps: D3D12MA, 64 MiB blocks | `crates/*-gpu/src/texheap.rs:66` | `AHMAD_TEXHEAP` | off | `1` | profile |
| Texture heap growth by the card's target | `texheap.rs:123`, `cardmem.rs:230` | `AHMAD_PORTED_TEXHEAP_GROW` | off (grows by residency pressure) | `1` | profile |
| Snapshot pool capped at 64 MiB, 8 buffers | `crates/*-gpu/src/shadow.rs:745` | `AHMAD_PORTED_SNAPSHOT_CAP` | off | `1` | profile |
| Low-4G cushion of 512 MiB | `crates/*-hle/src/modules/xmem.rs:66-116` | `AHMAD_LOW_SPARE_MB` (512 MB by default); `AHMAD_PORTED_LOW4G_CUSHION` has no effect (nothing calls `reserve_low4g_cushion`) | 512 MB | none | matched |
| No copies in the first 64 KiB | `crates/*-gpu/src/shadow.rs:4075` | `AHMAD_PORTED_NULL_PAGE` | off | `1` | profile |
| Owned memory: card copies never refreshed from title memory | `regions.rs:448`, `list.rs:1098` | `AHMAD_PORTED_OWNED`, `AHMAD_PORTED_OWNED_MEMORY` | off | none | not ported in full: its classes come from the port's hooks (`wcheap_final`, pieces), and its staged views were cut (`shadow.rs`, `stage_changed`). Left out with `AHMAD_PORTED_HOOKS` |
| Stream pager replaced by the port's arena | `apps/*/src/run.rs:226`, `crates/*-gpu/src/pager.rs` | `AHMAD_STREAM_ARENA`; or `AHMAD_PORTED_HOOKS` | off | none | **held** |
| Stream budget: none unless the card has under 10 GiB | `pager.rs:180-187` | `AHMAD_STREAM_BUDGET_MB` | off | none | matched |
| Streamed texture pages given back to Windows | `crates/*-gpu/src/streamed.rs:154` | `AHMAD_TEX_DISCARD` | off | none | **held** |
| Kept-mip cap: target/24, 128 to 512 MiB (about 450 MiB on 12 GB) | `crates/*-gpu/src/mips.rs:1743` | none (`ahmad-gpu` `mips.rs` is not compiled) | n/a | none | **held**; not ported |
| Card-only mips | `apps/*/src/mips.rs`, `run.rs:227` | none (cut in the merge) | n/a | none | **held**; not ported |
| Idle windows dropped after 4 frames / `ram_idle_ms` (10 s, 5 s, 2 s), card windows within 2 s when VRAM is tight | `crates/*-gpu/src/shadow.rs:1596-1625`, `host.rs:705` | `AHMAD_KEEP_FREED`, `AHMAD_CARD_WINDOWS_IDLE_MS` | keep freed 300 s; no VRAM-tight rule | none | **held**; conflict with `AHMAD_KEEP_FREED` (on) |
| Low-RAM copy refusal: under 768 MB free, no new card copies | `crates/*-gpu/src/host.rs:722-760`, `shadow.rs:301` | `AHMAD_HOST_RAM_FLOOR_MB` (`host_ram_ok` has no caller) | not wired | none | **held**; not ported |
| In-place views | no counterpart found | `AHMAD_INPLACE_VIEW` | 0 | none | **held** (both off today) |
| Alias-pool host copy sharing only under 10 GiB | `cardmem.rs:256-276` | `AHMAD_ALIAS_SHARE` | off | none | matched |
| Ownerless view cap 1<<20 | `descriptor.rs:806-814` | `AHMAD_OWNERLESS_VIEWS` | 1<<20 | none | matched |
| Memory orphans off | `memory.rs:162` | none | n/a | none | matched (both off) |
| Audio memory lock off | `crates/*-hle/src/modules/audio.rs:240` | `AHMAD_AUDIO_LOCK` | off | none | matched |

### Submission, lists, queues, views

| Port source default | Port source code | AHMAD switch | AHMAD default | Profile | Status |
|---|---|---|---|---|---|
| Heap feed on a copy queue | `crates/*-gpu/src/heapfeed.rs` | `AHMAD_HEAP_FEED` | off | `1` | profile; transport only, not the whole-heap feed |
| Shared command allocators | `allocators.rs` | `AHMAD_SHARED_ALLOCATORS` | off | `1` | profile |
| List tables keep 256 KiB over a reset | `host.rs:3889` | `AHMAD_LIST_REUSE` | off | `1` | profile |
| `OPT_LIST_REUSE`, `OPT_RELEASE_HELD` on | `perf_flags.rs:45-58` | `AHMAD_OPT_LIST_REUSE`, `AHMAD_OPT_RELEASE_HELD` | on | none | matched |
| `OPT_COPY_BATCH`, `OPT_VIEW_MIRROR`, `FAST_HEAP_TABLES` on | `perf_flags.rs:27-43` | flags exist, nothing reads them | n/a | none | not ported |
| Spare list states | `list.rs:294` | `AHMAD_PORTED_SPARE_STATES` | off | `1` | profile |
| 64-bit wait values | `list.rs:2400` | `AHMAD_PORTED_WAIT_MASK` | on unless `0` | `1` | matched (the profile's `1` changes nothing) |
| Value-watch thread | `queue.rs:145` | `AHMAD_PORTED_VALUE_WATCH` | off | `1` | profile |
| Query path | `query.rs:192` | `AHMAD_PORTED_QUERIES` | off | `1` | profile; turns AHMAD's `AHMAD_QUERIES` measurements off |
| Stored runs | `shadow.rs:674` | `AHMAD_PORTED_STORE_RUNS` | off | `1` | profile |
| Record stripes | `descriptor.rs:1228` | `AHMAD_PORTED_RECORD_STRIPES` | off | `1` | profile |
| Compute on a host queue of its own | `queues.rs:87-102` | `AHMAD_COMPUTE_QUEUE` | off | `1` | profile; partial (a second direct queue that the first waits on) |
| Indirect records read directly | `indirect.rs:565` | `AHMAD_INDIRECT_DIRECT` | off; play uses the clamp path (`AHMAD_INDIRECT_WINDOW=1`, `AHMAD_INDIRECT_BATCH=2`) | `1` | profile |
| Wide dispatches split | `indirect.rs:406`, shader `lower.rs:3639` | `AHMAD_PORTED_SPLIT` | off | `1` | profile |
| Descriptor table fills hooked | `apps/*/src/run.rs:233` | `AHMAD_TABLEFILL` (needs `AHMAD_TABLE_SAME`, which play sets) | off | `1` | profile |
| 8 recording threads | `apps/*/src/subrender.rs:622` (AHMAD: `apps/ahmad/src/subrender_up.rs`) | `AHMAD_RECORD_THREADS` | 5 (the title's) | `8` | profile; turns off the title's async compute |
| View rules (A8 family, clamped elements, first-mip views, in-texture, padded extent, sampler pad, typed stores, typeless float) | `crates/*-gpu/src/descriptor/host.rs`, `resource.rs` | `AHMAD_PORTED_A8_FAMILY`, `_CLAMP_ELEMENTS`, `_FIRST_MIP_VIEWS`, `_IN_TEXTURE`, `_PADDED_EXTENT`, `_SAMPLER_PAD`, `_TYPED_STORES`, `_TYPELESS_FLOAT` | off | each `1` | profile |
| View rule: null channels | `crates/*-gpu/src/descriptor/host.rs` | `AHMAD_PORTED_NULL_CHANNELS` | on unless `0` | `1` | matched (the profile's `1` changes nothing) |
| Byte-offset buffer views | `byteviews.rs:73` | `AHMAD_BYTE_VIEWS` (module has no callers) | n/a | none | not ported |

### Pipelines and shaders

| Port source default | Port source code | AHMAD switch | AHMAD default | Profile | Status |
|---|---|---|---|---|---|
| Unasked made-ahead pipelines released | `pipeline/make.rs:165-181` | `AHMAD_PIPELINE_RELEASE` | on | none | matched |
| Keep graphics pipelines off | `apps/*/src/run.rs:40` | `AHMAD_KEEP_GRAPHICS_PIPELINES` | off | none | matched |
| Keep drawn pipelines on | `pipeline/make.rs:340` | none | n/a | none | not ported |
| Pipeline blobs on disk | `pipeline/blobs.rs` | `AHMAD_PIPELINE_BLOBS` | on | none | matched |
| Workers: 3/4 of logical processors (2 to 24), capped by RAM (4/6/12/16/24) | `pipeline/make.rs:1494-1557` | `AHMAD_PIPELINE_WORKERS` | 3/4, 2 to 24 (2 to 8 on limited RAM) | worked out at the start, as the port source does | profile |
| More workers while held at the menu | `make.rs` `hold_workers_for` | none | n/a | none | not ported |
| Title held at its menu for the first compile | `make.rs:1072-1152` | `AHMAD_PORTED_HOLD` | off | `1` | profile |
| Workers below normal priority | `make.rs:1648` | `AHMAD_PIPELINE_LOWEST` | lowest | `0` | profile |
| Waits for every pipeline (no budget) | `make.rs:554-584` | `AHMAD_PORTED_WAIT_ALL_MADE` (needs `AHMAD_PORTED_HOOKS`) | 500 ms a frame | none | not ported without the hooks |
| Stream-reject prefix | `pipeline.rs:905` | `AHMAD_PORTED_STREAM_REJECT` | off | `1` | profile |
| Replacement shaders | `apps/*/src/run.rs:48` | `AHMAD_PORTED_SHADERS` (made at run time) | off | `1` | profile; also builds host structures (as `AHMAD_HW_RT=1`) |
| Replacement shader folder | `shader_replace.rs:243` | `AHMAD_PORTED_SHADER_REPLACE` | off | none | n/a: needs the decompiled files; `AHMAD_PORTED_SHADERS` stands in for it |
| Translator rules: ANISO_LINEAR_MIP, BOUND_OFFSETS, BY_HASH, CORNER_BITS, COUNTED_LOOPS, FIXED, FLAT_GROUP, HALF_VIEWS, LIVE_EDGES, LIVE_QUADS, LOCAL_AS_IS, MASK_HIGH, MEET_FREE, PSV_INTERP, REORDERED_BOOLS, SINGLE_LATCHES, SITES, STALL_GUARD, UNREAD_DESCRIPTORS (and SPLIT above) | `crates/*-shader` | `AHMAD_PORTED_<rule>` | off | each `1` | profile (shader cache key) |
| Slot tables and view shifts | `lower.rs:9464`, `9700` | `AHMAD_PORTED_SLOT_TABLES`, `AHMAD_PORTED_VIEW_SHIFTS` | off | none | not ported: AHMAD's draw path never binds `t<SLOT_TABLES>` / `t<SLOT_SHIFTS>` |
| Nothing left out (AMD glass pre-pass only on AMD) | `make.rs:1726` | `AHMAD_LEAVE_OUT`; `AHMAD_PORTED_AMD_GLASS_SKIP` | play leaves out `731a39171b568298` (the heat-haze pass) | AMD skip `1`; `AHMAD_LEAVE_OUT` kept | conflict: play's left-out heat-haze pass is kept (`--set AHMAD_LEAVE_OUT=` for none) |
| NVIDIA shadow replace `auto` | `shader_replace.rs:705` | `AHMAD_NVIDIA_SHADOW_REPLACE` | auto | none | matched (only applies with the folder) |

### Frame, picture and pacing

| Port source default | Port source code | AHMAD switch | AHMAD default | Profile | Status |
|---|---|---|---|---|---|
| NVIDIA Reflex on | `crates/*-gpu/src/reflex.rs:143` | `AHMAD_REFLEX` (Streamline); `AHMAD_PORTED_REFLEX` needs the hooks | `--reflex off` | `on` when Streamline is there and the player chose nothing | profile (a `--reflex off` given by hand cannot be told from the default) |
| Reflex pre-tick sleep on | `reflex.rs:375` | `AHMAD_REFLEX_SLEEP` | on | none | matched |
| Title's `Sleep` hooked (frame waits) | `crates/*-hle/src/modules/mod.rs:60` | `AHMAD_PORTED_FRAMEWAITS` | off | `1` | profile |
| Frame rate: the title's own (30 fps) | `crates/*-game/src/settings.rs:264` | `AHMAD_FRAME_INTERVAL_US` (`--fps`) | 1000 fps (uncapped) | none | conflict: kept uncapped so fps can be measured (`--fps 30` for the port's) |
| Output: the title's 4K | `apps/*/src/run.rs:188` | `--res`, `AHMAD_NATIVE_1440P` | 1440 native | none | conflict: kept (the bench's native 1440p rule) |
| Upscaler: DLSS where ready, scale 0.5 | `settings.rs:358-359` | `--dlss` | quality; the bench runs without | none | conflict: kept (bench rules: no DLSS, no frame generation) |
| Sharpening off, HDR off, frame generation off, windowed | | `AHMAD_SHARPEN`, `AHMAD_HDR`, `AHMAD_FRAMEGEN`, `AHMAD_FULLSCREEN` | off | none | matched |
| Game TAA bypassed under an upscaler; sharpen ask, FFX HDR sharpen | `crates/*-hle/src/settings.rs:97`, `sharpen.rs` | `AHMAD_KEEP_GAME_TAA`, `AHMAD_PORTED_SHARPEN_*` (need the hooks) | n/a | none | not ported without the hooks |
| Frame generation backend NGX | | `AHMAD_FG_BACKEND` | Streamline | none | conflict by design; only with frame generation |
| Stall report after 20 s | `crates/*-gpu/src/stall.rs:250` | `AHMAD_PORTED_STALL_S` | 0 | `20` | profile |

### Runtime, threads, audio, input, start

| Port source default | Port source code | AHMAD switch | AHMAD default | Profile | Status |
|---|---|---|---|---|---|
| Its console-instruction emulator | `crates/*-loader/src/crash.rs:354` | `AHMAD_PORTED_CONSOLE_INSN` | AHMAD's | `1` | profile (AHMAD's `AHMAD_PATCH_*` emulator patches then do not apply) |
| TLS atexit a no-op | `kernel.rs:449` | `AHMAD_PORTED_TLS_ATEXIT` | off | `1` | profile |
| IME detached | `lifecycle.rs:253` | `AHMAD_PORTED_IME_DETACH` | off | `1` | profile |
| Threads on the better cores, largest L3 (`fast`) | `placement.rs:225-258` | `AHMAD_PORTED_CORES_DEFAULT`, `AHMAD_PORTED_CORES_ONE_L3` | play: `AHMAD_TITLE_AFFINITY=free`; the largest-L3 mask is always used (`AHMAD_PORTED_CORES_ONE_L3` does nothing now) | both `1` | conflict: the profile's `fast` replaces `TITLE_AFFINITY=free` (play notes `fast` measured 4.7 ms a frame slower on an i9-13900K) |
| Title watchdog left running, fed while pipelines wait | `apps/*/src/run.rs:54-57`, `774-791` | `AHMAD_TITLE_WATCHDOG`, `AHMAD_PORTED_WATCHDOG_FEED` | AHMAD tells it to quit; no feed | `1`, `1` | conflict: the profile leaves it running (a stall of 30 s ends the run, as in the port source) |
| XMA decode schedule | `audio.rs:658` | `AHMAD_PORTED_XMA_SCHEDULE` (does nothing now) | always on | `1` | matched (the schedule is always used) |
| DSP convolution | `dsp.rs:384` | `AHMAD_PORTED_DSP_CONVOLVE` | off | `1` | profile |
| Audio mix-unlock hook | `apps/*/src/run.rs:223` | `AHMAD_PORTED_HOOKS` | off | none | not ported without the hooks |
| Mouse and keyboard: its routing, controls.ini, `auto` | `gameinput/mouse.rs:36-56` | `AHMAD_PORTED_INPUT` (`AHMAD_PORTED_CONTROLS` unset = auto) | AHMAD's | `1` | profile (replaces AHMAD's mouse and keyboard handling) |
| Direct mouse camera | `mousehook.rs` | `AHMAD_MOUSE_CAMERA` (with ported input) | direct | none | matched through `AHMAD_PORTED_INPUT` |
| Rumble thread, SDL3 pads, XInput slot thread | `gameinput.rs:1322`, `897`, `1513` | `AHMAD_PORTED_RUMBLE`, `_SDL`, `_XINPUT_SLOTS` | off | each `1` | profile |
| DualSense effect decoding; forwarding on (its launcher turns it on) | `playstation.rs:379` | `AHMAD_PORTED_DS_DECODE`; `AHMAD_DS_TRIGGERS` | forwarding on with a PlayStation pad | `AHMAD_PORTED_DS_DECODE=1` | profile |
| Prompts `auto` (key caps with no pad) | `apps/*/src/run.rs:138-156` | `AHMAD_PROMPTS` | Xbox with no pad | none | conflict, kept (a player row) |
| Mods from `mods\` | `apps/*/src/mods.rs:279` | `AHMAD_PORTED_MODS` | off | `1` | profile |
| winmm delay-loaded | `apps/*/build.rs:39` | `AHMAD_PORTED_DELAYLOAD_WINMM` (build time) | off | none | n/a (a build setting) |
| MFG unlocker off | `mods.rs:182` | `AHMAD_PORTED_MFG` | off | none | matched |
| Start advisor | `apps/*/src/main.rs:240` | `AHMAD_PORTED_ADVISOR` | off | `1` | profile |
| DirectStorage store cache on, 256 GB cap | `apps/*/src/run.rs:50`, `store.rs:62` | `AHMAD_DSTORAGE_CACHE`, `AHMAD_DSTORAGE_CACHE_GB` | off, 32 GB | `1` (cap kept at 32) | profile; conflict on the cap: 32 GB is kept for C: |
| Store I/O, plain reads beside, staging charge | `dstorage.rs`, `store.rs:394` | `AHMAD_PORTED_STORE_IO`, `_PLAIN_BESIDE`, `_STAGING_CHARGE` | off | each `1` | profile |
| DirectStorage workers: one per processor, normal priority | `dstorage.rs:449` | `AHMAD_PORTED_WORKERS` | n/4, 2 to 8, off the frame's cores | `1` | profile (replaces AHMAD's default) |
| DirectStorage staging: the title's 32 MiB | `dstorage.rs:233` | `AHMAD_PORTED_STAGING_MB` | raised to 256 MiB | `32` | profile (replaces AHMAD's default) |
| BCPack tail ignored, tail swizzle | `bcpack.rs:289`, `xg.rs:224` | `AHMAD_PORTED_BCPACK_TAIL`, `_TAIL_SWIZZLE` | off | each `1` | profile |
| Port title hooks (pieces, constant uploads, streamed finals, render phases, global tables, WC heap final, view pool free, stream band, settings file and F10 menu, first person, rain height, copy-back, heap events, its structure builder, its upscaler imports, native ultrawide mode) | `apps/*/src/run.rs:180-255` | `AHMAD_PORTED_HOOKS` | off | none | not ported separately: the one switch also installs the stream pager (held); it also clashes with play's `AHMAD_NATIVE_1440P` and DLSS interposer |
| Logging `info` | `logging.rs:55` | `AHMAD_LOG` | info | none | matched |

### Not in a play profile

Capture, test and diagnostic switches: `AHMAD_PORTED_CAPTURE`, `_CAPTURE_NOW`, `_CAPTURE_THREAD`,
`_CLAMP_NOTES`, `_INPUT_STATS`, `_RT_ONLY`, `_RT_SHADERS`, `_TLS_WATCH`, `_ZIP_LOGS`.

Switches with no effect in AHMAD today: `_BARRIERS` and `_VIEW_EVENTS` (never read), `_TITLE_ARGV0`
(nothing stores the title's name), `_LOW4G_CUSHION` (nothing reserves the cushion),
`_LOG_DEFAULT` (release builds), `_CONTROLS` (unset is already auto).

Wine only: `_GUARD_HOT_WINE`; the port source's 64 MB worker stack is not ported.

Need `AHMAD_PORTED_HOOKS`: `_ALIAS_POOL`, `_NATIVE_MODE`, `_REFLEX`, `_SHARPEN_ASK`,
`_SHARPEN_FFX_HDR`, `_WAIT_ALL_MADE`.

## Held out

These are other work in progress and stay out of the profile until main decides:

- `AHMAD_TEX_DISCARD`
- `AHMAD_STREAM_ARENA`, and with it `AHMAD_PORTED_HOOKS`, which installs the port's stream pager
- `AHMAD_INPLACE_VIEW`
- card-only mips and the kept-mip cap
- the idle window drop
- the low-RAM copy refusal

`AHMAD_PORTED_SHADERS=1` is in the profile by the user's decision.
