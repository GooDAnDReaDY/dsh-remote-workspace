import { writeJson, readBody, authorizeRequest } from './helpers.js';

export function registerDockerRoutes(sctx, webServer, { dockerService, healthService, store }) {
  const handleHealth = async (req, res, peer) => {
    if (req.method !== 'GET') return writeJson(res, 405, { ok: false, error: 'GET only' });
    if (!authorizeRequest(sctx, req, res, peer)) return;
    try {
      const url = new URL(req.url, 'http://localhost');
      const profileId = url.searchParams.get('profileId');
      const profile = profileId ? store.getProfile(profileId) : store.getActiveProfile();
      if (!profile) {
        if (profileId) {
          return writeJson(res, 404, { ok: false, error: 'Profile not found' });
        }
        return writeJson(res, 200, {
          ok: true,
          status: 'idle',
          activeProfile: null,
          health: null,
          message: 'No active profile'
        });
      }

      try {
        const health = await healthService.getHealth(profile);
        writeJson(res, 200, {
          ok: true,
          status: 'connected',
          activeProfile: profile.name || profile.id,
          health
        });
      } catch (probeErr) {
        writeJson(res, 200, {
          ok: true,
          status: 'degraded',
          activeProfile: profile.name || profile.id,
          health: null,
          error: probeErr.message
        });
      }
    } catch (err) {
      writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
    }
  };

  // 21. GET /dsh-remote-workspace/health
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/health',
    handler: handleHealth
  }), 'dsh-remote-workspace: /health');

  // 21b. GET /api/dsh-remote-workspace/health
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/api/dsh-remote-workspace/health',
    handler: handleHealth
  }), 'dsh-remote-workspace: /api/health');

  // 22. GET /dsh-remote-workspace/docker/list
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/docker/list',
    handler: async (req, res, peer) => {
      if (req.method !== 'GET') return writeJson(res, 405, { ok: false, error: 'GET only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const url = new URL(req.url, 'http://localhost');
        const profileId = url.searchParams.get('profileId');
        const profile = profileId ? store.getProfile(profileId) : store.getActiveProfile();
        if (!profile) return writeJson(res, 404, { ok: false, error: 'No active profile' });

        const result = await dockerService.listContainers(profile, true);
        writeJson(res, 200, { ok: true, ...result });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /docker/list');

  // 23. POST /dsh-remote-workspace/docker/action
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/docker/action',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const { profileId, containerId, action } = await readBody(req);
        const profile = profileId ? store.getProfile(profileId) : store.getActiveProfile();
        if (!profile) return writeJson(res, 404, { ok: false, error: 'No active profile' });
        if (!containerId || !action) return writeJson(res, 400, { ok: false, error: 'containerId and action required' });

        const result = await dockerService.containerAction(profile, containerId, action);
        writeJson(res, 200, { ok: result.success, ...result });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /docker/action');

  // 24. POST /dsh-remote-workspace/docker/logs
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/docker/logs',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const { profileId, containerId, tail } = await readBody(req);
        const profile = profileId ? store.getProfile(profileId) : store.getActiveProfile();
        if (!profile) return writeJson(res, 404, { ok: false, error: 'No active profile' });
        if (!containerId) return writeJson(res, 400, { ok: false, error: 'containerId required' });

        const result = await dockerService.containerLogs(profile, containerId, tail || 100);
        writeJson(res, 200, { ok: result.success, ...result });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /docker/logs');

  // 25. GET /dsh-remote-workspace/docker/socket-status (#135)
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/docker/socket-status',
    handler: async (req, res, peer) => {
      if (req.method !== 'GET') return writeJson(res, 405, { ok: false, error: 'GET only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const url = new URL(req.url, 'http://localhost');
        const profileId = url.searchParams.get('profileId');
        const profile = profileId ? store.getProfile(profileId) : store.getActiveProfile();
        if (!profile) return writeJson(res, 404, { ok: false, error: 'No active profile' });

        const checkResult = await dockerService.checkDockerSocket(profile);
        const forwardStatus = dockerService.getSocketStatus(profile.id);

        writeJson(res, 200, {
          ok: true,
          profileId: profile.id,
          socket: checkResult,
          forward: forwardStatus
        });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /docker/socket-status');

  // 26. POST /dsh-remote-workspace/docker/forward-socket (#135)
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/docker/forward-socket',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const body = await readBody(req);
        const profileId = body && body.profileId;
        const profile = profileId ? store.getProfile(profileId) : store.getActiveProfile();
        if (!profile) return writeJson(res, 404, { ok: false, error: 'No active profile' });

        const result = await dockerService.forwardDockerSocket(profile, {
          remoteSocketPath: body.remoteSocketPath,
          localPort: body.localPort
        });

        writeJson(res, 200, { ok: true, ...result });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /docker/forward-socket');

  // 27. POST /dsh-remote-workspace/docker/stop-socket (#135)
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/docker/stop-socket',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'POST only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const body = await readBody(req);
        const profileId = (body && body.profileId) || (store.getActiveProfile() && store.getActiveProfile().id);
        if (!profileId) return writeJson(res, 404, { ok: false, error: 'Profile ID required' });

        const stopped = dockerService.stopSocketForward(profileId);
        writeJson(res, 200, { ok: true, stopped });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /docker/stop-socket');

  // 28. GET /dsh-remote-workspace/docker/socket-forwards (#135)
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/docker/socket-forwards',
    handler: async (req, res, peer) => {
      if (req.method !== 'GET') return writeJson(res, 405, { ok: false, error: 'GET only' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const forwards = dockerService.listActiveSocketForwards();
        writeJson(res, 200, { ok: true, forwards });
      } catch (err) {
        writeJson(res, err.statusCode || (err.name === 'SyntaxError' ? 400 : 500), { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace: /docker/socket-forwards');
}
