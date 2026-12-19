import { writeJson, readBody, authorizeRequest, validateRemotePath } from './helpers.js';

export function isEnvFileName(baseName) {
  if (typeof baseName !== 'string' || !baseName) return false;
  return baseName === '.env' || baseName.startsWith('.env.') || baseName.endsWith('.env');
}

export function registerEnvRoutes(sctx, webServer, { envService, diagnoseService, sshService, store, remoteFs }) {
  // 10. POST /dsh-remote-workspace/env/view
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/env/view',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'Method Not Allowed' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const { profileId, remotePath } = await readBody(req);
        const profile = store.getProfile(profileId);
        if (!profile) return writeJson(res, 404, { ok: false, error: 'Profile not found' });
        const defaultPath = profile.remoteWorkspace ? `${profile.remoteWorkspace.replace(/\/+$/, '')}/.env` : '.env';
        const targetPath = validateRemotePath(remotePath || defaultPath);
        const result = await envService.readEnv(profile, targetPath);
        writeJson(res, 200, { ok: true, ...result });
      } catch (err) {
        const status = err.statusCode || err.status || 500;
        writeJson(res, status, { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace:route:env-view');

  // 11. POST /dsh-remote-workspace/env/save
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/env/save',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'Method Not Allowed' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const { profileId, remotePath, content, key, value } = await readBody(req);
        const profile = store.getProfile(profileId);
        if (!profile) return writeJson(res, 404, { ok: false, error: 'Profile not found' });
        const defaultPath = profile.remoteWorkspace ? `${profile.remoteWorkspace.replace(/\/+$/, '')}/.env` : '.env';
        const targetPath = validateRemotePath(remotePath || defaultPath);
        const baseName = targetPath.split('/').pop();
        if (!isEnvFileName(baseName)) {
          return writeJson(res, 400, { ok: false, error: 'Target path must be an environment file' });
        }
        let result;
        if (key) {
          result = await envService.setEnvVar(profile, targetPath, key, value || '');
        } else if (content !== undefined) {
          if (typeof content !== 'string' && !Buffer.isBuffer(content)) {
            return writeJson(res, 400, { ok: false, error: 'Content must be a string or buffer' });
          }
          if (remoteFs && typeof remoteFs.writeFile === 'function') {
            await remoteFs.writeFile(profile, targetPath, content);
          }
          result = { filePath: targetPath, updated: true };
        } else {
          return writeJson(res, 400, { ok: false, error: 'Either key or content must be provided' });
        }
        writeJson(res, 200, { ok: true, ...result });
      } catch (err) {
        const status = err.statusCode || err.status || 500;
        writeJson(res, status, { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace:route:env-save');

  // 12. POST /dsh-remote-workspace/diagnose
  sctx.effect(() => webServer.register({
    kind: 'exact',
    path: '/dsh-remote-workspace/diagnose',
    handler: async (req, res, peer) => {
      if (req.method !== 'POST') return writeJson(res, 405, { ok: false, error: 'Method Not Allowed' });
      if (!authorizeRequest(sctx, req, res, peer)) return;
      try {
        const { profileId, category, target } = await readBody(req);
        const profile = store.getProfile(profileId);
        if (!profile) return writeJson(res, 404, { ok: false, error: 'Profile not found' });
        const result = await diagnoseService.diagnose(profile, category, target);
        writeJson(res, 200, { ok: true, ...result });
      } catch (err) {
        const status = err.statusCode || err.status || 500;
        writeJson(res, status, { ok: false, error: err.message });
      }
    }
  }), 'dsh-remote-workspace:route:diagnose');
}
