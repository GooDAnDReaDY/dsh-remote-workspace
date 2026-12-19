import os from 'node:os';
import path from 'node:path';
import { isWithinDir } from '../ssh-config-parser.js';
import { validateProxyCommandTemplate } from '../proxy-command.js';
import { writeJson, readBody, authorizeRequest } from './helpers.js';
import { SshConfigParser } from '../ssh-config-parser.js';
import { testProfileGroup } from '../profile-groups.js';
import { filterClusterProfiles, runCluster } from '../cluster-service.js';

function maskProfile(p) {
  if (!p || typeof p !== 'object') return p;
  const masked = { ...p };
  if (masked.password) masked.password = '••••••••';
  if (masked.privateKey) masked.privateKey = '••••••••';
  if (masked.passphrase) masked.passphrase = '••••••••';
  return masked;
}

export function registerProfileRoutes(sctx, webServer, { store, sshService, alertService, tunnelService }) {
  // 1. GET /dsh-remote-workspace/state
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/state',
    handler: async (req, res, peer) => {
      if (req.method !== 'GET') return writeJson(res, 405, { ok: false, error: 'GET only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const profiles = store.getProfiles();
        const activeId = store.getActiveId() || (profiles[0]?.id || '');
        const tunnels = tunnelService.listActiveTunnels();
        const autoSync = store.isAutoSyncEnabled ? store.isAutoSyncEnabled() : false;
        const alerts = alertService ? alertService.getAlerts() : [];
        const authPrompts = sshService.listKeyboardPrompts ? sshService.listKeyboardPrompts() : [];
        const sanitized = profiles.map((p) => (store.vault ? store.vault.sanitizeProfile(p) : maskProfile(p)));
        const terminalFontFamily = store.getTerminalFont ? store.getTerminalFont() : '';
        const showHeaderIndicator = store.isHeaderIndicatorVisible ? store.isHeaderIndicatorVisible() : true;
        const routeStatus = store.getRouteStatus ? store.getRouteStatus() : { registered: true, pending: false, error: null };
        writeJson(res, 200, { ok: true, activeId, profiles: sanitized, tunnels, autoSync, alerts, authPrompts, terminalFontFamily, showHeaderIndicator, routeStatus });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /state');

  // 1b. POST /dsh-remote-workspace/settings/header-indicator (#144)
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/settings/header-indicator',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const body = await readBody(req);
        if (typeof body.visible !== 'boolean') {
          return writeJson(res, 400, { ok: false, error: 'visible (boolean) is required' });
        }
        await store.setHeaderIndicatorVisible(body.visible);
        writeJson(res, 200, { ok: true, showHeaderIndicator: store.isHeaderIndicatorVisible() });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /settings/header-indicator');

  // 2. POST /dsh-remote-workspace/profiles/save
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/profiles/save',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const profile = await readBody(req);
        if (!profile.id || !profile.host) {
          return writeJson(res, 400, { ok: false, error: 'ID and Host are required' });
        }
        if (profile.proxyCommand) {
          validateProxyCommandTemplate(profile.proxyCommand);
        }
        sshService.invalidate(profile.id);
        await store.saveProfile(profile);
        const sanitized = store.vault ? store.vault.sanitizeProfile(profile) : maskProfile(profile);
        writeJson(res, 200, { ok: true, profile: sanitized });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /profiles/save');

  // 3. POST /dsh-remote-workspace/profiles/delete
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/profiles/delete',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const { id } = await readBody(req);
        if (!id) return writeJson(res, 400, { ok: false, error: 'ID is required' });
        sshService.disconnect(id);
        await store.deleteProfile(id);
        writeJson(res, 200, { ok: true });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /profiles/delete');

  // 4. POST /dsh-remote-workspace/profiles/active
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/profiles/active',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const { id } = await readBody(req);
        if (!id) return writeJson(res, 400, { ok: false, error: 'ID is required' });
        await store.setActiveId(id);
        writeJson(res, 200, { ok: true, activeId: id });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /profiles/active');

  // 5. POST /dsh-remote-workspace/profiles/import-ssh-config
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/profiles/import-ssh-config',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const body = await readBody(req);
        const content = typeof body.content === 'string' && body.content.trim()
          ? body.content
          : SshConfigParser.readDefaultConfig();
        if (!content) return writeJson(res, 400, { ok: false, error: 'SSH config content is required' });
        const sshDir = path.join(os.homedir(), '.ssh');
        const allowedRoot = sshDir;
        const baseDir = (body.baseDir && isWithinDir(body.baseDir, allowedRoot))
          ? path.resolve(body.baseDir)
          : sshDir;
        const report = SshConfigParser.parseReport(content, { baseDir, allowedRoot });
        for (const p of report.profiles) {
          await store.saveProfile(p);
        }
        writeJson(res, 200, {
          ok: true,
          count: report.profiles.length,
          profiles: report.profiles,
          skipped: report.skipped
        });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /profiles/import-ssh-config');


  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/auth/keyboard',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const body = await readBody(req);
        const answers = Array.isArray(body.answers) ? body.answers.slice(0, 20).map((item) => String(item ?? '').slice(0, 256)) : [];
        const accepted = sshService.submitKeyboardPrompt(body.id || '', answers);
        if (!accepted) return writeJson(res, 404, { ok: false, error: 'No authentication prompt is waiting' });
        writeJson(res, 200, { ok: true });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /auth/keyboard');


  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/profiles/test-group',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const body = await readBody(req);
        const ids = Array.isArray(body.ids) ? body.ids.map((item) => String(item)) : [];
        const selected = ids.map((id) => store.getProfile(id)).filter(Boolean);
        const results = await testProfileGroup(selected, (profile) => sshService.testConnection(profile));
        writeJson(res, 200, { ok: true, results });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /profiles/test-group');


  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/cluster',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const body = await readBody(req);
        if (!body.command || typeof body.command !== 'string') return writeJson(res, 400, { ok: false, error: 'Command is required' });
        const selected = filterClusterProfiles(store.getProfiles(), {
          environment: body.environment,
          tags: Array.isArray(body.tags) ? body.tags : [],
          aliases: Array.isArray(body.aliases) ? body.aliases : []
        });
        const results = await runCluster(selected, body.command, {
          maxWorkers: body.maxWorkers,
          exec: (profile, command) => sshService.exec(profile, command, { timeout: 60, cleanAnsi: true })
        });
        writeJson(res, 200, { ok: true, results });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /cluster');

  // 6. POST /dsh-remote-workspace/test
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/test',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const profile = await readBody(req);
        if (!profile.host) return writeJson(res, 400, { ok: false, error: 'Host is required' });

        const existing = store.getProfile(profile.id);
        const effectiveProfile = {
          ...profile,
          password: profile.password && profile.password !== '••••••••'
            ? profile.password
            : (existing?.password || ''),
          privateKey: profile.privateKey && profile.privateKey !== '••••••••'
            ? profile.privateKey
            : (existing?.privateKey || ''),
          passphrase: profile.passphrase && profile.passphrase !== '••••••••'
            ? profile.passphrase
            : (existing?.passphrase || '')
        };

        const result = await sshService.testConnection(effectiveProfile);
        const latencyMs = result.latency !== undefined ? result.latency : (result.latencyMs ?? 0);
        const remoteOs = result.os !== undefined ? result.os : (result.remoteOs ?? 'Linux/Unix');
        writeJson(res, 200, { ok: true, latency: latencyMs, latencyMs, os: remoteOs, remoteOs });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 502), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /test');
}
