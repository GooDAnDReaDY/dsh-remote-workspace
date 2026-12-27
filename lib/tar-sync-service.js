import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { shellQuote } from './shell-quote.js';

export { shellQuote };

export class TarSyncService {
  /**
   * @param {import('./ssh-service.js').SshService} sshService
   */
  constructor(sshService) {
    this.sshService = sshService;
  }

  /**
   * Stream tar archive from Remote to Local directory
   * Remote runs: tar -czf - -C <remoteDir> .
   * Local receives stream and runs: tar -xzf - -C <localDir>
   */
  async pullTar(profile, remoteDir, localDir) {
    if (!profile) throw new Error('No profile provided');
    if (!remoteDir || typeof remoteDir !== 'string') throw new Error('remoteDir must be a non-empty string');
    fs.mkdirSync(localDir, { recursive: true });

    const client = await this.sshService.getConnection(profile);
    return new Promise((resolve, reject) => {
      const safeRemoteDir = shellQuote(remoteDir);
      const remoteCmd = `tar --exclude='.git' --exclude='node_modules' -czf - -C ${safeRemoteDir} .`;
      client.exec(remoteCmd, (err, stream) => {
        if (err) return reject(err);

        const localTar = spawn('tar', ['-xzf', '-', '-C', localDir]);
        let stderr = '';
        localTar.stderr.on('data', (d) => { stderr += d.toString(); });

        stream.pipe(localTar.stdin);

        localTar.on('close', (code) => {
          if (code !== 0) {
            try { stream.destroy(); } catch (_err) { if (_err) { /* best-effort */ } /* ignore best-effort stream cleanup */ }
            reject(new Error(`Local tar extraction failed (code ${code}): ${stderr}`));
          } else {
            resolve({ ok: true, direction: 'pull', remoteDir, localDir });
          }
        });

        localTar.on('error', (err) => {
          try { stream.destroy(); } catch (_err) { if (_err) { /* best-effort */ } /* ignore best-effort stream cleanup */ }
          reject(err);
        });

        stream.on('error', (err) => {
          try { localTar.kill('SIGTERM'); } catch (_err) { if (_err) { /* best-effort */ } /* ignore best-effort process termination */ }
          reject(err);
        });

        localTar.stdin.on('error', (err) => {
          try { stream.destroy(); } catch (_err) { if (_err) { /* best-effort */ } /* ignore best-effort stream cleanup */ }
          reject(err);
        });
      });
    });
  }

  /**
   * Stream tar archive from Local to Remote directory
   * Local runs: tar -czf - -C <localDir> .
   * Remote receives stream and runs: tar -xzf - -C <remoteDir>
   */
  async pushTar(profile, localDir, remoteDir) {
    if (!profile) throw new Error('No profile provided');
    if (!remoteDir || typeof remoteDir !== 'string') throw new Error('remoteDir must be a non-empty string');
    if (!fs.existsSync(localDir)) throw new Error(`Local dir does not exist: ${localDir}`);

    const safeRemoteDir = shellQuote(remoteDir);
    const client = await this.sshService.getConnection(profile);
    // Ensure remoteDir exists
    await this.sshService.exec(profile, `mkdir -p ${safeRemoteDir}`);

    return new Promise((resolve, reject) => {
      const remoteCmd = `tar -xzf - -C ${safeRemoteDir}`;
      client.exec(remoteCmd, (err, stream) => {
        if (err) return reject(err);

        const localTar = spawn('tar', ['--exclude=.git', '--exclude=node_modules', '-czf', '-', '-C', localDir, '.']);
        let remoteStderr = '';
        stream.stderr.on('data', (d) => { remoteStderr += d.toString(); });

        localTar.stdout.pipe(stream);

        stream.on('close', (code) => {
          if (code !== 0) {
            try { localTar.kill('SIGTERM'); } catch (_err) { if (_err) { /* best-effort */ } /* ignore best-effort process termination */ }
            reject(new Error(`Remote tar extraction failed (code ${code}): ${remoteStderr}`));
          } else {
            resolve({ ok: true, direction: 'push', localDir, remoteDir });
          }
        });

        stream.on('error', (err) => {
          try { localTar.kill('SIGTERM'); } catch (_err) { if (_err) { /* best-effort */ } /* ignore best-effort process termination */ }
          reject(err);
        });

        localTar.on('error', (err) => {
          try { stream.destroy(); } catch (_err) { if (_err) { /* best-effort */ } /* ignore best-effort stream cleanup */ }
          reject(err);
        });
      });
    });
  }
}
