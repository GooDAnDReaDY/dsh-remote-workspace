## 0.3.43 (2026-12-27)

### Compatibility
- DSH `0.4.0-rc.1`: `engines.dsh` and DSH `@deepseek-ai/dsh-*` peer ranges extended with `>=0.4.0-rc.1 <0.5.0-0` while preserving 0.2/0.3 support (#199).
- Verified DSH 0.4 runtime/UI contracts and added semver regression coverage.
- Layout service access uses safe `ctx.get('layout')` fallback; comment-only catches cleaned for preflight.

## [0.3.42] - 2026-12-24

### Added
- Vendored internal dsh-plugin-kit 0.2.0 into lib/kit/ (no runtime package dependency).
- Standard files and scripts/dsh-plugin-check.mjs; npm run check:self.

## 0.3.41 (2026-12-19)

- DSH 0.3 Desktop (#184): HTTP routes and updater accept admitted owner Peer from WebServer instead of requiring removed connection.requestRejection; legacy guards remain.
- Hygiene (#185): replaced silent catch in lib/index.js with logger debug output.

## 0.3.40 (2026-12-14)

- Fix: peer-????????? `dsh-tools`, `dsh-settings`, `dsh-host-webserver` ???????? ????? 0.3-arm; ????????? ?? DSH 0.3.0-rc.2 ?????? ?? ??????? ?? ????????????????? ??????????.

## 0.3.39 (2026-12-14)

- Fix (#181): `ssh2` ???????????? bundled (?????? JS, ??? `cpu-features` ? `.node`), ??????? ????????? ?? pnpm 11 ?????? ?? ??????? build-approvals ? ?? ?????? ? `ERR_PNPM_IGNORED_BUILDS`.
- `prepack` ????????? ??????? `node_modules/ssh2` ? ???????? ???????? ?????????; `pack:check` ????? ?????, ???? bundled ssh2 ??????????? ? ???????.
- ?????? `ssh2` ????????????? `1.17.0` ??? ???????????????? bundle.

## [0.3.36]
## 0.3.38 (2026-12-12)

- Fix:  теперь покрывает предрелизы 0.3 явно (`>=0.2.1-rc.2 <0.4.0-0 || >=0.3.0-alpha.1 <0.4.0-0`). Прежний диапазон не включал `0.3.0-rc.1` по правилам semver для prerelease, из-за чего загрузчик dsh 0.3.0-rc.1 отсекал бандл.

## 0.3.37 (2026-12-12)

- Fix:  теперь покрывает предрелизы 0.3 явно (`>=0.2.1-rc.2 <0.4.0-0 || >=0.3.0-alpha.1 <0.4.0-0`). Прежний диапазон не включал `0.3.0-rc.1` по правилам semver для prerelease, из-за чего загрузчик dsh 0.3.0-rc.1 отсекал бандл.

### Fixed
- `VaultService.decrypt()` больше не отдаёт plaintext молча: в новом strict-режиме (`vaultRequireEncryption`) значение без `enc:v1:` отклоняется, ошибка внешнего vault приводит к отказу, а не к тихому переходу на внутренний путь, и любая ошибка vault пишется в лог один раз (#176).
- `encrypt()` в strict-режиме тоже отказывается работать на entropy-fallback без сохранённого мастер-ключа (#176).
- Клиент и node-тесты больше не держат две разные копии `shouldPoll` и `groupProfiles`: единственный источник — `lib/poll-gate.js` и `lib/profile-groups.js`, клиентская сборка подключает их напрямую (#177).

### Tests
- `test/vault-strict.test.mjs`: legacy при `require=false`, отказ на plaintext, fail-closed на ошибке vault, успешный внешний vault, отказ entropy-fallback.
- `test/client-single-source-177.test.mjs`: в панелях нет дублей функций, сборка использует общие модули.

# Changelog

## 0.3.35

### Changed
- **Core split into domain modules (#173)**: `lib/ssh-service.js` (865 -> 578 lines) keeps the connection pool and delegates terminal lifecycle to `lib/terminal-session-manager.js`, keyboard-interactive prompts to `lib/keyboard-prompts.js`, host-key policy to `lib/host-key-gate.js` (the store and diagnostics map stay service-owned) and workspace search to `lib/ssh-search.js`. `lib/tools.js` (670 -> 67 lines) becomes the facade over `lib/tools/*` domain modules (exec, fs, tunnel, sync, docker, diagnose, env, git, hosts/cluster) with shared guard wrappers in `lib/tools/shared.js`. Behaviour preserved; preflight no longer reports any lib/ source over 600 lines.

## 0.3.34

### Fixed
- **Remote temp artifact hygiene (#170)**: `patchFile` accepts `backup` (default on) and reports `backupPath` only when a backup exists; upload and atomic-write temp names gain a random suffix so two operations in the same millisecond never collide; `beginUpload` sweeps stale `<file>.dsh-tmp.*` leftovers of the same file and unlinks its temp when the stream dies before commit; `_writeFileSftp` unlinks the temp on a failed write.

### Changed
- **Documentation drift removed (#171)**: README feature blocks 13 and 14 are back before License; `index.md` no longer hardcodes a version (canonical source: `package.json`); `docs/design/DESIGN.md` status reflects the current release; `engines.node >= 20` declared.

## 0.3.33

### Fixed
- **ProxyCommand duplex crash on stop (#167)**: `openProxyCommand` now consumes leftover `AbortError`s on the duplex bridge instead of crashing the process with an unhandled `error` event when the child stops mid-write (the Windows `npm test` failure). The stop test spawns the node binary with a timer instead of POSIX `sleep`, drives the same socket-close path ssh2 uses, and accepts exit code or signal - valid on Linux, Windows and macOS. A CI runner matrix is registered as infrastructure follow-up.
- **Updater double-install race (#169)**: `/dsh-remote-workspace/update` and `/api/dsh-remote-workspace/update` previously each kept their own `installing` flag, so two parallel POSTs could start two `dsh plugin add` runs. Both endpoints now share one module-level lock; the second request answers 409.

### Changed
- **Tool surface deduplication (#168)**: one exec implementation (`remote_workspace_exec`, canonical) with `remote_exec` as a deprecated alias keeping its 60s historical default; one tunnel implementation (`remote_workspace_tunnel`, canonical) with `remote_tunnel` as a deprecated alias mapping `start`/`stop`. `remote_cluster` and `remote_hosts` moved out of the `if (envService)` block - they never depended on the env service and silently disappeared when it was absent. README documents the canonical tool set.

## 0.3.32

### Fixed
- **Mirror sync no longer drops deep files and dotfiles (#164)**: `MirrorSyncService.pull` removed the hard `find -maxdepth 5` and the blanket `*/.*` dotfile exclusion - ignore decisions belong to the shared defaultIgnore list, so `.env`, `.github`, `.dockerignore` and files deeper than five levels sync now. `options.maxDepth` is configurable (default unlimited). Empty remote directories are created locally; unreadable files are reported in `result.errors` and ignored entries in `result.skipped` instead of being silently skipped. The client surfaces the error count (new `syncErrors` locale key, en/zh). Tarball mode verified - it never had these limits.
- **`DSH_AUTH_TOKEN` no longer rejects the legitimate UI (#165)**: `isTrustedSettingsRequest` used to fail same-origin browser sessions when an env token was configured but no Bearer/cookie was present. Presented credentials must still match the token; without credentials, same-origin and loopback callers pass and external callers still require the token. `connection.requestRejection` stays the authority.

### Changed
- **Client bundle minification with a size budget (#166)**: `scripts/build-client.mjs` runs the bundle through esbuild (deterministic, es2018). `lib/client.js` shrinks from 201 313 to ~119 402 bytes (76.8% -> 45.5% of the 262 144-byte Store limit). New size-budget test fails above 200 KiB and asserts the module-loader contract survives minification; esbuild pinned as a devDependency and the unminified bundle is a fallback. Intentional client catches now log via `console.debug` so the preflight empty-catch gate stays green after minification.

## 0.3.31

### Security
- **`remote_transfer` enforces the workspace boundary (#161)**: the model tool validates `sourcePath` and `destPath` through the shared path-guard and verifies both realpaths, matching the HTTP `/transfer` route. Previously raw caller paths bypassed the boundary entirely. `transferFileBetweenHosts` now stats the source and rejects directories/special files explicitly.

### Changed
- **Single shared path-guard (#162)**: `lib/path-guard.js` is the one implementation of `isWithinWorkspace`, `resolveWorkspacePath`, `verifyWorkspaceRealpath` and `validateRemotePath`. Routes and tools import the same core with their explicit per-surface options (route: sudo elevation + hard failure on unresolvable workspace; tools: requireWorkspace + tolerant fallback for fresh workspaces). A parity test pins identical outcomes.

### Fixed
- **Profiles survive restarts on `settings.update` builds (#163)**: `persistConfig` now includes the schema-serialized `profiles` array in the `settings.update` payload. On DSH builds exposing `update()` without `register()`, saved profiles previously never reached storage. Legacy `settingsApi.replace` keeps its revision guard; the settings persistence contract is recorded in `docs/design/DESIGN.md`.

## 0.3.30

### Security
- **SSH host key verification with TOFU (#158)**: ssh2 connections now verify the server host key (`lib/host-key-store.js` + `hostVerifier` in `lib/ssh-service.js`). Unknown keys are rejected by default with an actionable error and fingerprint; TOFU acceptance requires the explicit profile flag `acceptUnknownHostKey: true`; a changed key is always rejected (MITM suspicion). Trust can be seeded from `~/.ssh/known_hosts` or `profile.knownHostsFile` (plain, non-hashed entries). `testConnection` diagnostics report the verified fingerprint.
- **Docker socket forward command injection (#159)**: `remoteSocketPath` is validated (absolute path, no control characters, sane length) and interpolated through the shared `shellQuote` in the fallback `nc`/`socat` bridge, closing command injection via `POST /docker/forward-socket` and the `remote_docker_socket` tool. `profileId` is sanitized before building the local socket path; hostile input answers HTTP 400.

### Fixed
- **ES-module `this` error paths (#160)**: the swallowed-error assignments (`this.lastOriginErr`, `this.lastConnErr`, `this.lastAuthConnErr`, `this.lastRejectionErr`, `this.lastRealpathErr`, `this.lastParentRealpathErr`, `this.lastStatErr`, `this.lastStreamDestroyErr`, `this.lastUploadAbortErr`) in `lib/routes/helpers.js` and `lib/routes/files.js` raised `TypeError` in strict mode and masked original failures (broken `Origin` returned 500 instead of 403; unresolvable workspace realpath broke `/browse`, `/file/view`, `/file/save`, `/file/upload`). Errors now land in a bounded module-level diagnostics map; `verifyWorkspaceRealpath` reports a clear HTTP 400 for an inaccessible workspace. Dead `this.last*` writes removed from client sources (`docker.js`, `file-browser.js`).

### Changed
- **Single shell-quote implementation (#172, audit fix)**: the four drifting copies (`remote-fs-service`, `tar-sync-service`, `docker-service`, `proxy-command`) now share `lib/shell-quote.js`; a parity test pins identical quoting for all consumers.

## 0.3.29

### Added
- **Sidebar navigation entry (#156)**: Relocated Remote Workspace launcher from the top standalone clone button in the `newSessionRow` to the main left sidebar navigation list (`sidebar.panellist` slot + DOM fallback).
- **Responsive navigation styling & states (#156)**: Added full icon + title layout matching neighboring DSH items («Плагины», «Маркет плагинов», «Задачи автоматизации»), supporting expanded sidebar (full label), collapsed sidebar (icon rail), active state highlighting, zero hardcoded colors, and keyboard accessibility.

## 0.3.28

### Fixed
- **Plugin HTTP health route availability & idle state compliance (#154)**: Fixed an issue where `GET /dsh-remote-workspace/health` returned HTTP 404 when no profile was configured or active; the endpoint now returns HTTP 200 with `{ ok: true, status: 'idle', activeProfile: null, health: null }` for clean integration with DSH and health monitoring tools.
- **Dual route registration (#154)**: Registered `/api/dsh-remote-workspace/health` as a standard alias alongside `/dsh-remote-workspace/health`.
- **Degraded host resilience (#154)**: Added graceful degraded status reporting (`status: 'degraded'`) when remote SSH host is unreachable, preventing unhandled 500 errors on health checks.
- **Observable route registration diagnostics (#154)**: Added `store.getRouteStatus()` and `ctx.remoteRoutes` service for tracking web route registration state; logs diagnostic warning and records alert if `webServer` service is missing or lacks `register()`.
- **Web profile composition tests (#154)**: Added comprehensive unit tests in `test/web-profile-composition.test.mjs` covering startup, restart lifecycle, idle state, active profile metrics, degraded host handling, and missing webServer diagnostics.

## 0.3.27

### Fixed
- **Pack artifact sanitation & checkout enforcement (#149)**: Added `scripts/pack-check.mjs` enforcing that release tarballs are packaged outside checkout (`--pack-destination /tmp`) and verifying the 256 KiB file size ceiling.
- **Theme color tokens & zero-color-literal compliance (#150)**: Replaced 15 hardcoded color literals with canonical CSS variables (`var(--dsw-alias-...)`) and `color-mix(...)`, guaranteeing visual fidelity in both light and dark modes.
- **Canonical worktree cleanup (#151)**: Removed obsolete worktree and branch `fix/settings-contract` after ancestor verification against `origin/main`.
- **Automated deploy script & observable error handling (#152)**: Added standard `deploy.sh` with profile automation, approvals checking, and healthcheck verification; replaced silent `.catch(() => {})` in `AlertService` with observable `ctx.logger.warn` error logging.

## 0.3.26

### Fixed
- **Configurable and persistent header indicator visibility across restarts (#147)**: Fixed an issue where the `showHeaderIndicator` toggle setting was not retained across DSH Desktop and Web restarts.
- **DSH configForms & settings synchronization (#147)**: Wired `RemoteWorkspaceChip` and `SettingsView` to DSH `configForms` API with `localStorage` zero-flash cache to guarantee immediate and persistent UI state reconciliation.
- **Backend settings subscription (#147)**: Added `ctx.settings.subscribe` and `ctx.settings.update` handling in backend configuration persistence, ensuring configuration changes survive application lifecycle events.
- **Programmatic store resolution (#147)**: Enabled `apply(ctx, config)` to return the instantiated workspace store for robust unit and integration testing.

## 0.3.25

### Added
- **Chat session header connection indicator visibility toggle (#144)**: Added the `showHeaderIndicator` setting (enabled by default) to control the display of the active SSH status chip in the conversation session header (`conversation.session.header.utilities`).
- **Zero-restart reactive toggle application (#144)**: Instant UI toggle responsiveness across Web and Desktop without page reload or restart via local event dispatch and `localStorage` state synchronization.
- **REST endpoint `POST /dsh-remote-workspace/settings/header-indicator` (#144)**: Protected settings mutation route for toggling indicator visibility with boolean input validation and CSRF protection.
- **Persistent configuration across restarts (#144)**: Preserved `showHeaderIndicator` across restarts via Cordis `settingsApi.replace()` and snapshot reconciliation.
- **Preserved core workspace access & navigation (#144)**: Ensured the primary sidebar Remote button (`[data-drw-entry]`), active SSH connections, web terminals, file explorer, and port forwarding tunnels remain fully functional and accessible regardless of chip visibility.

## 0.3.24

### Security & Hardening
- **Reject arbitrary profile objects in `/browse` (#123)**: Replaced caller-supplied raw `profile` acceptance with strict lookup in `store.getProfile(profileId)` and active profile fallback, preventing arbitrary host connections, credential spoofing, and malicious `proxyCommand` command injection via `$SHELL -c`.
- **Remote workspace realpath boundary enforcement (#123)**: Restricted file operations (`/browse`, `/file/view`, `/file/save`, `/file/mkdir`, `/file/remove`, `/file/download`, `/file/upload`, `/file/transfer`, `/file/patch`) strictly within `remoteWorkspace` boundary with realpath symlink resolution to prevent directory traversal and symlink escapes, with explicit `sudo` bypass only for authorized administrative operations.
- **Settings synchronization & revision race protection (#123)**: Implemented `loader/volatile-update` listener in `lib/index.js` to reconcile memory store with external profile mutations, and passed expected snapshot revision to `settingsApi.replace()` to prevent race conditions during concurrent configuration writes.
- **Robust scoped package update URL resolution (#123)**: Added support for both `@scope%2Fpkg/latest` and `%40scope%2Fpkg/latest` candidate paths in `lib/updater-service.js` ensuring reliable npm registry checks for scoped packages.

## 0.3.23

### Added
- **Multi-workspace split view and dual-pane explorer (#134)**: Dual-pane split view toggle (`⚏ Split View` / `⚏ Single View`) in `src/client/file-browser.js`, allowing developers to browse, navigate, and edit files across two remote profiles simultaneously.
- **One-click cross-profile file transfer (#134)**: Integrated file transfer between Pane A and Pane B (`➔ Copy` / ` Copy`) utilizing `POST /dsh-remote-workspace/transfer` with automated directory refresh and toast notifications.
- **Side-by-side file & configuration diff viewer (#134)**: Built-in split diff modal with line numbers, color-coded line additions/removals/modifications, and summary metrics for inspecting configuration drift between environments (e.g. staging vs prod `.env`).
- **Remote Docker socket forwarding & proxy (#135)**: Native stream forwarding for remote `/var/run/docker.sock` over SSH in `DockerService` (`lib/docker-service.js`), exposing both a local TCP endpoint (`http://127.0.0.1:<port>`) and local Unix domain socket (`/tmp/dsh-docker-<profileId>.sock`).
- **Cross-plugin synergy with `@goodandready/dsh-docker-dashboard` (#135)**: Service method `getActiveDockerEndpoint()` and Cordis `remoteDocker` service registration enabling `dsh-docker-dashboard` and local Docker CLI tools to seamlessly inspect and manage containers on remote hosts.
- **Docker socket REST API & LLM tool (#135)**: Endpoints `GET /docker/socket-status`, `POST /docker/forward-socket`, `POST /docker/stop-socket`, `GET /docker/socket-forwards`, and autonomous LLM tool `remote_docker_socket` (check, forward, stop, status).
- **Docker socket bridge controls in UI (#135)**: Interactive socket forwarding card in the Docker tab with live status, TCP endpoint URL, and one-click toggle.

## 0.3.22

### Added
- **In-memory LRU directory cache with TTL and hit/miss metrics (#132)**: Configurable 60-second TTL in `RemoteFsService` with max 500 entries, LRU eviction, hits/misses tracking (`getCacheStats()`), and manual flush endpoint `POST /dsh-remote-workspace/cache/clear`.
- **Immediate fileWatcher & filesystem operation cache invalidation (#132)**: Automated directory cache purging on file saves, uploads, patches, removals, and directory creation, as well as on `WatcherService` auto-sync events.
- **Conditional ETag & If-None-Match support (#132)**: Added `ETag` generation and HTTP 304 Not Modified responses to `/dsh-remote-workspace/file/view` and `/file/download` to eliminate redundant transfers over high-latency SSH connections.
- **Remote environment bootstrap service & init scripts (#133)**: `BootstrapService` (`lib/bootstrap-service.js`) with pre-built templates for Node.js/TypeScript, Python/FastAPI, and Docker CE.
- **`remote_workspace_bootstrap` LLM tool & REST endpoints (#133)**: REST routes `GET /bootstrap/templates`, `POST /bootstrap/run` and autonomous agent tool `remote_workspace_bootstrap` (total 17 tools).
- **Bootstrap script editor & runner in Profiles UI (#133)**: Added bootstrap script editor with template selector and `🚀 Bootstrap` action with output console in profiles panel.

## 0.3.21

### Added
- **AES-256-GCM encrypted SSH credential storage (#130)**: Encrypted on-disk credential storage in `VaultService` using AES-256-GCM (`enc:v1:<base64>`) with hardware/machine entropy or master key, decrypting strictly in-memory during SSH handshakes and preserving backward compatibility for legacy plain `.env` files.
- **Root privilege elevation via sudo helper (#131)**: Non-interactive `sudo -n` elevation in `RemoteFsService` (`sudo cat` for reading protected files, `sudo tee` with piped stdin for atomic writing), with automatic fallback upon `Permission denied` errors.
- **Sudo elevation parameter in `remote_fs` tool (#131)**: Added `sudo: boolean` parameter to `remote_fs` LLM tool allowing autonomous agents to read and modify root-protected system configuration files (e.g. `/etc/nginx/nginx.conf`, `/etc/hosts`).
- **Sudo elevation controls in File Browser UI (#131)**: Added `⚡ Sudo` root elevation checkbox and permission-denied retry handling in file preview and editing modal.

## 0.3.20

### Added
- **Persistent terminal sessions with tmux auto-attach (#128)**: Named tmux session wrapping (`dsh-<profileId>-<sessionName>`) with seamless login shell fallback when tmux is not installed, surviving browser disconnects and page refreshes.
- **Terminal session management endpoints (#128)**: `GET /dsh-remote-workspace/terminal/sessions` to list active and persistent tmux sessions, and `POST /dsh-remote-workspace/terminal/kill` to terminate persistent sessions.
- **Terminal UI sessions selector (#128)**: Added tmux auto-attach toggle, persistent sessions list with direct `Attach` and `Kill` actions in terminal window header.
- **Remote Git status overlay & branch indicator (#129)**: Real-time git status probing (`GitService.getStatus`), displaying current branch (`🌿 branch`) and modified/untracked count badges in the file browser header.
- **Git status file badges (#129)**: Colored file badges (`M` modified, `?` untracked, `A` added, `D` deleted, `R` renamed) in remote file tree.
- **`remote_workspace_git_status` LLM tool & REST API (#129)**: Tool and endpoints `GET/POST /dsh-remote-workspace/git/status` providing structured repository inspection for autonomous agents.

## 0.3.19

### Added
- **`remote_workspace_patch_file` LLM tool (#126)**: Search/replace and unified diff file patching directly inside remote workspace with strict uniqueness verification, automated `.bak` backups, and workspace boundary confinement.
- **REST route `/dsh-remote-workspace/file/patch` (#126)**: Web endpoint for atomic remote file patching with automated backup creation.
- **Remote port forwarding & HTTP proxy endpoints (#127)**: Dynamic local port allocation (`TunnelService.allocateFreePort`), `POST /dsh-remote-workspace/tunnels/open`, `POST /dsh-remote-workspace/tunnels/close`, `GET /dsh-remote-workspace/tunnels`, and reverse HTTP proxy `/dsh-remote-workspace/tunnel/:tunnelId`.
- **`remote_workspace_tunnel` LLM tool (#127)**: Tool for autonomous agents to open, close, and list port forwarding tunnels to remote services.
- **Web preview button in Tunnels UI (#127)**: Direct `🌐 Open` link for active local tunnels in settings panel.

## 0.3.18

### Added
- **`remote_workspace_exec` LLM tool (#124)**: Execute shell commands inside the active remote workspace with configurable timeout (default 30s) and buffer capping (64 KB default) with execution time tracking.
- **`remote_workspace_search` LLM tool & Codebase search UI (#125)**: Server-side text and regex search using `ripgrep` (fallback to `grep`) across the remote codebase, automatically excluding heavy directories (`node_modules`, `.git`, `dist`, `build`, `vendor`, `__pycache__`).
- **REST routes `/dsh-remote-workspace/exec` and `/dsh-remote-workspace/search`**: Secure API endpoints for shell execution and code search with path confinement and origin authentication.


## 0.3.17

### Fixed
- **Idempotent slot registration & cleanup in `plugins.item` (#121)**: Wired disposers from `slots.inject` into `forms.whileServed([NS], ...)` and added an idempotency guard (`placed` flag) preventing duplicate registration of `plugins.item` with id `dsh-remote-workspace` on DSH 0.2.0-rc.2.


## 0.3.16

### Security & Hardening
- **Strict environment file matching in `/env/save` (#119)**: Replaced loose substring check (`baseName.includes('env')`) with exact filename validation (`isEnvFileName`: `.env`, `.env.<suffix>`, or `*.env`), preventing arbitrary file writes to paths such as `/any/dir/env` or `environment.json`.
- **Constant-time token comparison (#119)**: Introduced `timingSafeCompare` using `node:crypto.timingSafeEqual` for Bearer and Cookie token validation in `isTrustedSettingsRequest` (`lib/routes/helpers.js`).
- **Absolute remoteWorkspace enforcement (#119)**: Required `remoteWorkspace` in `resolveWorkspacePath` (`lib/tools.js`) to be an explicit absolute POSIX path starting with `/`, eliminating cwd-dependent path resolution.
- **SFTP realpath symlink-escape protection (#119)**: Added `RemoteFsService.realpath` and canonical path boundary verification (`verifyWorkspaceRealpath`) in `remote_fs` tool to block symlink targets (and symlinked parent directories on write/mkdir) that resolve outside the configured `remoteWorkspace`.


## 0.3.15

### Security & Hardening
- **Shell command injection prevention (#90)**: Validated service action against allowlist and strictly shell-quoted service name, journal lines, and unit arguments in `remote_service`.
- **Environment variable key validation (#96)**: Added strict regex validation (`^[A-Za-z_][A-Za-z0-9_]*$`) for environment variable keys across routes and services to prevent shell/env injection.
- **ProxyCommand and bastion safety (#97)**: Validated ProxyCommand template tokens and shell-quoted `%h` / `%p` substitutions to eliminate command injection through SSH proxy configurations.
- **Buffer caps against memory exhaustion (#99)**: Implemented maximum buffer size caps on exec stream accumulation and file read buffers with early truncation and clean teardown to prevent OOM.
- **Cross-origin and loopback enforcement (#110)**: Strengthened `isTrustedSettingsRequest` by rejecting untrusted origins and foreign hosts across all settings endpoints.

### Stability & Reliability
- **Config volatile unwrap (#89)**: Unwrapped incoming volatile boxes in plugin `apply()` entry point, preventing empty profiles and state loss on config reload.
- **AlertService profile lifecycle (#92)**: Integrated profile resolver and full lifecycle management into `AlertService` to properly start, update, and stop alert polling.
- **3-way mirror sync conflict resolution (#91)**: Added 3-way hash-based conflict detection comparing local, remote, and baseline states to prevent silent overwrites.
- **Remote filesystem path containment (#93)**: Confined all `remote_fs` operations strictly to workspace root with path traversal blocking.
- **Route path traversal defense (#94)**: Added strict path normalization and root containment checks across all HTTP filesystem routes.
- **SSH config include safety (#95)**: Restricted `Include` directives in SSH config parser to user directory boundaries to prevent arbitrary file reading.
- **Cache invalidation on write (#98)**: Ensured cache invalidation across file writes, deletes, and remote sync operations.
- **Terminal session lifecycle (#100)**: Hardened terminal cleanup and session tracking to prevent dangling sockets and connection leaks.
- **Honest vault permissions status (#102, #107)**: Resolved `$DSH_HOME` path correctly and reported honest owner-only file permissions (0600) instead of misleading encryption labels.
- **Secret masking in remote env tool (#103)**: Masked sensitive environment values (`••••••••`) during bulk reads while permitting targeted retrieval by specific key.
- **Clean module exports (#104)**: Cleaned up unused and circular exports across services.
- **Tool render shape contract (#105)**: Conformed tool render output strictly to `[{ type: "text", text }]` shape per DSH framework contract.
- **Supply chain protection in updater (#106)**: Preserved pnpm `minimumReleaseAge` supply chain guard during plugin auto-updates.
- **Canonical theme tokens in UI (#108)**: Replaced non-canonical theme variables in client UI with standard DSH design tokens and proper fallbacks.
- **Dead import elimination (#109)**: Removed unreferenced imports and dead variables across codebase.
- **Preflight cleanups (#116)**: Annotated stream and process cleanup catch statements to ensure clean preflight verification.

## 0.3.12

### Fixed
- **Peer gate on DSH 0.2.0-rc.1** (#58): DSH skips a profile bundle whose `peerDependencies` exclude the running version, so this plugin was absent from the profile with no error in the UI. Every `@deepseek-ai/dsh-*` peer now names both the 0.1.7-rc.2 and 0.2.0-rc.1 lines, because semver does not admit a prerelease of the next minor into a range that does not name it.

Notable changes to `@goodandready/dsh-remote-workspace`.

## 0.3.11

### Fixed & Enhanced
- **DSH 0.2.0-rc.1 volatile Config and configForms support**: Patched Schemastery prototype with volatile markers for Config leaves to prevent persistence race conditions; migrated client to configForms.whileServed(['dsh-remote-workspace'], ...) with backwards-compatible fallback. (Refs: #76)
- **Env and Diagnose routes signature fix**: Corrected /env/view and /env/save endpoints to call nvService.readEnv(profile, targetPath) and 
emoteFs.writeFile; updated /diagnose route to correctly supply the profile object. (Refs: #77)
- **PTY terminal session idle reaper**: Added background idle session sweeper to sweep abandoned PTY sessions and terminate dedicated SSH connections after 10 minutes with zero subscribers. (Refs: #78)
- **Tunnel socket cleanup and telemetry guard**: Added mutual stream/socket destruction on error or close and guarded single cleanup invocation to prevent telemetry counter drift. (Refs: #79)
- **Tar sync process and stream error handlers**: Added error listeners to local tar processes and streams in TarSyncService to prevent unhandled exceptions and dangling child processes. (Refs: #80)
- **Shell argument sanitization**: Hardened remote command invocations by strictly POSIX-quoting paths and coercing numeric parameters (ports, tail line limits) to integers. (Refs: #81)
- **Binary file integrity in mirror sync pull**: Switched remote file pulls to read raw binary buffers instead of utf-8 strings, eliminating checksum mismatch and binary corruption. (Refs: #82)
- **Filesystem watcher error handling and push lock**: Added error listener to s.watch against ENOSPC / OS errors and per-profile concurrency lock preventing overlapping pushes. (Refs: #83)
- **Poll gate and host projection leakage guard**: Wired tab visibility poll gate into client to pause background polling when tab is hidden; added verification tests for secret masking in host projections. (Refs: #84)

## 0.3.10

### Security & Fixed
- **Session-aware connection authentication**: all API routes are guarded by `authorizeRequest()` using DSH `connection.requestRejection(req)`, failing closed (503) if connection is unavailable and rejecting non-loopback clients with forged Origin/Sec-Fetch headers (403/401) before calling sensitive services. (Refs: #72)
- **Bounded body reader**: `readBody()` checks `Content-Length` upfront, enforces a 5 MiB ceiling, and immediately stops accumulating chunks and removes listeners upon cap violation with HTTP 413, preventing memory exhaustion and OOM. (Refs: #73)
- **Timer lifecycle cleanup**: `clearInterval(idleTimer)` added to plugin `dispose` cleanup, preventing lingering background interval timers on plugin reload. (Refs: #74)

## 0.3.9

### Added
- **ProxyCommand and ProxyJump**: a profile can dial through an OpenSSH proxy command or a chain of bastions. The first jump uses the connection pool. Later jumps use their own connections and close when the target closes.
- **SSH agent and keyboard sign-in**: authentication can use an agent socket, Pageant, or `SSH_AUTH_SOCK`. A keyboard-interactive prompt appears on the settings card and expires after 60 seconds.
- **SSH config import**: importing `~/.ssh/config` follows `Include` and reports skipped wildcard, Match, duplicate, and missing-include blocks.
- **Host groups and cluster commands**: hosts can be grouped by environment or tag and tested together. `remote_cluster` runs one command across the hosts that match an environment, tags, and aliases, with up to 8 workers by default.
- **Compact host table**: `remote_hosts` gives the model a markdown table. Passwords, keys, and proxy commands are omitted.
- **Idle sessions**: a pooled SSH connection closes after 30 minutes without use. A tunnel or a running command keeps its connection.
- **Command reconnect**: a command that loses the connection before any output is tried up to three times. Output that already started, a command timeout, and `idempotent: false` are not retried.
- **Dedicated terminal**: each terminal opens its own SSH connection and closes it with the session.
- **Terminal font**: `terminalFontFamily` changes the terminal face. Characters that could alter the stylesheet are rejected.
- **Quieter polling**: the settings card waits while the browser tab is hidden and does not overlap status requests.
- **Browser file transfer**: a file can be uploaded or downloaded with byte progress and cancel. The limit is 512MB. An upload replaces the remote file only after the temporary upload finishes.
- **Center workspace**: a sidebar button opens hosts, terminal, files, containers, tunnels, and cluster in the center column. Leaving for chat hides the column and keeps the terminal buffer.

## 0.3.8

### Fixed
- **Connection test payload**: the Test button posts the profile fields, so the route receives `host` and can open SSH. (Refs: #52)
- **Loopback-only plugin update**: `POST` update accepts a loopback same-origin request with the update header. A private-network address alone is not trusted. (Refs: #53)
- **Design contract stays internal**: `docs/design/DESIGN.md` is no longer included in the npm package or the public GitHub tree. (Refs: #54)
- **Visible action errors**: save, delete, activation, directory browse, and tunnel stop show the server error in an alert. (Refs: #55)
- **Connection badge**: the card header reads `/dsh-remote-workspace/state` and no longer shows a permanent Ready label. (Refs: #56)
- **Shared chevron**: the header uses `IconChevronDownOutline14` when the primitives package provides it. (Refs: #57)
- **Settings modules**: profile, sync, and tunnel cards are separate client modules. (Refs: #58)
- **Tarball ignore**: `.gitignore` matches `*.tgz` without surrounding spaces. (Refs: #59)
- **Localized plugin-list label**: the list title comes from the English and Chinese dictionaries. (Refs: #60)
- **Updater version**: the row shows the installed version from the status response, or "Version unknown". It no longer prints a hardcoded `0.3.1`. (Refs: #61)

## 0.3.7

### Fixed
- **Clean npm pack output**: Suppressed compilation progress to stderr in `scripts/build-client.mjs`, ensuring `npm pack --dry-run --json` parses cleanly without JSON syntax errors. (Refs: #28)
- **File browsing API contract**: Resolved `remoteFs.list` method mismatch in `/browse` endpoint to use `remoteFs.listDir`, added backwards-compatible `RemoteFsService.prototype.list` alias, returned both `entries` and `items` along with `currentPath`, and supported inline draft profiles from settings modals. (Refs: #24)
- **Terminal session argument passing**: Fixed `POST /terminal/create` to pass `{ cols, rows }` options object to `createTerminalSession`, added positional parameter fallback in `SshService`, and added active profile fallback. (Refs: #29)
- **Shell metacharacter sanitization in tar sync**: Implemented POSIX `shellQuote` escaping in `TarSyncService` for all `remoteDir` paths, preventing command injection in `tar` and `mkdir` execution, with non-empty input validation. (Refs: #26)
- **Binary data integrity in mirror sync**: Handled file synchronizations with raw `Buffer` streams instead of forced `utf8` strings, preventing binary corruption of assets (images, archives, compiled artifacts), and added `.dsh-sync-snapshot.json` to default ignore list. (Refs: #27)
- **Performance in mirror sync push**: Deduplicated redundant sequential `mkdir -p` SSH executions during `push` operations via parent directory tracking Set. (Refs: #30)
- **CSRF loopback protection**: Eliminated loopback bypass in `isTrustedSettingsRequest` by rejecting requests where `Sec-Fetch-Site !== 'same-origin'`, and validating `Origin` against request `Host`. (Refs: #25)
- **Authorization token validation**: Enforced strict comparison of incoming Bearer and cookie tokens against configured server auth token (`DSH_AUTH_TOKEN` / `DSH_TOKEN`), rejecting arbitrary tokens and substrings from untrusted sources. (Refs: #32)
- **GET endpoints source authorization & credential masking**: Enforced `isTrustedSettingsRequest` across 5 sensitive read endpoints (`/state`, `/health`, `/docker/list`, `/terminal/stream`, `/tunnels/telemetry`), and added fallback credential masking (`••••••••`) when vault service is not configured. (Refs: #31)

## 0.3.6

### Fixed
- **Object-root JSON Schema for all remote tools**: Wrapped all 9 tool registrations (`remote_exec`, `remote_fs`, `remote_sync`, `remote_tunnel`, `remote_docker`, `remote_service`, `remote_transfer`, `remote_diagnose`, `remote_env`) with canonical `defineTool()` from `@deepseek-ai/dsh-tools`. Parameters are now compiled into standard JSON Schema objects with root `type: "object"`, preventing rejection by OpenAI-compatible LLM providers (`schema must be a JSON Schema of 'type: "object"', got 'type: null'`). Output schema standardized with `additionalProperties: true`. (Refs: #33)

## 0.3.5

### Fixed
- **Settings reachable again on the plugin's own page**: the current DSH core
  (0.1.6-alpha.2) renders a plugin's configuration page only for entries registered
  in the plugin-list seat `plugins.item`. The view-aware card is now registered there
  (`id: 'dsh-remote-workspace'`, order 60, static label); the row seat and the legacy
  `settings.plugin.item` card stay as fallbacks. Sources edited in `src/client/entry.js`,
  `lib/client.js` regenerated.

## 0.3.4

### Fixed
- **Settings reachable again**: the card registered into `settings.plugin.item`, a
  slot the current DSH core (0.1.6-alpha.2) no longer renders, so the plugin's
  settings were unreachable. The surface now registers into the Plugins page row
  seat `plugins.row.config` first, keyed
  `@goodandready/dsh-remote-workspace#dsh-remote-workspace`
  (`rowConfigKey(package, rowId)`): the plugin's row gains a configure control whose
  page is the settings form (`view: 'page'`, open and without our card chrome — the
  host page draws the title, icon, crumb and padding) plus a one-line state for
  `view: 'summary'`. The legacy seat stays registered as a fallback for older cores.
- The change lives in `src/client/*` and the build prefix; `lib/client.js` is
  regenerated by `npm run build:client` (also run by `npm test`).

### Added
- This changelog.
