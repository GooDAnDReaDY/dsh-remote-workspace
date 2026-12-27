import z from '@deepseek-ai/schemastery';
import { normalizeTerminalFont } from './terminal-font.js';
import { VaultService } from './vault-service.js';
import { SshService } from './ssh-service.js';
import { RemoteFsService } from './remote-fs-service.js';
import { MirrorSyncService } from './mirror-sync-service.js';
import { TunnelService } from './tunnel-service.js';
import { DockerService } from './docker-service.js';
import { HealthService } from './health-service.js';
import { WatcherService } from './watcher-service.js';
import { TarSyncService } from './tar-sync-service.js';
import { DiagnoseService } from './diagnose-service.js';
import { EnvService } from './env-service.js';
import { AlertService } from './alert-service.js';
import { GitService } from './git-service.js';
import { BootstrapService } from './bootstrap-service.js';
import { registerRemoteTools } from './tools.js';
import { registerApiRoutes } from './routes.js';

export const name = '@goodandready/dsh-remote-workspace';

const NS = 'dsh-remote-workspace';

export const inject = ['tools'];

// DSH SettingsForms describe only publishes fields marked volatile. Without them the
// namespace is omitted and the configuration page stays unavailable.
if (typeof z.prototype?.volatile !== 'function') {
  if (z.prototype) {
    z.prototype.volatile = function volatile() {
      if (this.meta && this.meta.volatile) return this;
      return typeof this.extra === 'function' ? this.extra('volatile', true) : this;
    };
  }
}

// Unwrap Volatile boxes before any caller reads a value. A volatile field holds a box
// rather than its value, and the Loader mutates those boxes in place.
export function plainConfig(value) {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map(plainConfig)
  if (typeof value.get === 'function') return plainConfig(value.get())
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plainConfig(v)]))
}

export const Config = z.object({
  profiles: z.array(z.object({
    id: z.string().default(''),
    name: z.string().default(''),
    host: z.string().default(''),
    port: z.number().default(22),
    username: z.string().default('root'),
    authType: z.string().default('key'),
    agentPath: z.string().default(''),
    privateKeyPath: z.string().default(''),
    privateKey: z.string().default(''),
    passphrase: z.string().default(''),
    password: z.string().default(''),
    remoteWorkspace: z.string().default(''),
    localMirrorPath: z.string().default(''),
    jumpHostId: z.string().default(''),
    jumpHosts: z.array(z.string()).default([]),
    proxyCommand: z.string().default(''),
    environment: z.string().default(''),
    tags: z.array(z.string()).default([]),
    location: z.string().default(''),
    description: z.string().default(''),
    bootstrapScript: z.string().default('')
  })).default([]).description('List of configured remote machines and workspaces.').volatile(),
  activeProfileId: z.string().default('').description('ID of active remote profile.').volatile(),
  autoSyncActive: z.boolean().default(false).description('Whether Live Auto-Sync watcher is enabled.').volatile(),
  alertMonitoringActive: z.boolean().default(false).description('Whether background anomaly alerts are monitored.').volatile(),
  terminalFontFamily: z.string().default('').description('CSS font family used by the terminal. Empty keeps the default monospace stack.').volatile(),
  showHeaderIndicator: z.boolean().default(true).description('Whether the connection indicator is shown in the chat session header.').volatile(),
  vaultRequireEncryption: z.boolean().default(false).description('Strict vault mode: reject plaintext secrets and fail closed when the external secret vault is unavailable.').volatile()
});

export function apply(ctx, config = {}) {
  const cfg = plainConfig(config || {});
  let settingsApi = null;
  let injectedSettingsService = null;
  let currentConfig = {
    profiles: Array.isArray(cfg.profiles) ? cfg.profiles : [],
    activeProfileId: cfg.activeProfileId || null,
    autoSyncActive: Boolean(cfg.autoSyncActive),
    alertMonitoringActive: Boolean(cfg.alertMonitoringActive),
    terminalFontFamily: typeof cfg.terminalFontFamily === 'string' ? cfg.terminalFontFamily : '',
    showHeaderIndicator: cfg.showHeaderIndicator !== undefined ? Boolean(cfg.showHeaderIndicator) : true,
    vaultRequireEncryption: cfg.vaultRequireEncryption === true
  };

  const vaultService = new VaultService(null, {
    cordisCtx: ctx,
    requireEncryption: currentConfig.vaultRequireEncryption === true,
    logger: ctx.logger
  });
  const sshService = new SshService(ctx, vaultService);
  const idleTimer = setInterval(() => sshService.sweepIdle(), 60 * 1000);
  idleTimer.unref?.();
  const remoteFs = new RemoteFsService(sshService);
  const mirrorSync = new MirrorSyncService(remoteFs, sshService);
  const tunnelService = new TunnelService(sshService);
  const dockerService = new DockerService(sshService);
  const healthService = new HealthService(sshService);
  const watcherService = new WatcherService();
  watcherService.setOnSync(({ profileId, syncRes }) => {
    remoteFs.invalidateCache(profileId);
    if (ctx && typeof ctx.emit === 'function') {
      ctx.emit('remote-workspace/sync', { profileId, syncRes });
    }
  });
  const tarSyncService = new TarSyncService(sshService);
  const diagnoseService = new DiagnoseService(sshService);
  const envService = new EnvService(remoteFs);
  const alertService = new AlertService(ctx, healthService, dockerService);
  const gitService = new GitService(sshService);
  const bootstrapService = new BootstrapService(sshService);

  // Migrate any existing plain passwords into vault upon start
  for (const p of currentConfig.profiles) {
    if (p.id && (p.password || p.privateKey || p.passphrase)) {
      if (p.password && p.password !== '••••••••') {
        vaultService.setProfileSecrets(p.id, { password: p.password });
        p.password = '';
      }
      if (p.privateKey && p.privateKey !== '••••••••') {
        vaultService.setProfileSecrets(p.id, { privateKey: p.privateKey });
        p.privateKey = '';
      }
      if (p.passphrase && p.passphrase !== '••••••••') {
        vaultService.setProfileSecrets(p.id, { passphrase: p.passphrase });
        p.passphrase = '';
      }
    }
  }

  const persistConfig = async (actionLabel) => {
    // 1. DSH settings / settingsForms service persistence (#147)
    const settingsSvc = injectedSettingsService;
    if (settingsSvc) {
      try {
        if (typeof settingsSvc.update === 'function') {
          // #163: profiles must survive restarts on DSH builds that expose
          // update() without register()/legacy replace. The snapshot carries
          // the schema-serialized config, so volatile leaves stay out.
          const snapshot = plainConfig(Config(currentConfig));
          await settingsSvc.update(NS, {
            showHeaderIndicator: currentConfig.showHeaderIndicator,
            terminalFontFamily: currentConfig.terminalFontFamily,
            activeProfileId: currentConfig.activeProfileId,
            autoSyncActive: currentConfig.autoSyncActive,
            alertMonitoringActive: currentConfig.alertMonitoringActive,
            profiles: snapshot.profiles
          });
        } else if (typeof settingsSvc.replace === 'function') {
          await settingsSvc.replace(NS, plainConfig(Config(currentConfig)));
        }
      } catch (err) {
        if (ctx.logger?.debug) {
          ctx.logger.debug(`[dsh-remote-workspace] settingsSvc persistence note: ${err.message}`);
        }
      }
    }

    // 2. Legacy settingsApi scope fallback
    if (settingsApi?.replace) {
      try {
        const snap = typeof settingsApi.getSnapshot === 'function' ? settingsApi.getSnapshot() : null;
        const expectedRevision = snap?.revision;
        if (expectedRevision !== undefined) {
          await settingsApi.replace(plainConfig(Config(currentConfig)), expectedRevision);
        } else {
          await settingsApi.replace(plainConfig(Config(currentConfig)));
        }
      } catch (err) {
        if (ctx.logger?.warn) {
          ctx.logger.warn(`[dsh-remote-workspace] Failed to persist config after ${actionLabel}: ${err.message}`);
        }
        throw new Error(`Failed to save configuration: ${err.message}`);
      }
    }
  };

  // Synchronize in-memory volatile config when external updates occur (#123)
  ctx.on('loader/volatile-update', () => {
    try {
      const fresh = plainConfig(Config(config));
      if (fresh && typeof fresh === 'object') {
        Object.assign(currentConfig, fresh);
      }
    } catch (err) {
      if (ctx.logger?.warn) {
        ctx.logger.warn(`[dsh-remote-workspace] Failed to synchronize volatile config: ${err.message}`);
      }
    }
  });



  let routeStatus = {
    registered: false,
    pending: true,
    error: null,
    timestamp: null
  };

  const store = {
    vault: vaultService,
    getRouteStatus() {
      return { ...routeStatus };
    },
    setRouteStatus(status) {
      routeStatus = { ...routeStatus, ...status, timestamp: Date.now() };
    },
    getRawProfiles() { return currentConfig.profiles || []; },
    getProfiles() {
      return (currentConfig.profiles || []).map((p) => vaultService.sanitizeProfile(p));
    },
    getProfile(id) {
      const p = (currentConfig.profiles || []).find((x) => x.id === id);
      return p ? vaultService.hydrateProfile(p) : undefined;
    },
    getActiveId() { return currentConfig.activeProfileId; },
    getActiveProfile() {
      const p = (currentConfig.profiles || []).find((x) => x.id === currentConfig.activeProfileId);
      return p ? vaultService.hydrateProfile(p) : undefined;
    },
    isAutoSyncEnabled() { return Boolean(currentConfig.autoSyncActive); },
    isAlertMonitoringEnabled() { return Boolean(currentConfig.alertMonitoringActive); },
    async setAlertMonitoringEnabled(enabled) {
      currentConfig.alertMonitoringActive = Boolean(enabled);
      if (enabled) alertService.start();
      else alertService.stop();
      await persistConfig('update');
    },
    getTerminalFont() { return currentConfig.terminalFontFamily || ''; },
    async setTerminalFont(fontFamily) {
      currentConfig.terminalFontFamily = normalizeTerminalFont(fontFamily);
      await persistConfig('terminal-font');
      return currentConfig.terminalFontFamily;
    },
    isHeaderIndicatorVisible() {
      return currentConfig.showHeaderIndicator !== false;
    },
    async setHeaderIndicatorVisible(visible) {
      currentConfig.showHeaderIndicator = Boolean(visible);
      await persistConfig('header-indicator');
      return currentConfig.showHeaderIndicator;
    },
    async setAutoSyncEnabled(enabled) {
      currentConfig.autoSyncActive = Boolean(enabled);
      const active = store.getActiveProfile();
      if (active) {
        if (enabled) watcherService.start(active, mirrorSync);
        else watcherService.stop(active.id);
      }
      await persistConfig('update');
    },
    async saveProfile(rawP) {
      const list = [...(currentConfig.profiles || [])];
      const p = { ...rawP };

      const secretsToUpdate = {};
      if (p.password !== undefined && p.password !== '••••••••') {
        secretsToUpdate.password = p.password;
      }
      if (p.privateKey !== undefined && p.privateKey !== '••••••••') {
        secretsToUpdate.privateKey = p.privateKey;
      }
      if (p.passphrase !== undefined && p.passphrase !== '••••••••') {
        secretsToUpdate.passphrase = p.passphrase;
      }
      if (Object.keys(secretsToUpdate).length > 0) {
        vaultService.setProfileSecrets(p.id, secretsToUpdate);
      }

      p.password = '';
      p.privateKey = '';
      p.passphrase = '';

      const idx = list.findIndex((x) => x.id === p.id);
      if (idx >= 0) list[idx] = { ...list[idx], ...p };
      else list.push(p);

      currentConfig.profiles = list;
      if (!currentConfig.activeProfileId && list.length === 1) {
        currentConfig.activeProfileId = p.id;
      }
      sshService.invalidate(p.id);
      await persistConfig('update');
    },
    async deleteProfile(id) {
      watcherService.stop(id);
      currentConfig.profiles = (currentConfig.profiles || []).filter((p) => p.id !== id);
      if (currentConfig.activeProfileId === id) {
        currentConfig.activeProfileId = currentConfig.profiles[0]?.id || null;
      }
      vaultService.deleteProfileSecrets(id);
      sshService.disconnect(id);
      await persistConfig('update');
    },
    async setActiveId(id) {
      currentConfig.activeProfileId = id;
      if (currentConfig.autoSyncActive) {
        watcherService.stopAll();
        const active = store.getActiveProfile();
        if (active) watcherService.start(active, mirrorSync);
      }
      await persistConfig('update');
    }
  };

  sshService.setJumpProfileResolver((jumpId) => store.getProfile(jumpId));
  sshService.setProfileResolver((id) => store.getProfile(id));

  const safeProfilesService = {
    list() {
      return (store.getProfiles() || []).map((p) => ({
        id: p.id,
        name: p.name || p.host,
        host: p.host,
        port: p.port || 22,
        username: p.username || 'root',
        authType: p.authType || 'key'
      }));
    },
    get(id) {
      return store.getProfile(id);
    },
    getActiveId() {
      return store.getActiveId();
    },
    getActive() {
      return store.getActiveProfile();
    }
  };

  alertService.setProfileResolver(() => store.getActiveProfile());

  // If autoSync was enabled on restart, resume watcher for active profile
  if (currentConfig.autoSyncActive && currentConfig.activeProfileId) {
    const active = store.getActiveProfile();
    if (active) watcherService.start(active, mirrorSync);
  }

  // If alert monitoring was enabled on restart, start alertService
  if (currentConfig.alertMonitoringActive) {
    alertService.start();
  }



  // Register settings namespace if settings service is available
  ctx.inject(['settings'], (sctx) => {
    const settingsService = sctx.get ? (sctx.get('settings') ?? sctx.settings) : sctx.settings;
    if (!settingsService) return;
    injectedSettingsService = settingsService;

    if (typeof settingsService.subscribe === 'function') {
      sctx.effect(() => {
        const off = settingsService.subscribe((raw) => {
          const plain = plainConfig(raw);
          if (plain) {
            const cfg = (typeof plain === 'object' && plain !== null && NS in plain) ? plain[NS] : plain;
            if (cfg && typeof cfg === 'object') {
              if (cfg.showHeaderIndicator !== undefined) {
                currentConfig.showHeaderIndicator = Boolean(cfg.showHeaderIndicator);
              }
              if (cfg.terminalFontFamily !== undefined) {
                currentConfig.terminalFontFamily = cfg.terminalFontFamily;
              }
              if (cfg.activeProfileId !== undefined) {
                currentConfig.activeProfileId = cfg.activeProfileId;
              }
              if (cfg.autoSyncActive !== undefined) {
                currentConfig.autoSyncActive = Boolean(cfg.autoSyncActive);
              }
              if (Array.isArray(cfg.profiles)) {
                currentConfig.profiles = cfg.profiles;
              }
            }
          }
        });
        return () => { try { off?.(); } catch (err) { ctx?.logger?.debug?.('[dsh-remote-workspace] settings unsubscribe failed: ' + (err?.message || err)); } };
      }, 'dsh-remote-workspace: injected settings subscription');
    }

    if (typeof settingsService.register === 'function') {
      const scope = settingsService.register(NS, Config, { base: cfg });
      settingsApi = scope;
      const snap = scope.get ? scope.get() : null;
      if (snap) {
        if (Array.isArray(snap.profiles)) currentConfig.profiles = snap.profiles;
        if (snap.activeProfileId !== undefined) currentConfig.activeProfileId = snap.activeProfileId;
        if (snap.autoSyncActive !== undefined) currentConfig.autoSyncActive = snap.autoSyncActive;
        if (snap.terminalFontFamily !== undefined) currentConfig.terminalFontFamily = snap.terminalFontFamily;
        if (snap.showHeaderIndicator !== undefined) currentConfig.showHeaderIndicator = Boolean(snap.showHeaderIndicator);
        if (snap.alertMonitoringActive !== undefined) {
          currentConfig.alertMonitoringActive = snap.alertMonitoringActive;
          if (snap.alertMonitoringActive) alertService.start();
          else alertService.stop();
        }
      }
    } else if (typeof settingsService.configure === 'function') {
      try {
        settingsService.configure({ auto: false }, ctx.fiber);
      } catch (err) { if (err) { /* best-effort */ } /* best-effort */ }
      settingsApi = {
        replace: async (newConfig) => {
          if (typeof settingsService.replace === 'function') {
            await settingsService.replace(NS, newConfig);
          }
        }
      };
    }
    sctx.effect(() => () => {
      settingsApi = null;
      injectedSettingsService = null;
    });
  });

  ctx.provide('remoteSsh');
  ctx.provide('remoteFs');
  ctx.provide('remoteSync');
  ctx.provide('remoteTunnel');
  ctx.provide('remoteVault');
  ctx.provide('remoteDocker');
  ctx.provide('remoteHealth');
  ctx.provide('remoteWatcher');
  ctx.provide('remoteTarSync');
  ctx.provide('remoteDiagnose');
  ctx.provide('remoteEnv');
  ctx.provide('remoteAlert');
  ctx.provide('remoteGit');
  ctx.provide('remoteBootstrap');
  ctx.remoteBootstrap = bootstrapService;
  ctx.provide('remoteProfiles');
  ctx.remoteProfiles = safeProfilesService;
  ctx.provide('remoteRoutes');
  ctx.remoteRoutes = {
    isRegistered() {
      return Boolean(store.getRouteStatus().registered);
    },
    getStatus() {
      return store.getRouteStatus();
    }
  };

  ctx.remoteSsh = sshService;
  ctx.remoteFs = remoteFs;
  ctx.remoteSync = mirrorSync;
  ctx.remoteTunnel = tunnelService;
  ctx.remoteVault = vaultService;
  ctx.remoteDocker = dockerService;
  ctx.remoteHealth = healthService;
  ctx.remoteWatcher = watcherService;
  ctx.remoteTarSync = tarSyncService;
  ctx.remoteDiagnose = diagnoseService;
  ctx.remoteEnv = envService;
  ctx.remoteAlert = alertService;
  ctx.remoteGit = gitService;

  // Tools registration
  registerRemoteTools(
    ctx,
    sshService,
    remoteFs,
    mirrorSync,
    tunnelService,
    () => store.getActiveProfile(),
    (id) => store.getProfile(id),
    dockerService,
    diagnoseService,
    envService,
    tarSyncService,
    () => store.getProfiles(),
    gitService,
    bootstrapService
  );

  // API Routes
  registerApiRoutes(
    ctx,
    sshService,
    remoteFs,
    mirrorSync,
    tunnelService,
    store,
    dockerService,
    healthService,
    watcherService,
    diagnoseService,
    envService,
    tarSyncService,
    alertService,
    gitService,
    bootstrapService
  );

  // Cleanup on unload
  ctx.on('dispose', () => {
    clearInterval(idleTimer);
    alertService.stop();
    watcherService.stopAll();
    tunnelService.stopAll();
    dockerService.stopAll();
    sshService.disconnectAll();
  });

  return store;
}
