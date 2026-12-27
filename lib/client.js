// Remote Workspace Settings Card (settings.plugin.item) & Session Utility Chip.
window.__ModuleLoader__.load({
  id: '@goodandready/dsh-remote-workspace',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    const React = require('react')

    const NS = 'dsh-remote-workspace'
    // Plugins page row seat (DSH 0.1.6-alpha.2): key = '<package name>#<row id>'.
    const ROW_ID = 'dsh-remote-workspace'
    const ROW_CONFIG_KEY = '@goodandready/dsh-remote-workspace#' + ROW_ID

function shouldPoll({ hidden = false, inFlight = false } = {}) {
  if (hidden) return false;
  if (inFlight) return false;
  return true;
}

function normalizeTags(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
}

function bucket(map, key, profile) {
  const name = key || 'ungrouped';
  if (!map.has(name)) map.set(name, []);
  map.get(name).push(profile);
}

function groupProfiles(profiles, mode) {
  const list = Array.isArray(profiles) ? profiles : [];
  if (mode === 'environment') {
    const map = new Map();
    for (const profile of list) bucket(map, String(profile.environment || '').trim(), profile);
    return [...map.entries()].map(([key, items]) => ({ key, items }));
  }
  if (mode === 'tag') {
    const map = new Map();
    for (const profile of list) {
      const tags = normalizeTags(profile.tags);
      if (!tags.length) bucket(map, '', profile);
      else for (const tag of tags) bucket(map, tag, profile);
    }
    return [...map.entries()].map(([key, items]) => ({ key, items }));
  }
  return [{ key: 'all', items: list }];
}

async function testProfileGroup(profiles, testOne) {
  const results = [];
  const queue = [...(profiles || [])];
  const workers = Array.from({ length: Math.min(4, Math.max(queue.length, 1)) }, async () => {
    while (queue.length) {
      const profile = queue.shift();
      if (!profile) return;
      const started = Date.now();
      try {
        const result = await testOne(profile);
        results.push({
          id: profile.id,
          name: profile.name || profile.host,
          ok: true,
          latencyMs: result.latencyMs ?? result.latency ?? (Date.now() - started)
        });
      } catch (err) {
        results.push({
          id: profile.id,
          name: profile.name || profile.host,
          ok: false,
          error: err && err.message ? err.message : 'Connection failed'
        });
      }
    }
  });
  if (!queue.length) return results;
  await Promise.all(workers);
  return results;
}

    function ensureCss() {
      if (typeof document === 'undefined') return
      if (document.getElementById('drw-clinebot-full-css')) return
      const style = document.createElement('style')
      style.id = 'drw-clinebot-full-css'
      style.dataset.dshPlugin = NS
      style.textContent = `
.drw-page{display:flex;flex-direction:column;gap:18px;padding:6px 0 24px;max-width:960px}
.drw-header{display:flex;flex-direction:column;gap:8px;padding-bottom:14px;border-bottom:1px solid var(--dsw-alias-border-l2)}
.drw-header-top{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
.drw-page-title{font-size:20px;font-weight:700;color:var(--dsw-alias-label-primary);display:flex;align-items:center;gap:10px}
.drw-page-sub{font-size:13px;color:var(--dsw-alias-label-secondary);line-height:1.5}
.drw-header-badges{display:flex;flex-wrap:wrap;gap:8px;align-items:center}

.drw-card{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:12px;padding:16px 18px;display:flex;flex-direction:column;gap:14px;list-style:none}
.drw-card-title{font-size:15px;font-weight:600;color:var(--dsw-alias-label-primary);display:flex;align-items:center;justify-content:space-between}
.drw-card-desc{font-size:13px;color:var(--dsw-alias-label-secondary);margin-top:-6px;line-height:1.4}

.drw-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.drw-grid-2{display:grid;grid-template-columns:repeat(auto-fit, minmax(280px, 1fr));gap:12px}
.drw-grid-4{display:grid;grid-template-columns:repeat(auto-fit, minmax(190px, 1fr));gap:10px}

.drw-badge{font-size:11px;padding:3px 9px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);display:inline-flex;align-items:center;gap:5px;font-weight:500;font-family:monospace}
.drw-badge-ok{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary);background:var(--dsw-alias-state-success-secondary, var(--dsw-alias-bg-layer-2))}
.drw-badge-warn{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-state-warn-secondary, var(--dsw-alias-bg-layer-2))}
.drw-badge-err{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-state-error-secondary, var(--dsw-alias-bg-layer-2))}

.drw-input{height:34px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:8px;padding:0 10px;font-size:13px;width:100%;box-sizing:border-box}
.drw-input:focus{outline:none;border-color:var(--dsw-alias-brand-primary, var(--dsw-alias-border-brand))}
.drw-label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary);margin-bottom:2px}
.drw-hint{font-size:11px;color:var(--dsw-alias-label-dimmed, var(--dsw-alias-label-secondary));line-height:1.3}
.drw-field{display:flex;flex-direction:column;gap:3px;flex:1;min-width:180px}

.drw-btn{appearance:none;font:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:6px 12px;font-size:13px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:all .15s ease}
.drw-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2));border-color:var(--dsw-alias-label-dimmed, var(--dsw-alias-border-l2))}
.drw-btn:disabled{opacity:0.6;cursor:not-allowed}
.drw-btn-primary{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-3);border-color:transparent}
.drw-btn-primary:hover:not(:disabled){opacity:0.9}
.drw-btn-danger{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-secondary, var(--dsw-alias-border-l2))}
.drw-btn-danger:hover:not(:disabled){background:var(--dsw-alias-state-error-secondary, var(--dsw-alias-bg-layer-2));border-color:var(--dsw-alias-state-error-secondary, var(--dsw-alias-border-l2))}

.drw-segmented{display:inline-flex;border-radius:8px;padding:2px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);gap:2px}
.drw-segmented-item{appearance:none;border:none;background:none;cursor:pointer;padding:5px 12px;font-size:12px;font-weight:500;border-radius:6px;color:var(--dsw-alias-label-secondary);transition:all .15s ease}
.drw-segmented-item-active{background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2);font-weight:600}

.drw-table{width:100%;border-collapse:collapse;margin-top:4px}
.drw-table th{text-align:left;font-size:12px;color:var(--dsw-alias-label-secondary);padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l2);font-weight:600}
.drw-table td{padding:9px 10px;border-bottom:1px solid var(--dsw-alias-border-l2);font-size:13px;color:var(--dsw-alias-label-primary)}
.drw-table tr:hover{background:var(--dsw-alias-bg-layer-2)}

.drw-stat-box{padding:10px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);display:flex;flex-direction:column;gap:3px}
.drw-stat-val{font-size:14px;font-weight:700;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.drw-stat-lbl{font-size:11px;color:var(--dsw-alias-label-secondary)}
.drw-preview{padding:10px 12px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);font-family:monospace;font-size:12px;white-space:pre-wrap;word-break:break-all;border:1px solid var(--dsw-alias-border-l2);line-height:1.4}

.drw-browser-modal{border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-2);padding:12px;display:flex;flex-direction:column;gap:8px;max-height:280px}
.drw-browser-list{overflow-y:auto;display:flex;flex-direction:column;gap:2px;max-height:190px;padding-right:4px}
.drw-browser-item{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;cursor:pointer;font-size:13px;font-family:monospace}
.drw-browser-item:hover{background:var(--dsw-alias-bg-layer-3)}

.drw-tabs{display:flex;gap:6px;border-bottom:1px solid var(--dsw-alias-border-l2);padding-bottom:10px;margin-bottom:14px;overflow-x:auto}
.drw-tab-btn{appearance:none;border:1px solid transparent;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);padding:6px 14px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:all .15s ease}
.drw-tab-btn:hover{background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary)}
.drw-tab-btn.active{background:var(--dsw-alias-bg-layer-3);border-color:var(--dsw-alias-brand-primary, var(--dsw-alias-border-brand));color:var(--dsw-alias-brand-primary)}

.drw-term-window{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:10px;display:flex;flex-direction:column;height:340px;overflow:hidden;box-shadow:0 4px 14px var(--dsw-alias-border-l1)}
.drw-term-header{background:var(--dsw-alias-bg-layer-2);padding:6px 12px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--dsw-alias-border-l2);font-size:12px;color:var(--dsw-alias-label-secondary);font-family:var(--drw-terminal-font,monospace)}
.drw-term-body{flex:1;padding:10px 12px;overflow-y:auto;font-family:var(--drw-terminal-font,ui-monospace,SFMono-Regular,Consolas,monospace);font-size:12.5px;line-height:1.45;color:var(--dsw-alias-label-primary);white-space:pre-wrap;word-break:break-all}
.drw-term-footer{display:flex;background:var(--dsw-alias-bg-layer-2);border-top:1px solid var(--dsw-alias-border-l2);padding:6px}
.drw-term-input{flex:1;background:transparent;border:none;color:var(--dsw-alias-link, var(--dsw-alias-label-primary));font-family:var(--drw-terminal-font,monospace);font-size:13px;padding:4px 8px;outline:none}

.drw-explorer-box{border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-2);padding:12px;display:flex;flex-direction:column;gap:10px}
.drw-explorer-nav{display:flex;align-items:center;gap:8px;font-family:monospace;font-size:12px;background:var(--dsw-alias-bg-layer-1);padding:6px 10px;border-radius:6px;border:1px solid var(--dsw-alias-border-l2)}
.drw-file-list{display:flex;flex-direction:column;gap:3px;max-height:260px;overflow-y:auto}
.drw-file-row{display:flex;align-items:center;justify-content:space-between;padding:6px 10px;border-radius:6px;cursor:pointer;font-size:13px;font-family:monospace;transition:background .1s ease}
.drw-file-row:hover{background:var(--dsw-alias-bg-layer-3)}
.drw-file-meta{display:flex;align-items:center;gap:12px;color:var(--dsw-alias-label-secondary);font-size:11.5px}

.drw-modal-overlay{position:fixed;inset:0;background:var(--dsw-alias-bg-mask-1, var(--dsw-alias-bg-layer-1));z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px}
.drw-modal-dialog{background:var(--dsw-alias-bg-layer-3);border:1px solid var(--dsw-alias-border-l2);border-radius:12px;width:100%;max-width:800px;max-height:85vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 12px 32px var(--dsw-alias-border-l1)}
.drw-modal-hdr{padding:12px 16px;border-bottom:1px solid var(--dsw-alias-border-l2);display:flex;align-items:center;justify-content:space-between;font-weight:600}
.drw-modal-body{flex:1;padding:12px 16px;overflow-y:auto}

.drw-health-bar{display:grid;grid-template-columns:repeat(auto-fit, minmax(130px, 1fr));gap:8px;padding:8px 12px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;font-size:11.5px;font-family:monospace}
.drw-health-item{display:flex;flex-direction:column;gap:2px}
.drw-progress{height:6px;background:var(--dsw-alias-bg-layer-1);border-radius:3px;overflow:hidden}
.drw-progress-fill{height:100%;border-radius:3px;transition:width .2s ease}

.drw-container-row{display:grid;grid-template-columns:2fr 2fr 1.5fr 1.5fr auto;align-items:center;gap:10px;padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l2);font-size:12.5px;font-family:monospace}
.drw-container-row:hover{background:var(--dsw-alias-bg-layer-3)}

.drw-env-table{width:100%;border-collapse:collapse}
.drw-env-row{display:grid;grid-template-columns:220px 1fr 90px;gap:8px;padding:6px 0;align-items:center;border-bottom:1px solid var(--dsw-alias-border-l2)}
.drw-alert-badge{padding:4px 8px;border-radius:6px;font-size:11px;font-family:monospace;display:flex;align-items:center;gap:6px}
.drw-alert-critical{background:var(--dsw-alias-state-error-secondary, var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-error-primary);border:1px solid var(--dsw-alias-state-error-secondary, var(--dsw-alias-border-l2))}

.drw-split-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (max-width:900px){.drw-split-grid{grid-template-columns:1fr}}
.drw-diff-container{display:flex;flex-direction:column;gap:2px;font-family:monospace;font-size:12px;max-height:480px;overflow-y:auto;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:8px}
.drw-diff-row{display:grid;grid-template-columns:36px 1fr 36px 1fr;gap:8px;padding:2px 6px;border-bottom:1px solid var(--dsw-alias-border-l1);align-items:center}
.drw-diff-num{opacity:0.4;text-align:right;user-select:none}
.drw-diff-text{white-space:pre-wrap;word-break:break-all}
.drw-diff-row.diff-added{background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent);color:var(--dsw-alias-state-success-primary)}
.drw-diff-row.diff-removed{background:color-mix(in srgb, var(--dsw-alias-state-danger-primary) 12%, transparent);color:var(--dsw-alias-state-danger-primary)}
.drw-diff-row.diff-modified{background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent);color:var(--dsw-alias-state-warn-primary)}

.drw-alert-warning{background:var(--dsw-alias-state-warn-secondary, var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-warn-primary);border:1px solid var(--dsw-alias-state-warn-secondary, var(--dsw-alias-border-l2))}


.drw-ws{min-height:100%;box-sizing:border-box;color:var(--dsw-alias-label-primary)}
.drw-ws-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:12px 16px;position:sticky;top:0;background:var(--dsw-alias-bg-base, var(--dsw-alias-bg-surface));z-index:2}
.drw-ws-panel{padding:0 16px 24px}
.drw-ws-panel[hidden]{display:none!important}
[data-pane=conversation],[class*=centerCol]{position:relative!important}
[data-drw-view]{display:none;position:absolute;inset:0;z-index:60;overflow:auto;background:var(--dsw-alias-bg-base, var(--dsw-alias-bg-surface))}
html[data-drw-active] [data-drw-view]{display:block!important}
html[data-drw-active] [data-pane=conversation] > *:not([data-drw-view]),html[data-drw-active] [class*=centerCol] > *:not([data-drw-view]){display:none!important}
.drw-entry-clone{display:none!important}
.drw-nav-entry{position:relative;display:flex;border-radius:var(--dsw-radius-md, 12px);box-sizing:border-box}
.drw-nav-row{display:flex;align-items:center;gap:var(--dsh-sidebar-label-gap, 8px);width:100%;min-height:32px;margin:0;padding:5px 10px;box-sizing:border-box;border:none;border-radius:var(--dsw-radius-md, 12px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px;cursor:pointer;text-align:left;transition:background-color .15s ease}
.drw-nav-row:hover,.drw-nav-entry:hover{background-color:var(--dsw-alias-interactive-bg-hover)}
.drw-nav-entry.panelEntryActive,.drw-nav-entry[data-active="true"],.drw-nav-row[aria-current="page"]{background-color:var(--dsw-alias-interactive-bg-hover)}
.drw-nav-glyph{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px}
.drw-nav-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;line-height:22px}
:global([data-sidebar-collapsed="true"]) .drw-nav-title,[data-sidebar-collapsed] .drw-nav-title,[class*="collapsed"] .drw-nav-title{display:none!important}
:global([data-sidebar-collapsed="true"]) .drw-nav-entry,[data-sidebar-collapsed] .drw-nav-entry,[class*="collapsed"] .drw-nav-entry{justify-content:center}
:global([data-sidebar-collapsed="true"]) .drw-nav-row,[data-sidebar-collapsed] .drw-nav-row,[class*="collapsed"] .drw-nav-row{width:36px;height:36px;padding:0;justify-content:center}

      `
      document.head.appendChild(style)
    }

    const en = {
      title: 'Remote Workspace',
      navLabel: 'Remote',
      wsBack: 'Back',
      wsHosts: 'Hosts',
      wsTerminal: 'Terminal',
      wsFiles: 'Files',
      wsDocker: 'Containers',
      wsTunnels: 'Tunnels',
      wsCluster: 'Cluster',
      subtitle: 'Native SSH connections, SFTP file access, 3-way mirror sync, and port forwarding tunnels.',
      status: 'Ready',
      actionFailed: 'The request failed.',
      versionUnknown: 'Version unknown',
      updaterTitle: 'Plugin update',
      currentVersion: 'Installed version',
      latestVersion: 'Latest on npm',
      checkUpdate: 'Check for updates',
      checking: 'Checking...',
      updateNow: 'Update now',
      updating: 'Updating...',
      upToDate: 'Up to date',
      updateAvailable: 'Update available',
      restartRequired: 'The update is installed. Restart DSH to use it.',
      updateFailed: 'Update failed',
      statusLoading: 'Checking connection',
      statusEmpty: 'No active host',
      statusReady: 'Host ready',
      statusError: 'Status unavailable',

      tabProfiles: '🖥️ Host Profiles',

      tabContainers: '🐳 Containers',

      tabEnv: '🗃️ .env Manager',
      btnImportSsh: 'Import ~/.ssh/config',
      importAdded: 'Imported {count} hosts.',
      skipWildcard: 'pattern is not a single host',
      skipMatch: 'Match blocks are not imported',
      skipDuplicate: 'already imported',
      skipMissing: 'included file was not found',
      envTitle: 'Remote Environment Variables (.env)',
      envKey: 'Key',
      envVal: 'Value',
      envSaveVar: 'Save',
      envShowVal: 'Show',
      envHideVal: 'Hide',
      tarSyncFast: '🚀 Fast Tarball Stream',
      diagnoseTitle: 'Quick Diagnostics',
      diagnosePorts: 'Open Ports',
      diagnoseOom: 'OOM Killer Check',
      diagnoseDisk: 'Disk Usage',
      alertLabel: 'Alerts ({count})',

      containersTitle: 'Remote Docker / Podman Engine',
      containerName: 'Container',
      containerImage: 'Image',
      containerStatus: 'Status',
      containerPorts: 'Ports',
      btnLogs: 'Logs',
      btnRestart: 'Restart',
      btnStop: 'Stop',
      noContainers: 'No active containers found or Docker daemon not running.',
      healthCpu: 'CPU: {val}%',
      healthMem: 'RAM: {val}% ({used}/{total} MB)',
      healthDisk: 'Disk: {val}%',
      healthUptime: 'Up: {val}',
      autoSyncTitle: 'Live Auto-Sync on Save',
      autoSyncDesc: 'Automatically push modified files to remote workspace on local save.',
      btnTransfer: 'Copy to Host...',
      transferTitle: 'Server-to-Server Direct Transfer',
      transferDestHost: 'Destination Server',
      transferDestPath: 'Destination File Path',
      transferBtnExec: 'Transfer Directly',
      transferSuccess: 'Successfully transferred {bytes} bytes to {host}:{path}',
      fJumpHost: 'Jump Host (Bastion)',
      fJumpHostNone: 'Direct Connection (No Jump Host)',

      tabTerminal: '⚡ Web Terminal',
      tabExplorer: '📂 File Explorer',
      tabTunnels: '🔗 Port Tunnels',
      tabSync: '🔄 Sync Station',
      vaultProtectedBadge: '🛡️ .env Vault Protected',
      termStart: 'Connect Terminal',
      termStop: 'Disconnect',
      termClear: 'Clear',
      termPlaceholder: 'Type command and press Enter (e.g. htop, ls, docker ps)...',
      termConnected: 'Connected to PTY session {id} on {host}',
      termDisconnected: 'Terminal disconnected.',
      explorerTitle: 'Remote Filesystem Explorer',
      filePreviewTitle: 'File Viewer: {path}',
      fileSize: '{size} KB',
      btnSaveFile: 'Save Changes',
      fileSaved: 'File saved successfully.',
      tunnelTraffic: 'RX: {rx} | TX: {tx}',
      tunnelUptime: 'Up: {sec}s',
      openLocalLink: '🌐 Open Local Port',
      badgeOnline: 'Active Host: {name} ({latency} ms)',
      badgeOffline: 'No active host',
      badgeTunnels: 'Tunnels: {count}',
      badgeKey: '🔑 Key Auth',
      badgePassword: '🔒 Password Auth',
      profilesTitle: '🖥️ Remote SSH Profiles',
      profilesDesc: 'Configure remote machines for code execution, SFTP browsing, and background mirror sync.',
      addBtn: '+ Add Host',
      nameCol: 'Name',
      hostCol: 'Host / User',
      portCol: 'Port',
      pathCol: 'Remote Workspace',
      actionsCol: 'Actions',
      noHosts: 'No remote hosts configured yet. Click "+ Add Host" to create your first connection.',
      activeBadge: 'Active',
      pinBtn: 'Pin Active',
      editBtn: 'Edit',
      delBtn: 'Delete',
      delConfirm: 'Delete host profile "{name}"?',
      formTitleNew: 'Add New Host Profile',
      formTitleEdit: 'Edit Host Profile',
      fName: 'Profile Name',
      fHost: 'Host / IP Address',
      fPort: 'Port',
      fUser: 'Username',
      fAuthType: 'Authentication Method',
      fAuthKey: 'SSH Private Key',
      fAuthPass: 'Password',
      fEnvironment: 'Environment',
      fLocation: 'Location',
      fTags: 'Tags',
      fDescription: 'Description',
      groupFlat: 'Flat',
      groupEnvironment: 'By environment',
      groupTag: 'By tag',
      groupUngrouped: 'Ungrouped',
      testGroup: 'Test group',
      groupOnline: 'online, {latency} ms',
      groupOffline: 'offline: {err}',
      tabProfiles: 'Hosts',
      tabCluster: 'Cluster',
      tabFiles: 'Files',
      btnUpload: 'Upload',
      btnDownload: 'Download',
      transferProgress: '{name}: {percent}%',
      transferFailed: 'Transfer failed: {name}',
      transferCancel: 'Cancel',
      clusterTitle: 'Run on a group',
      clusterCommand: 'Command',
      clusterRun: 'Run',
      clusterRunning: 'Running...',
      clusterCount: '{count} hosts configured',
      clusterOk: 'ok',
      clusterFail: 'failed',
      fAuthAgent: 'SSH Agent',
      authPromptTitle: 'Sign-in code',
      authPromptCode: 'One-time code',
      authPromptSubmit: 'Continue',
      fAuthKeyShort: 'key',
      fAuthPassShort: 'pwd',
      fAuthAgentShort: 'agent',
      fAgentPath: 'Agent socket',
      fAgentPathHint: 'Empty uses SSH_AUTH_SOCK. Use pageant on Windows.',
      fJumpHosts: 'Jump hosts',
      fJumpHostsHint: 'Profile ids in order, separated by commas. The first host is the entry bastion.',
      fProxyCommand: 'Proxy command',
      fProxyCommandHint: 'OpenSSH ProxyCommand. Tokens: %h host, %p port, %r user, %n profile name.',
      fTerminalFont: 'Terminal font',
      fTerminalFontHint: 'Font family for the terminal. Leave empty to keep the default monospace stack.',
      fShowHeaderIndicator: 'Chat Header Indicator',
      fShowHeaderIndicatorHint: 'Display active SSH connection status chip in conversation session header.',
      fKeyPath: 'Private Key Path',
      fKeyPathHint: 'Path to ~/.ssh/id_rsa or /home/user/.ssh/id_ed25519',
      fPassphrase: 'Key Passphrase (optional)',
      fPassword: 'Account Password',
      fRemotePath: 'Remote Workspace Directory',
      fRemotePathHint: 'Absolute path on the server (e.g. /home/user/my-project)',
      fLocalMirror: 'Local Mirror Directory',
      fLocalMirrorHint: 'Local directory where files are mirrored for fast 3-way synchronization',
      btnBrowse: '📁 Browse Remote...',
      btnSelectThis: 'Select Directory',
      btnTest: '⚡ Test Connection (Ping)',
      btnSave: 'Save Profile',
      btnCancel: 'Cancel',
      testing: 'Testing Connection...',
      saving: 'Saving...',
      testOk: '✅ Connection OK! Latency: {latency} ms | OS: {os}',
      testFail: '❌ Connection Failed: {err}',
      diagTitle: '📊 Active Connection Diagnostics',
      diagDesc: 'Real-time telemetry and engine status for the currently selected remote machine.',
      diagProbeBtn: '⚡ Quick Probe',
      syncTitle: '🔄 Two-Way Workspace Mirror Sync',
      syncDesc: 'Fast 3-way conflict-aware file synchronization between local mirror and remote server.',
      pullBtn: '⬇️ Pull from Remote',
      pushBtn: '⬆️ Push to Remote',
      pulling: 'Pulling files…',
      pushing: 'Pushing files…',
      syncOk: 'Sync completed! Updated {count} file(s).',
      syncErrors: 'Sync completed with {count} unreadable/skipped file(s) — review the errors in the report.',
      syncConflict: 'Conflict warning: {count} file(s) modified on both sides.',
      syncErr: 'Sync error: {err}',
      tunnelsTitle: '🔀 SSH Port Forwarding (Tunnels)',
      tunnelsDesc: 'Forward remote ports (e.g. databases, web servers, APIs) to your local machine via encrypted SSH tunnels.',
      tLocalPort: 'Local Port',
      tRemotePort: 'Remote Port',
      tOpenBtn: '+ Open Tunnel',
      tOpening: 'Opening…',
      tStopBtn: 'Stop',
      tNoTunnels: 'No active port forwarding tunnels.',
      tunnelsColId: 'Tunnel ID',
      tunnelsColRoute: 'Forwarding Route',
      tunnelsColActions: 'Actions',
      tOpenOk: 'Tunnel opened: 127.0.0.1:{localPort} -> Remote:{remotePort}',
      tOpenErr: 'Failed to open tunnel: {err}',
      splitView: 'Split View',
      singleView: 'Single View',
      transferToOther: 'Transfer to other pane',
      transferSuccess: 'Transferred {src} to {dst}',
      transferFailed: 'Transfer failed: {err}',
      compareDiff: 'Compare Diff',
      diffModalTitle: 'Side-by-side Configuration & File Diff',
      diffLeft: 'Pane A',
      diffRight: 'Pane B',
      diffIdentical: 'Files are identical',
      diffLinesChanged: '{count} lines changed',
      dockerSocketForward: 'Docker Socket Bridge',
      dockerSocketDesc: 'Bridge remote Docker socket to local endpoint for @goodandready/dsh-docker-dashboard synergy',
      startForward: 'Start Socket Forward',
      stopForward: 'Stop Socket Forward',
      socketStatus: 'Socket Status',
      socketActive: 'Forward Active',
      socketInactive: 'Inactive'
    }

    const zh = {
      title: '远程开发工作区',
      navLabel: '远程',
      wsBack: '返回',
      wsHosts: '主机',
      wsTerminal: '终端',
      wsFiles: '文件',
      wsDocker: '容器',
      wsTunnels: '隧道',
      wsCluster: '集群',
      subtitle: '支持原生 SSH 连接、SFTP 文件访问、3-way 镜像同步与端口转发隧道。',
      status: '就绪',
      actionFailed: '请求失败。',
      versionUnknown: '版本未知',
      statusLoading: '正在检查连接',
      statusEmpty: '没有活动主机',
      statusReady: '主机已就绪',
      statusError: '状态不可用',

      tabProfiles: '🖥️ 主机配置',
      tabContainers: '🐳 容器管理',
      tabEnv: '🗃️ 环境变量',
      btnImportSsh: '导入 ~/.ssh/config',
      importAdded: '已导入 {count} 台主机。',
      skipWildcard: '通配主机不会导入',
      skipMatch: '不导入 Match 块',
      skipDuplicate: '已经导入',
      skipMissing: '找不到被包含的文件',
      envTitle: '远程环境变量配置 (.env)',
      envKey: '变量名',
      envVal: '变量值',
      envSaveVar: '保存',
      envShowVal: '显示',
      envHideVal: '隐藏',
      tarSyncFast: '🚀 快速 Tarball 流式同步',
      diagnoseTitle: '快速诊断',
      diagnosePorts: '开放端口',
      diagnoseOom: 'OOM 检查',
      diagnoseDisk: '磁盘分析',
      alertLabel: '告警 ({count})',

      containersTitle: '远程 Docker / Podman 引擎',
      containerName: '容器名',
      containerImage: '镜像',
      containerStatus: '运行状态',
      containerPorts: '端口映射',
      btnLogs: '日志',
      btnRestart: '重启',
      btnStop: '停止',
      noContainers: '未找到运行中的容器或 Docker 守护进程未启动。',
      healthCpu: 'CPU: {val}%',
      healthMem: '内存: {val}% ({used}/{total} MB)',
      healthDisk: '磁盘: {val}%',
      healthUptime: '运行: {val}',
      autoSyncTitle: '保存时自动增量同步',
      autoSyncDesc: '本地文件保存时，后台自动增量推送到远程对应工作目录。',
      btnTransfer: '跨主机传输...',
      transferTitle: '主机间直接流式传输',
      transferDestHost: '目标主机',
      transferDestPath: '目标文件路径',
      transferBtnExec: '立即直传',
      transferSuccess: '成功传输 {bytes} 字节到 {host}:{path}',
      fJumpHost: '跳板机 (Bastion)',
      fJumpHostNone: '直连模式 (无跳板机)',

      tabTerminal: '⚡ 网页终端',
      tabExplorer: '📂 文件管理',
      tabTunnels: '🔗 端口隧道',
      tabSync: '🔄 同步控制台',
      vaultProtectedBadge: '🛡️ .env 保管库加密保护',
      termStart: '连接终端',
      termStop: '断开连接',
      termClear: '清屏',
      termPlaceholder: '输入命令后回车 (如 htop, ls, docker ps)...',
      termConnected: '已连接至主机 {host} 的 PTY 会话 {id}',
      termDisconnected: '终端已断开。',
      explorerTitle: '远程文件系统浏览',
      filePreviewTitle: '文件查看器: {path}',
      fileSize: '{size} KB',
      btnSaveFile: '保存文件更改',
      fileSaved: '文件保存成功。',
      tunnelTraffic: '下行: {rx} | 上行: {tx}',
      tunnelUptime: '运行: {sec}秒',
      openLocalLink: '🌐 打开本地端口',
      badgeOnline: '当前主机: {name} ({latency} ms)',
      badgeOffline: '未选定活跃主机',
      badgeTunnels: '活动隧道: {count}',
      badgeKey: '🔑 私钥认证',
      badgePassword: '🔒 密码认证',
      profilesTitle: '🖥️ 远程 SSH 主机配置',
      profilesDesc: '配置用于命令执行、SFTP 浏览与后台镜像同步的远程服务器。',
      addBtn: '+ 添加主机',
      nameCol: '配置名称',
      hostCol: '主机 / 用户',
      portCol: '端口',
      pathCol: '远程工作区',
      actionsCol: '操作',
      noHosts: '暂无配置的主机。点击 "+ 添加主机" 建立首个连接。',
      activeBadge: '活动中',
    updaterTitle: '插件更新',
    currentVersion: '当前版本',
    latestVersion: 'npm 最新版',
    checkUpdate: '检查更新',
    checking: '正在检查...',
    updateNow: '立即更新',
    updating: '正在更新...',
    upToDate: '已是最新版本',
    updateAvailable: '发现新版本',
    restartRequired: '更新已成功安装，请重启 DSH 使其生效。',
    updateFailed: '更新失败',
      pinBtn: '设为默认',
      editBtn: '编辑',
      delBtn: '删除',
      delConfirm: '确认删除主机配置 "{name}" 吗？',
      formTitleNew: '添加新主机配置',
      formTitleEdit: '编辑主机配置',
      fName: '配置别名',
      fHost: '主机名 / IP 地址',
      fPort: '端口',
      fUser: '登录用户名',
      fAuthType: '身份认证方式',
      fAuthKey: 'SSH 私钥',
      fAuthPass: '账户密码',
      fEnvironment: '环境',
      fLocation: '位置',
      fTags: '标签',
      fDescription: '说明',
      groupFlat: '平铺',
      groupEnvironment: '按环境',
      groupTag: '按标签',
      groupUngrouped: '未分组',
      testGroup: '测试本组',
      groupOnline: '在线，{latency} 毫秒',
      groupOffline: '离线：{err}',
      tabProfiles: '主机',
      tabCluster: '集群',
      tabFiles: '文件',
      btnUpload: '上传',
      btnDownload: '下载',
      transferProgress: '{name}：{percent}%',
      transferFailed: '传输失败：{name}',
      transferCancel: '取消',
      clusterTitle: '在一组主机上运行',
      clusterCommand: '命令',
      clusterRun: '运行',
      clusterRunning: '正在运行...',
      clusterCount: '已配置 {count} 台主机',
      clusterOk: '成功',
      clusterFail: '失败',
      fAuthAgent: 'SSH 代理',
      authPromptTitle: '登录验证码',
      authPromptCode: '一次性验证码',
      authPromptSubmit: '继续',
      fAuthKeyShort: '密钥',
      fAuthPassShort: '密码',
      fAuthAgentShort: '代理',
      fAgentPath: '代理套接字',
      fAgentPathHint: '留空则使用 SSH_AUTH_SOCK。Windows 上填写 pageant。',
      fJumpHosts: '跳板主机',
      fJumpHostsHint: '按经过顺序填写配置编号，用逗号分隔。第一台是入口堡垒机。',
      fProxyCommand: '代理命令',
      fProxyCommandHint: 'OpenSSH ProxyCommand。令牌：%h 主机，%p 端口，%r 用户，%n 配置名称。',
      fTerminalFont: '终端字体',
      fTerminalFontHint: '终端使用的字体族。留空则使用默认等宽字体。',
      fShowHeaderIndicator: '会话顶部连接指示器',
      fShowHeaderIndicatorHint: '在会话头部状态栏显示当前 SSH 连接状态指示器。',
      fKeyPath: '私钥文件路径',
      fKeyPathHint: '例如 ~/.ssh/id_rsa 或 /home/user/.ssh/id_ed25519',
      fPassphrase: '私钥口令 (可选)',
      fPassword: '登录密码',
      fRemotePath: '远程项目工作区目录',
      fRemotePathHint: '服务器上的绝对路径 (例如 /home/user/my-project)',
      fLocalMirror: '本地镜像同步目录',
      fLocalMirrorHint: '用于 3-way 差异比对与快速同步的本地镜像路径',
      btnBrowse: '📁 浏览远程目录...',
      btnSelectThis: '选择当前目录',
      btnTest: '⚡ 测试网络连通性 (Ping)',
      btnSave: '保存配置',
      btnCancel: '取消',
      testing: '正在测试连接...',
      saving: '正在保存...',
      testOk: '✅ 连接成功！延迟: {latency} ms | 系统: {os}',
      testFail: '❌ 连接失败: {err}',
      diagTitle: '📊 实时连接状态诊断',
      diagDesc: '查看当前选定主机的网络延迟、系统资源及底层服务运行指标。',
      diagProbeBtn: '⚡ 即时探测',
      syncTitle: '🔄 双向工作区镜像同步',
      syncDesc: '基于三方冲突感知的快速差异同步，支持本地与远程端双向推拉。',
      pullBtn: '⬇️ 拉取至本地 (Pull)',
      pushBtn: '⬆️ 推送至远程 (Push)',
      pulling: '正在拉取文件…',
      pushing: '正在推送文件…',
      syncOk: '同步完成！共更新 {count} 个文件。',
      syncErrors: '同步完成，但 {count} 个文件无法读取/被跳过 — 请查看报告中的错误。',
      syncConflict: '冲突警告: 检测到 {count} 个文件在两端均有修改。',
      syncErr: '同步异常: {err}',
      tunnelsTitle: '🔀 SSH 端口安全隧道',
      tunnelsDesc: '通过加密 SSH 隧道将远程端口 (如数据库、开发服务、API) 映射至本地访问。',
      tLocalPort: '本地监听端口',
      tRemotePort: '远程目标端口',
      tOpenBtn: '+ 建立隧道',
      tOpening: '正在建立…',
      tStopBtn: '关闭',
      tNoTunnels: '当前没有运行中的端口转发隧道。',
      tunnelsColId: '隧道标识',
      tunnelsColRoute: '转发路由',
      tunnelsColActions: '管理操作',
      tOpenOk: '隧道已启动: 127.0.0.1:{localPort} -> Remote:{remotePort}',
      tOpenErr: '启动隧道失败: {err}',
      splitView: '分屏视图',
      singleView: '单屏视图',
      transferToOther: '传输至另一侧',
      transferSuccess: '已成功将 {src} 传输至 {dst}',
      transferFailed: '传输失败: {err}',
      compareDiff: '对比差异 (Diff)',
      diffModalTitle: '双向文件与配置差异对比',
      diffLeft: '面板 A',
      diffRight: '面板 B',
      diffIdentical: '文件内容完全一致',
      diffLinesChanged: '{count} 行差异',
      dockerSocketForward: 'Docker 套接字桥接',
      dockerSocketDesc: '将远程 Docker 套接字桥接至本地端点，实现与 @goodandready/dsh-docker-dashboard 协同',
      startForward: '启动套接字转发',
      stopForward: '停止套接字转发',
      socketStatus: '套接字状态',
      socketActive: '转发已就绪',
      socketInactive: '未转发'
    }

    function makeT(dict, fallback) {
      return function t(key, vars) {
        let val = (dict && dict[key]) || (fallback && fallback[key]) || key
        if (vars && typeof val === 'string') {
          for (const k of Object.keys(vars)) {
            val = val.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]))
          }
        }
        return val
      }
    }

    let ChevronIcon = null;
    try {
      const primitives = require('@deepseek-ai/dsh-client-ui-primitives');
      ChevronIcon = primitives && primitives.IconChevronDownOutline14;
    } catch (err) {
      ChevronIcon = null;
    }

    function FallbackChevron() {
      return React.createElement(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': true },
        React.createElement('path', {
          d: 'M3.5 5.25L7 8.75L10.5 5.25',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        })
      )
    }




    // --- Sub-component: Remote Environment Tab (New in v0.3.1) ---

    function EnvTab(props) {
      const { activeProfile, t } = props
      const [envEntries, setEnvEntries] = React.useState([])
      const [loading, setLoading] = React.useState(false)
      const [visibleKeys, setVisibleKeys] = React.useState({})
      const [editValues, setEditValues] = React.useState({})
      const [msg, setMsg] = React.useState('')

      const loadEnv = async () => {
        if (!activeProfile) return
        setLoading(true)
        try {
          const res = await fetch('/dsh-remote-workspace/env/view', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: activeProfile.id })
          })
          const data = await res.json()
          if (data.ok && Array.isArray(data.entries)) {
            setEnvEntries(data.entries.filter((e) => e.type === 'var'))
            const initialEdits = {}
            data.entries.forEach((e) => {
              if (e.type === 'var') initialEdits[e.key] = e.value
            })
            setEditValues(initialEdits)
          }
        } catch (err) {
          setMsg(`Error loading .env: ${err.message}`)
        }
        setLoading(false)
      }

      React.useEffect(() => {
        loadEnv()
      }, [activeProfile?.id])

      const toggleVisible = (key) => {
        setVisibleKeys((prev) => ({ ...prev, [key]: !prev[key] }))
      }

      const saveVar = async (key) => {
        try {
          const res = await fetch('/dsh-remote-workspace/env/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileId: activeProfile.id,
              key,
              value: editValues[key] || ''
            })
          })
          const data = await res.json()
          if (data.ok) {
            setMsg(`Saved ${key} successfully!`)
            setTimeout(() => setMsg(''), 3000)
          }
        } catch (err) {
          setMsg(`Save failed: ${err.message}`)
        }
      }

      return React.createElement(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
        React.createElement(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
          React.createElement('div', { style: { fontWeight: 600, fontSize: '14px' } }, t('envTitle')),
          React.createElement('button', { type: 'button', className: 'drw-btn', onClick: loadEnv, disabled: loading }, loading ? 'Loading...' : '🔄 Refresh')
        ),
        msg ? React.createElement('div', { className: 'drw-badge drw-badge-ok' }, msg) : null,
        React.createElement(
          'div',
          { style: { border: '1px solid var(--dsw-alias-border-l2)', borderRadius: '8px', padding: '12px', background: 'var(--dsw-alias-bg-layer-2)' } },
          envEntries.length === 0
            ? React.createElement('div', { style: { textAlign: 'center', padding: '16px', color: 'var(--dsw-alias-label-secondary)' } }, 'No variables found in remote .env')
            : envEntries.map((e) =>
                React.createElement(
                  'div',
                  { key: e.key, className: 'drw-env-row' },
                  React.createElement('span', { style: { fontWeight: 600, fontFamily: 'monospace', fontSize: '12.5px' } }, e.key),
                  React.createElement('input', {
                    type: visibleKeys[e.key] ? 'text' : 'password',
                    className: 'drw-input',
                    value: editValues[e.key] !== undefined ? editValues[e.key] : e.value,
                    onChange: (ev) => {
                      const val = ev.target.value
                      setEditValues((prev) => ({ ...prev, [e.key]: val }))
                    }
                  }),
                  React.createElement(
                    'div',
                    { style: { display: 'flex', gap: '4px', justifyContent: 'flex-end' } },
                    React.createElement('button', { type: 'button', className: 'drw-btn', style: { padding: '2px 6px', fontSize: '11px' }, onClick: () => toggleVisible(e.key) }, visibleKeys[e.key] ? t('envHideVal') : t('envShowVal')),
                    React.createElement('button', { type: 'button', className: 'drw-btn drw-btn-primary', style: { padding: '2px 6px', fontSize: '11px' }, onClick: () => saveVar(e.key) }, t('envSaveVar'))
                  )
                )
              )
        )
      )
    }

    // --- Sub-component: Docker Containers Tab ---

    function ContainersTab(props) {
      const { activeProfile, t } = props
      const [containers, setContainers] = React.useState([])
      const [loading, setLoading] = React.useState(false)
      const [logsModal, setLogsModal] = React.useState(null)
      const [logsContent, setLogsContent] = React.useState('')
      const [logsLoading, setLogsLoading] = React.useState(false)
      const [socketInfo, setSocketInfo] = React.useState(null)
      const [socketLoading, setSocketLoading] = React.useState(false)

      const loadContainers = async () => {
        if (!activeProfile) return
        setLoading(true)
        try {
          const res = await fetch(`/dsh-remote-workspace/docker/list?profileId=${activeProfile.id}`)
          const data = await res.json()
          if (data.ok && Array.isArray(data.containers)) {
            setContainers(data.containers)
          } else {
            setContainers([])
          }
        } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
        setLoading(false)
      }

      const loadSocketStatus = async () => {
        if (!activeProfile) return
        try {
          const res = await fetch(`/dsh-remote-workspace/docker/socket-status?profileId=${activeProfile.id}`)
          const data = await res.json()
          if (data && data.ok) {
            setSocketInfo(data)
          } else {
            setSocketInfo(null)
          }
        } catch (err) {
          setSocketInfo(null)
        }
      }

      React.useEffect(() => {
        loadContainers()
        loadSocketStatus()
      }, [activeProfile?.id])

      const handleAction = async (containerId, action) => {
        try {
          await fetch('/dsh-remote-workspace/docker/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: activeProfile.id, containerId, action })
          })
          await loadContainers()
        } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
      }

      const toggleSocketForward = async (action) => {
        if (!activeProfile) return
        setSocketLoading(true)
        try {
          const url = action === 'start' ? '/dsh-remote-workspace/docker/forward-socket' : '/dsh-remote-workspace/docker/stop-socket'
          await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: activeProfile.id })
          })
          await loadSocketStatus()
        } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
        setSocketLoading(false)
      }

      const showLogs = async (containerId, name) => {
        setLogsModal({ id: containerId, name })
        setLogsLoading(true)
        try {
          const res = await fetch('/dsh-remote-workspace/docker/logs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: activeProfile.id, containerId, tail: 150 })
          })
          const data = await res.json()
          setLogsContent(data.logs || '[No logs output]')
        } catch (err) {
          setLogsContent(`[Error: ${err.message}]`)
        }
        setLogsLoading(false)
      }

      return React.createElement(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
        // Header
        React.createElement(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
          React.createElement('div', { style: { fontWeight: 600, fontSize: '14px' } }, t('containersTitle')),
          React.createElement(
            'button',
            {
              type: 'button',
              className: 'drw-btn',
              onClick: () => { loadContainers(); loadSocketStatus(); },
              disabled: loading
            },
            loading ? 'Refreshing...' : '🔄 Refresh'
          )
        ),
        // Docker Socket Bridge Card (#135)
        React.createElement(
          'div',
          { style: { border: '1px solid var(--dsw-alias-border-l2)', borderRadius: '8px', padding: '12px', background: 'var(--dsw-alias-bg-layer-2)', display: 'flex', flexDirection: 'column', gap: '8px' } },
          React.createElement(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
            React.createElement(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
              React.createElement('span', { style: { fontWeight: 600, fontSize: '13px' } }, '🐳 ' + (t('dockerSocketForward') || 'Docker Socket Bridge')),
              React.createElement(
                'span',
                { className: `drw-badge ${socketInfo?.forward?.active ? 'drw-badge-ok' : 'drw-badge-warn'}` },
                socketInfo?.forward?.active ? (t('socketActive') || 'Forward Active') : (t('socketInactive') || 'Inactive')
              )
            ),
            React.createElement(
              'button',
              {
                type: 'button',
                className: socketInfo?.forward?.active ? 'drw-btn drw-btn-danger' : 'drw-btn drw-btn-primary',
                style: { padding: '4px 10px', fontSize: '12px' },
                onClick: () => toggleSocketForward(socketInfo?.forward?.active ? 'stop' : 'start'),
                disabled: socketLoading
              },
              socketLoading ? 'Working...' : socketInfo?.forward?.active ? (t('stopForward') || 'Stop Forward') : (t('startForward') || 'Start Forward')
            )
          ),
          React.createElement(
            'div',
            { style: { fontSize: '12px', opacity: 0.8 } },
            t('dockerSocketDesc') || 'Bridge remote Docker socket to local endpoint for @goodandready/dsh-docker-dashboard synergy.'
          ),
          socketInfo?.forward?.active
            ? React.createElement(
                'div',
                { style: { display: 'flex', gap: '16px', fontSize: '11px', fontFamily: 'monospace', background: 'var(--dsw-alias-bg-layer-1)', padding: '6px 10px', borderRadius: '4px' } },
                React.createElement('span', null, `TCP: ${socketInfo.forward.tcpUrl}`),
                socketInfo.forward.localSocketPath ? React.createElement('span', null, `Unix: ${socketInfo.forward.localSocketPath}`) : null,
                React.createElement('span', null, `Uptime: ${socketInfo.forward.uptimeSeconds || 0}s`)
              )
            : socketInfo?.socket?.error
            ? React.createElement('div', { style: { fontSize: '11.5px', color: 'var(--dsw-alias-state-warn-primary)' } }, `⚠️ ${socketInfo.socket.error}`)
            : null
        ),
        // Containers Table
        React.createElement(
          'div',
          { style: { border: '1px solid var(--dsw-alias-border-l2)', borderRadius: '8px', overflow: 'hidden', background: 'var(--dsw-alias-bg-layer-2)' } },
          React.createElement(
            'div',
            { className: 'drw-container-row', style: { fontWeight: 600, color: 'var(--dsw-alias-label-secondary)', background: 'var(--dsw-alias-bg-layer-1)' } },
            React.createElement('span', null, t('containerName')),
            React.createElement('span', null, t('containerImage')),
            React.createElement('span', null, t('containerStatus')),
            React.createElement('span', null, t('containerPorts')),
            React.createElement('span', { style: { textAlign: 'right' } }, t('actionsCol'))
          ),
          containers.length === 0
            ? React.createElement('div', { style: { padding: '24px', textAlign: 'center', color: 'var(--dsw-alias-label-secondary)' } }, t('noContainers'))
            : containers.map((c) =>
                React.createElement(
                  'div',
                  { key: c.id, className: 'drw-container-row' },
                  React.createElement(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
                    React.createElement('span', { className: `drw-badge ${c.state === 'running' ? 'drw-badge-ok' : 'drw-badge-warn'}` }, c.state),
                    React.createElement('span', { style: { fontWeight: 600 } }, c.names)
                  ),
                  React.createElement('span', { style: { opacity: 0.8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, c.image),
                  React.createElement('span', { style: { fontSize: '11px', opacity: 0.7 } }, c.status),
                  React.createElement('span', { style: { fontSize: '11px', opacity: 0.7, overflow: 'hidden', textOverflow: 'ellipsis' } }, c.ports || '—'),
                  React.createElement(
                    'div',
                    { style: { display: 'flex', gap: '4px', justifyContent: 'flex-end' } },
                    React.createElement(
                      'button',
                      { type: 'button', className: 'drw-btn', style: { padding: '2px 6px', fontSize: '11px' }, onClick: () => showLogs(c.id, c.names) },
                      t('btnLogs')
                    ),
                    React.createElement(
                      'button',
                      { type: 'button', className: 'drw-btn', style: { padding: '2px 6px', fontSize: '11px' }, onClick: () => handleAction(c.id, 'restart') },
                      t('btnRestart')
                    ),
                    c.state === 'running'
                      ? React.createElement(
                          'button',
                          { type: 'button', className: 'drw-btn drw-btn-danger', style: { padding: '2px 6px', fontSize: '11px' }, onClick: () => handleAction(c.id, 'stop') },
                          t('btnStop')
                        )
                      : null
                  )
                )
              )
        ),
        // Container Logs Modal
        logsModal
          ? React.createElement(
              'div',
              { className: 'drw-modal-overlay', onClick: () => setLogsModal(null) },
              React.createElement(
                'div',
                { className: 'drw-modal-dialog', onClick: (e) => e.stopPropagation() },
                React.createElement(
                  'div',
                  { className: 'drw-modal-hdr' },
                  React.createElement('span', { style: { fontFamily: 'monospace' } }, `Docker Logs: ${logsModal.name} (${logsModal.id})`),
                  React.createElement('button', { type: 'button', className: 'drw-btn', onClick: () => setLogsModal(null) }, '✕')
                ),
                React.createElement(
                  'div',
                  { className: 'drw-modal-body' },
                  React.createElement('pre', { style: { background: 'var(--dsw-alias-bg-layer-1)', color: 'var(--dsw-alias-label-primary)', padding: '12px', borderRadius: '8px', fontSize: '12px', maxHeight: '420px', overflowY: 'auto', whiteSpace: 'pre-wrap' } }, logsLoading ? 'Fetching logs...' : logsContent)
                )
              )
            )
          : null
      )
    }

    function applyTerminalFont(font) {
      if (typeof document === 'undefined') return
      const value = String(font || '').trim()
      if (value) document.documentElement.style.setProperty('--drw-terminal-font', value)
      else document.documentElement.style.removeProperty('--drw-terminal-font')
    }

    function TerminalTab(props) {
      const { activeProfile, t } = props
      const [connected, setConnected] = React.useState(false)
      const [sessionId, setSessionId] = React.useState(null)
      const [sessionName, setSessionName] = React.useState(null)
      const [output, setOutput] = React.useState('')
      const [cmdInput, setCmdInput] = React.useState('')
      const [loading, setLoading] = React.useState(false)
      const [persistent, setPersistent] = React.useState(true)
      const [persistentSessions, setPersistentSessions] = React.useState([])
      const termEndRef = React.useRef(null)
      const evtSourceRef = React.useRef(null)

      const loadSessions = async () => {
        if (!activeProfile) return
        try {
          const res = await fetch('/dsh-remote-workspace/terminal/sessions?profileId=' + encodeURIComponent(activeProfile.id))
          const data = await res.json()
          if (data.ok && Array.isArray(data.sessions)) {
            setPersistentSessions(data.sessions)
          }
        } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }
      }

      React.useEffect(() => {
        loadSessions()
      }, [activeProfile?.id])

      React.useEffect(() => {
        if (termEndRef.current) {
          termEndRef.current.scrollIntoView({ behavior: 'smooth' })
        }
      }, [output])

      React.useEffect(() => {
        return () => {
          if (evtSourceRef.current) {
            evtSourceRef.current.close()
          }
        }
      }, [])

      const handleConnect = async (targetSessionName = null) => {
        if (!activeProfile) return
        setLoading(true)
        try {
          const body = {
            profileId: activeProfile.id,
            cols: 80,
            rows: 24,
            persistent: Boolean(persistent),
            sessionName: typeof targetSessionName === 'string' ? targetSessionName : undefined
          }
          const res = await fetch('/dsh-remote-workspace/terminal/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          })
          const data = await res.json()
          if (data.ok && data.sessionId) {
            setSessionId(data.sessionId)
            setSessionName(data.sessionName || null)
            setConnected(true)
            const attachedMsg = data.sessionName ? ` (tmux: ${data.sessionName})` : ''
            setOutput((prev) => prev + `\n[+] ` + t('termConnected', { id: data.sessionId, host: activeProfile.host }) + attachedMsg + `\n`)

            // Connect SSE stream
            const es = new EventSource(`/dsh-remote-workspace/terminal/stream?sessionId=${data.sessionId}`)
            evtSourceRef.current = es
            es.onmessage = (e) => {
              try {
                const parsed = JSON.parse(e.data)
                if (parsed.chunk) {
                  setOutput((p) => p + parsed.chunk)
                }
              } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
            }
            es.onerror = () => {
              setOutput((p) => p + `\n[-] ` + t('termDisconnected') + `\n`)
              setConnected(false)
              es.close()
              loadSessions()
            }
          }
        } catch (err) {
          setOutput((p) => p + `\n[!] Connection error: ${err.message}\n`)
        }
        setLoading(false)
      }

      const handleDisconnect = async () => {
        if (sessionId) {
          try {
            await fetch('/dsh-remote-workspace/terminal/close', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sessionId })
            })
          } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
        }
        if (evtSourceRef.current) {
          evtSourceRef.current.close()
        }
        setConnected(false)
        setSessionId(null)
        setSessionName(null)
        setOutput((p) => p + `\n[-] ` + t('termDisconnected') + `\n`)
        loadSessions()
      }

      const handleKillSession = async (name) => {
        if (!activeProfile || !name) return
        try {
          await fetch('/dsh-remote-workspace/terminal/kill', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: activeProfile.id, sessionName: name })
          })
          loadSessions()
        } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }
      }

      const sendCommand = async (e) => {
        if (e) e.preventDefault()
        if (!cmdInput || !sessionId) return
        const toSend = cmdInput + '\n'
        setCmdInput('')
        try {
          await fetch('/dsh-remote-workspace/terminal/input', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, data: toSend })
          })
        } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
      }

      const sendCtrlC = async () => {
        if (!sessionId) return
        try {
          await fetch('/dsh-remote-workspace/terminal/input', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, data: '\x03' })
          })
        } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
      }

      return React.createElement(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
        React.createElement(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' } },
          React.createElement(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
            React.createElement('span', { style: { fontWeight: 600, fontSize: '14px' } }, 'SSH PTY Shell:'),
            React.createElement(
              'span',
              { className: `drw-badge ${connected ? 'drw-badge-ok' : 'drw-badge-warn'}` },
              connected ? `🟢 Online (${activeProfile?.host}${sessionName ? ` | ${sessionName}` : ''})` : '⚪ Idle'
            )
          ),
          React.createElement(
            'div',
            { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
            !connected
              ? React.createElement(
                  'label',
                  { style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', cursor: 'pointer', userSelect: 'none' } },
                  React.createElement('input', {
                    type: 'checkbox',
                    checked: persistent,
                    onChange: (e) => setPersistent(e.target.checked)
                  }),
                  'tmux auto-attach'
                )
              : null,
            !connected
              ? React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'drw-btn drw-btn-primary',
                    disabled: !activeProfile || loading,
                    onClick: () => handleConnect()
                  },
                  loading ? 'Connecting...' : t('termStart')
                )
              : React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'drw-btn drw-btn-danger',
                    onClick: handleDisconnect
                  },
                  t('termStop')
                ),
            connected
              ? React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'drw-btn',
                    onClick: sendCtrlC
                  },
                  'Ctrl+C'
                )
              : null,
            React.createElement(
              'button',
              {
                type: 'button',
                className: 'drw-btn',
                onClick: () => setOutput('')
              },
              t('termClear')
            )
          )
        ),

        // Persistent tmux sessions selector
        !connected && persistentSessions.length > 0
          ? React.createElement(
              'div',
              { style: { padding: '8px 12px', background: 'var(--dsw-alias-bg-layer-2)', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '6px' } },
              React.createElement('div', { style: { fontSize: '12px', fontWeight: 600, color: 'var(--dsw-alias-label-secondary)' } }, 'Existing Persistent Sessions:'),
              persistentSessions.map((s) =>
                React.createElement(
                  'div',
                  { key: s.name, style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' } },
                  React.createElement(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
                    React.createElement('span', { className: 'drw-badge drw-badge-ok' }, s.name),
                    React.createElement('span', { style: { opacity: 0.7 } }, `${s.windows} win`),
                    s.attached ? React.createElement('span', { className: 'drw-badge' }, 'attached') : null
                  ),
                  React.createElement(
                    'div',
                    { style: { display: 'flex', gap: '6px' } },
                    React.createElement(
                      'button',
                      {
                        type: 'button',
                        className: 'drw-btn',
                        style: { padding: '2px 8px', fontSize: '11px' },
                        onClick: () => handleConnect(s.name)
                      },
                      'Attach'
                    ),
                    React.createElement(
                      'button',
                      {
                        type: 'button',
                        className: 'drw-btn drw-btn-danger',
                        style: { padding: '2px 8px', fontSize: '11px' },
                        onClick: () => handleKillSession(s.name)
                      },
                      'Kill'
                    )
                  )
                )
              )
            )
          : null,

        React.createElement(
          'div',
          { className: 'drw-term-window' },
          React.createElement(
            'div',
            { className: 'drw-term-header' },
            React.createElement('span', null, `terminal ~ ${activeProfile?.username || 'user'}@${activeProfile?.host || 'remote'}`),
            React.createElement('span', { style: { opacity: 0.6 } }, connected ? (sessionName || sessionId) : 'disconnected')
          ),
          React.createElement(
            'div',
            { className: 'drw-term-body' },
            output
              ? React.createElement('pre', { style: { margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' } }, output)
              : React.createElement('div', { style: { opacity: 0.4, fontStyle: 'italic' } }, 'Ready to connect...'),
            React.createElement('div', { ref: termEndRef })
          ),
          React.createElement(
            'form',
            { className: 'drw-term-input-row', onSubmit: sendCommand },
            React.createElement('span', { style: { color: 'var(--dsw-alias-brand-primary)' } }, '$'),
            React.createElement('input', {
              type: 'text',
              value: cmdInput,
              onChange: (e) => setCmdInput(e.target.value),
              placeholder: connected ? 'Type command and press Enter...' : 'Connect to enter commands',
              disabled: !connected,
              autoFocus: true
            }),
            React.createElement(
              'button',
              { type: 'submit', disabled: !connected || !cmdInput },
              'Send'
            )
          )
        )
      )
    }

    function computeSimpleDiff(textA, textB) {
      const linesA = String(textA || '').split('\n')
      const linesB = String(textB || '').split('\n')
      const max = Math.max(linesA.length, linesB.length)
      const rows = []
      for (let i = 0; i < max; i++) {
        const a = i < linesA.length ? linesA[i] : null
        const b = i < linesB.length ? linesB[i] : null
        let status = 'same'
        if (a === null) status = 'added'
        else if (b === null) status = 'removed'
        else if (a !== b) status = 'modified'
        rows.push({ num: i + 1, a, b, status })
      }
      return rows
    }

    function ExplorerTab(props) {
      const { activeProfile, profiles = [], t } = props
      const allProfiles = profiles.length > 0 ? profiles : (activeProfile ? [activeProfile] : [])

      // Split View mode (#134)
      const [isSplit, setIsSplit] = React.useState(false)

      // Pane A state
      const [paneAProfileId, setPaneAProfileId] = React.useState(activeProfile?.id || (allProfiles[0]?.id || ''))
      const paneAProfile = allProfiles.find((p) => p.id === paneAProfileId) || activeProfile || allProfiles[0]
      const [pathA, setPathA] = React.useState(paneAProfile?.remoteWorkspace || '/')
      const [entriesA, setEntriesA] = React.useState([])
      const [loadingA, setLoadingA] = React.useState(false)
      const [useSudoA, setUseSudoA] = React.useState(false)
      const [gitStatusA, setGitStatusA] = React.useState(null)

      // Pane B state (#134)
      const [paneBProfileId, setPaneBProfileId] = React.useState(() => {
        const other = allProfiles.find((p) => p.id !== (activeProfile?.id || allProfiles[0]?.id))
        return other ? other.id : (activeProfile?.id || (allProfiles[0]?.id || ''))
      })
      const paneBProfile = allProfiles.find((p) => p.id === paneBProfileId) || allProfiles[1] || paneAProfile
      const [pathB, setPathB] = React.useState(paneBProfile?.remoteWorkspace || '/')
      const [entriesB, setEntriesB] = React.useState([])
      const [loadingB, setLoadingB] = React.useState(false)
      const [useSudoB, setUseSudoB] = React.useState(false)

      // Modals and shared state
      const [previewFile, setPreviewFile] = React.useState(null)
      const [previewContent, setPreviewContent] = React.useState('')
      const [editContent, setEditContent] = React.useState('')
      const [previewLoading, setPreviewLoading] = React.useState(false)
      const [previewProfile, setPreviewProfile] = React.useState(null)
      const [saveStatus, setSaveStatus] = React.useState(null)
      const [transferToast, setTransferToast] = React.useState(null)

      // Search state
      const [showSearch, setShowSearch] = React.useState(false)
      const [searchQuery, setSearchQuery] = React.useState('')
      const [searchResults, setSearchResults] = React.useState([])
      const [searchLoading, setSearchLoading] = React.useState(false)
      const [searchError, setSearchError] = React.useState(null)

      // Side-by-side Diff Modal state (#134)
      const [diffModal, setDiffModal] = React.useState(null)

      // Upload ref
      const fileInputRefA = React.useRef(null)
      const fileInputRefB = React.useRef(null)

      // Sync paneAProfileId if activeProfile changes
      React.useEffect(() => {
        if (activeProfile?.id && !paneAProfileId) {
          setPaneAProfileId(activeProfile.id)
          setPathA(activeProfile.remoteWorkspace || '/')
        }
      }, [activeProfile?.id])

      const fetchGitStatus = async (profile, dirPath) => {
        if (!profile) return
        try {
          const params = new URLSearchParams({
            profileId: profile.id,
            path: dirPath || profile.remoteWorkspace || '/'
          })
          const res = await fetch('/dsh-remote-workspace/git/status?' + params.toString())
          const data = await res.json()
          if (data.ok && data.isRepo) {
            setGitStatusA(data)
          } else {
            setGitStatusA(null)
          }
        } catch (e) {
          setGitStatusA(null)
        }
      }

      const loadDirA = async (dirPath) => {
        if (!paneAProfile) return
        setLoadingA(true)
        try {
          const res = await fetch('/dsh-remote-workspace/browse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: paneAProfile.id, remotePath: dirPath })
          })
          const data = await res.json()
          if (data.ok && Array.isArray(data.entries)) {
            setPathA(dirPath)
            setEntriesA(data.entries)
            fetchGitStatus(paneAProfile, dirPath)
          }
        } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
        setLoadingA(false)
      }

      const loadDirB = async (dirPath) => {
        if (!paneBProfile) return
        setLoadingB(true)
        try {
          const res = await fetch('/dsh-remote-workspace/browse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: paneBProfile.id, remotePath: dirPath })
          })
          const data = await res.json()
          if (data.ok && Array.isArray(data.entries)) {
            setPathB(dirPath)
            setEntriesB(data.entries)
          }
        } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
        setLoadingB(false)
      }

      React.useEffect(() => {
        if (paneAProfile) loadDirA(pathA || paneAProfile.remoteWorkspace || '/')
      }, [paneAProfile?.id])

      React.useEffect(() => {
        if (isSplit && paneBProfile) loadDirB(pathB || paneBProfile.remoteWorkspace || '/')
      }, [isSplit, paneBProfile?.id])

      const handleNavUp = (pane) => {
        const cur = pane === 'A' ? pathA : pathB
        const parts = cur.split('/').filter(Boolean)
        parts.pop()
        const parent = '/' + parts.join('/')
        if (pane === 'A') loadDirA(parent || '/')
        else loadDirB(parent || '/')
      }

      const openFile = async (profile, entry, curPath) => {
        const filePath = curPath.endsWith('/') ? curPath + entry.filename : curPath + '/' + entry.filename
        setPreviewLoading(true)
        setPreviewProfile(profile)
        setPreviewFile(filePath)
        setSaveStatus(null)
        try {
          const res = await fetch('/dsh-remote-workspace/file/view', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: profile.id, filePath, fallbackSudo: true })
          })
          const data = await res.json()
          if (data.ok) {
            setPreviewContent(data.content)
            setEditContent(data.content)
          } else {
            setPreviewContent(`[Error loading file: ${data.error || 'Failed'}]`)
            setEditContent('')
          }
        } catch (err) {
          setPreviewContent(`[Error: ${err.message}]`)
        }
        setPreviewLoading(false)
      }

      const handleSaveFile = async () => {
        if (!previewProfile || !previewFile) return
        setSaveStatus('saving')
        try {
          const res = await fetch('/dsh-remote-workspace/file/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileId: previewProfile.id,
              filePath: previewFile,
              content: editContent,
              sudo: previewProfile.id === paneAProfile?.id ? useSudoA : useSudoB
            })
          })
          const data = await res.json()
          if (data.ok) {
            setSaveStatus('saved')
            setPreviewContent(editContent)
          } else {
            setSaveStatus(data.error && data.error.includes('Permission denied') ? 'perm_error' : 'error')
          }
        } catch (err) {
          setSaveStatus('error')
        }
      }

      // One-click cross-profile file transfer (#134)
      const handleCrossTransfer = async (fromProfile, fromEntry, fromPath, toProfile, toPath) => {
        const src = fromPath.endsWith('/') ? fromPath + fromEntry.filename : fromPath + '/' + fromEntry.filename
        const dst = toPath.endsWith('/') ? toPath + fromEntry.filename : toPath + '/' + fromEntry.filename
        setTransferToast({ text: `Transferring ${fromEntry.filename}...`, ok: true })
        try {
          const res = await fetch('/dsh-remote-workspace/transfer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sourceProfileId: fromProfile.id,
              sourcePath: src,
              targetProfileId: toProfile.id,
              targetPath: dst
            })
          })
          const data = await res.json()
          if (data.ok) {
            setTransferToast({ text: t('transferSuccess', { src: fromEntry.filename, dst: toProfile.name || toProfile.host }), ok: true })
            if (toProfile.id === paneAProfile?.id) loadDirA(toPath)
            if (toProfile.id === paneBProfile?.id) loadDirB(toPath)
          } else {
            setTransferToast({ text: t('transferFailed', { err: data.error || 'Failed' }), ok: false })
          }
        } catch (err) {
          setTransferToast({ text: t('transferFailed', { err: err.message }), ok: false })
        }
        setTimeout(() => setTransferToast(null), 5000)
      }

      // Open side-by-side diff (#134)
      const openDiffComparison = async (filename = '') => {
        const fileRel = filename || ''
        const leftPath = fileRel ? (pathA.endsWith('/') ? pathA + fileRel : pathA + '/' + fileRel) : pathA
        const rightPath = fileRel ? (pathB.endsWith('/') ? pathB + fileRel : pathB + '/' + fileRel) : pathB
        setDiffModal({
          leftProfile: paneAProfile,
          rightProfile: paneBProfile,
          leftPath,
          rightPath,
          rows: [],
          loading: true
        })

        try {
          const [resA, resB] = await Promise.all([
            fetch('/dsh-remote-workspace/file/view', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ profileId: paneAProfile.id, filePath: leftPath, fallbackSudo: true })
            }).then((r) => r.json()),
            fetch('/dsh-remote-workspace/file/view', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ profileId: paneBProfile.id, filePath: rightPath, fallbackSudo: true })
            }).then((r) => r.json())
          ])

          const textA = resA.ok ? resA.content : `[Error: ${resA.error || 'Failed to read'}]`
          const textB = resB.ok ? resB.content : `[Error: ${resB.error || 'Failed to read'}]`
          const rows = computeSimpleDiff(textA, textB)
          setDiffModal({
            leftProfile: paneAProfile,
            rightProfile: paneBProfile,
            leftPath,
            rightPath,
            textA,
            textB,
            rows,
            loading: false
          })
        } catch (err) {
          setDiffModal((prev) => ({ ...prev, loading: false, error: err.message }))
        }
      }

      const downloadFile = (profile, entry, curPath, event) => {
        if (event) event.stopPropagation()
        const filePath = curPath.endsWith('/') ? curPath + entry.filename : curPath + '/' + entry.filename
        const params = new URLSearchParams({ profileId: profile.id, path: filePath })
        window.open('/dsh-remote-workspace/file/download?' + params.toString(), '_blank')
      }

      const handleSearch = async () => {
        if (!paneAProfile || !searchQuery.trim()) return
        setSearchLoading(true)
        setSearchError(null)
        try {
          const res = await fetch('/dsh-remote-workspace/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileId: paneAProfile.id,
              query: searchQuery.trim(),
              path: paneAProfile.remoteWorkspace || pathA,
              maxResults: 50
            })
          })
          const data = await res.json()
          if (data.ok && Array.isArray(data.matches)) {
            setSearchResults(data.matches)
          } else {
            setSearchError(data.error || 'Search failed')
            setSearchResults([])
          }
        } catch (err) {
          setSearchError(err.message)
          setSearchResults([])
        }
        setSearchLoading(false)
      }

      const renderPane = (paneId, profile, setProfileId, curPath, setCurPath, entries, loading, loadDir, useSudo, setUseSudo, otherProfile, otherPath) => {
        return React.createElement(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0, flex: 1 } },
          // Pane Toolbar
          React.createElement(
            'div',
            { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', background: 'var(--dsw-alias-bg-layer-2)', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--dsw-alias-border-l2)' } },
            // Profile selector
            isSplit && allProfiles.length > 1
              ? React.createElement(
                  'select',
                  {
                    className: 'drw-input',
                    style: { padding: '3px 8px', fontSize: '12px', fontWeight: 600, width: 'auto' },
                    value: profile?.id || '',
                    onChange: (e) => setProfileId(e.target.value)
                  },
                  allProfiles.map((p) =>
                    React.createElement('option', { key: p.id, value: p.id }, `${p.name || p.host} (${p.environment || 'default'})`)
                  )
                )
              : React.createElement('span', { style: { fontWeight: 600, fontSize: '12px' } }, `${profile?.name || profile?.host || 'Workspace'}`),
            // Up button
            React.createElement(
              'button',
              { type: 'button', className: 'drw-btn', style: { padding: '2px 8px' }, onClick: () => handleNavUp(paneId), disabled: curPath === '/' },
              '⬆ Up'
            ),
            // Path input
            React.createElement('input', {
              type: 'text',
              className: 'drw-input',
              style: { flex: 1, minWidth: '120px', fontFamily: 'monospace', fontSize: '12px', padding: '3px 8px' },
              value: curPath,
              onChange: (e) => setCurPath(e.target.value),
              onKeyDown: (e) => { if (e.key === 'Enter') loadDir(e.target.value) }
            }),
            // Refresh button
            React.createElement(
              'button',
              { type: 'button', className: 'drw-btn', style: { padding: '2px 8px' }, onClick: () => loadDir(curPath), disabled: loading },
              loading ? '...' : '🔄'
            ),
            // Sudo checkbox
            React.createElement(
              'label',
              { style: { display: 'flex', alignItems: 'center', gap: '3px', fontSize: '11px', cursor: 'pointer', userSelect: 'none' } },
              React.createElement('input', {
                type: 'checkbox',
                checked: useSudo,
                onChange: (e) => setUseSudo(e.target.checked)
              }),
              '⚡ Sudo'
            )
          ),
          // File list table
          React.createElement(
            'div',
            { style: { border: '1px solid var(--dsw-alias-border-l2)', borderRadius: '8px', overflowY: 'auto', maxHeight: '520px', minHeight: '260px', background: 'var(--dsw-alias-bg-layer-2)' } },
            entries.length === 0
              ? React.createElement('div', { style: { padding: '24px', textAlign: 'center', opacity: 0.6, fontSize: '12px' } }, loading ? 'Loading directory...' : t('noFiles'))
              : entries.map((e) => {
                  const isDir = Boolean(e.isDirectory)
                  return React.createElement(
                    'div',
                    {
                      key: e.filename,
                      className: 'drw-file-row',
                      style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 8px', borderBottom: '1px solid var(--dsw-alias-border-l1)' },
                      onClick: () => {
                        if (isDir) {
                          const next = curPath.endsWith('/') ? curPath + e.filename : curPath + '/' + e.filename
                          loadDir(next)
                        } else {
                          openFile(profile, e, curPath)
                        }
                      }
                    },
                    React.createElement(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                      React.createElement('span', null, isDir ? '📁' : '📄'),
                      React.createElement('span', { style: { fontWeight: isDir ? 600 : 400, fontSize: '12.5px' } }, e.filename)
                    ),
                    React.createElement(
                      'div',
                      { className: 'drw-file-meta', style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px' } },
                      e.size ? React.createElement('span', { style: { opacity: 0.7 } }, `${Math.round(e.size / 1024)} KB`) : null,
                      // Transfer to other pane (#134)
                      isSplit && otherProfile
                        ? React.createElement(
                            'button',
                            {
                              type: 'button',
                              className: 'drw-btn',
                              style: { padding: '1px 6px', fontSize: '10.5px' },
                              title: t('transferToOther'),
                              onClick: (ev) => {
                                ev.stopPropagation()
                                handleCrossTransfer(profile, e, curPath, otherProfile, otherPath)
                              }
                            },
                            paneId === 'A' ? '➔ Copy' : ' Copy'
                          )
                        : null,
                      // Compare diff button (#134)
                      isSplit && !isDir
                        ? React.createElement(
                            'button',
                            {
                              type: 'button',
                              className: 'drw-btn',
                              style: { padding: '1px 5px', fontSize: '10.5px' },
                              title: t('compareDiff'),
                              onClick: (ev) => {
                                ev.stopPropagation()
                                openDiffComparison(e.filename)
                              }
                            },
                            '⚖'
                          )
                        : null,
                      !isDir
                        ? React.createElement(
                            'button',
                            {
                              type: 'button',
                              className: 'drw-btn',
                              style: { padding: '1px 6px', fontSize: '10.5px' },
                              onClick: (ev) => downloadFile(profile, e, curPath, ev)
                            },
                            t('btnDownload')
                          )
                        : null
                    )
                  )
                })
          )
        )
      }

      return React.createElement(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
        // Top Global Controls
        React.createElement(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' } },
          React.createElement(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
            React.createElement('div', { style: { fontWeight: 600, fontSize: '14px' } }, t('explorerTitle')),
            gitStatusA
              ? React.createElement(
                  'span',
                  { className: `drw-badge ${gitStatusA.clean ? 'drw-badge-ok' : 'drw-badge-warn'}` },
                  `🌿 ${gitStatusA.branch || 'git'}${gitStatusA.clean ? '' : ' *'}`
                )
              : null,
            transferToast
              ? React.createElement(
                  'span',
                  { style: { fontSize: '12px', padding: '2px 8px', borderRadius: '4px', background: transferToast.ok ? 'color-mix(in srgb, var(--dsw-alias-state-success-primary) 15%, transparent)' : 'color-mix(in srgb, var(--dsw-alias-state-danger-primary) 15%, transparent)', color: transferToast.ok ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-danger-primary)' } },
                  transferToast.text
                )
              : null
          ),
          React.createElement(
            'div',
            { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
            React.createElement(
              'button',
              {
                type: 'button',
                className: isSplit ? 'drw-btn drw-btn-primary' : 'drw-btn',
                style: { padding: '4px 10px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' },
                onClick: () => setIsSplit(!isSplit)
              },
              isSplit ? `⚏ ${t('singleView') || 'Single View'}` : `⚏ ${t('splitView') || 'Split View'}`
            ),
            isSplit
              ? React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'drw-btn',
                    style: { padding: '4px 10px', fontSize: '12px' },
                    onClick: () => openDiffComparison()
                  },
                  `⚖ ${t('compareDiff') || 'Compare Diff'}`
                )
              : null,
            React.createElement(
              'button',
              {
                type: 'button',
                className: 'drw-btn',
                style: { padding: '4px 10px', fontSize: '12px' },
                onClick: () => setShowSearch(true)
              },
              `🔍 ${t('btnSearchCodebase')}`
            )
          )
        ),
        // Layout: Single or Split (#134)
        isSplit
          ? React.createElement(
              'div',
              { className: 'drw-split-grid' },
              renderPane('A', paneAProfile, setPaneAProfileId, pathA, setPathA, entriesA, loadingA, loadDirA, useSudoA, setUseSudoA, paneBProfile, pathB),
              renderPane('B', paneBProfile, setPaneBProfileId, pathB, setPathB, entriesB, loadingB, loadDirB, useSudoB, setUseSudoB, paneAProfile, pathA)
            )
          : renderPane('A', paneAProfile, setPaneAProfileId, pathA, setPathA, entriesA, loadingA, loadDirA, useSudoA, setUseSudoA, null, null),

        // File Preview / Edit Modal
        previewFile
          ? React.createElement(
              'div',
              { className: 'drw-modal-overlay', onClick: () => setPreviewFile(null) },
              React.createElement(
                'div',
                { className: 'drw-modal-dialog', onClick: (e) => e.stopPropagation() },
                React.createElement(
                  'div',
                  { className: 'drw-modal-hdr' },
                  React.createElement('span', { style: { fontFamily: 'monospace' } }, t('filePreviewTitle', { path: previewFile })),
                  React.createElement('button', { type: 'button', className: 'drw-btn', onClick: () => setPreviewFile(null) }, '✕')
                ),
                React.createElement(
                  'div',
                  { className: 'drw-modal-body', style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
                  previewLoading
                    ? React.createElement('div', { style: { padding: '20px', textAlign: 'center' } }, 'Loading content...')
                    : React.createElement('textarea', {
                        style: {
                          width: '100%',
                          height: '320px',
                          background: 'var(--dsw-alias-bg-layer-1)',
                          color: 'var(--dsw-alias-label-primary)',
                          fontFamily: 'monospace',
                          fontSize: '12px',
                          padding: '10px',
                          border: '1px solid var(--dsw-alias-border-l2)',
                          borderRadius: '8px',
                          resize: 'vertical',
                          boxSizing: 'border-box'
                        },
                        value: editContent,
                        onChange: (e) => setEditContent(e.target.value)
                      }),
                  React.createElement(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                    React.createElement(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                      React.createElement(
                        'span',
                        { style: { fontSize: '12px', color: saveStatus === 'saved' ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-danger-primary)' } },
                        saveStatus === 'saved' ? t('fileSaved') : saveStatus === 'perm_error' ? 'Permission denied (check Sudo)' : saveStatus === 'error' ? 'Error saving file.' : ''
                      )
                    ),
                    React.createElement(
                      'div',
                      { style: { display: 'flex', gap: '8px' } },
                      React.createElement('button', { type: 'button', className: 'drw-btn', onClick: () => setPreviewFile(null) }, 'Close'),
                      React.createElement(
                        'button',
                        { type: 'button', className: 'drw-btn drw-btn-primary', onClick: handleSaveFile, disabled: saveStatus === 'saving' },
                        saveStatus === 'saving' ? 'Saving...' : t('btnSaveFile')
                      )
                    )
                  )
                )
              )
            )
          : null,

        // Side-by-side Diff Modal (#134)
        diffModal
          ? React.createElement(
              'div',
              { className: 'drw-modal-overlay', onClick: () => setDiffModal(null) },
              React.createElement(
                'div',
                { className: 'drw-modal-dialog', style: { maxWidth: '1000px' }, onClick: (e) => e.stopPropagation() },
                React.createElement(
                  'div',
                  { className: 'drw-modal-hdr' },
                  React.createElement(
                    'span',
                    null,
                    `⚖ ${t('diffModalTitle') || 'Side-by-side Configuration & File Diff'}`
                  ),
                  React.createElement('button', { type: 'button', className: 'drw-btn', onClick: () => setDiffModal(null) }, '✕')
                ),
                React.createElement(
                  'div',
                  { className: 'drw-modal-body', style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
                  React.createElement(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 } },
                    React.createElement('span', null, `[Pane A] ${diffModal.leftProfile?.name || diffModal.leftProfile?.host}: ${diffModal.leftPath}`),
                    React.createElement('span', null, `[Pane B] ${diffModal.rightProfile?.name || diffModal.rightProfile?.host}: ${diffModal.rightPath}`)
                  ),
                  diffModal.loading
                    ? React.createElement('div', { style: { padding: '30px', textAlign: 'center' } }, 'Comparing files...')
                    : diffModal.error
                    ? React.createElement('div', { style: { padding: '20px', color: 'var(--dsw-alias-state-danger-primary)' } }, diffModal.error)
                    : React.createElement(
                        'div',
                        { className: 'drw-diff-container' },
                        diffModal.rows.length === 0 || diffModal.rows.every((r) => r.status === 'same')
                          ? React.createElement('div', { style: { padding: '20px', textAlign: 'center', opacity: 0.7 } }, t('diffIdentical') || 'Files are identical.')
                          : diffModal.rows.map((row) =>
                              React.createElement(
                                'div',
                                { key: row.num, className: `drw-diff-row diff-${row.status}` },
                                React.createElement('span', { className: 'drw-diff-num' }, row.num),
                                React.createElement('span', { className: 'drw-diff-text' }, row.a !== null ? row.a : ''),
                                React.createElement('span', { className: 'drw-diff-num' }, row.num),
                                React.createElement('span', { className: 'drw-diff-text' }, row.b !== null ? row.b : '')
                              )
                            )
                      )
                )
              )
            )
          : null,

        // Search Modal
        showSearch
          ? React.createElement(
              'div',
              { className: 'drw-modal-overlay', onClick: () => setShowSearch(false) },
              React.createElement(
                'div',
                { className: 'drw-modal-dialog', onClick: (e) => e.stopPropagation() },
                React.createElement(
                  'div',
                  { className: 'drw-modal-hdr' },
                  React.createElement('span', null, `🔍 ${t('btnSearchCodebase')}`),
                  React.createElement('button', { type: 'button', className: 'drw-btn', onClick: () => setShowSearch(false) }, '✕')
                ),
                React.createElement(
                  'div',
                  { className: 'drw-modal-body', style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
                  React.createElement(
                    'div',
                    { style: { display: 'flex', gap: '8px' } },
                    React.createElement('input', {
                      type: 'text',
                      className: 'drw-input',
                      style: { flex: 1, padding: '4px 8px' },
                      placeholder: 'Search string or regex...',
                      value: searchQuery,
                      onChange: (e) => setSearchQuery(e.target.value),
                      onKeyDown: (e) => { if (e.key === 'Enter') handleSearch() }
                    }),
                    React.createElement(
                      'button',
                      { type: 'button', className: 'drw-btn drw-btn-primary', onClick: handleSearch, disabled: searchLoading },
                      searchLoading ? 'Searching...' : 'Search'
                    )
                  ),
                  searchResults.length > 0
                    ? React.createElement(
                        'div',
                        { style: { maxHeight: '350px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' } },
                        searchResults.map((m, idx) =>
                          React.createElement(
                            'div',
                            { key: idx, style: { padding: '4px 8px', borderRadius: '4px', background: 'var(--dsw-alias-bg-layer-1)', fontSize: '11.5px', fontFamily: 'monospace' } },
                            React.createElement('span', { style: { fontWeight: 600, color: 'var(--dsw-alias-state-link)' } }, `${m.file}:${m.line}`),
                            React.createElement('span', { style: { marginLeft: '8px', opacity: 0.8 } }, m.text)
                          )
                        )
                      )
                    : null
                )
              )
            )
          : null
      )
    }


        function ProfilesPanel(panel) {
    const {
        t,
        editing,
        setEditing,
        setTestResult,
        profiles,
        activeId,
        busy,
        handleSave,
        testResult,
        handleTest,
        handleSetActive,
        handleDelete,
        browserOpen,
        setBrowserOpen,
        browserPath,
        browserEntries,
        browserLoading,
        openDirectoryBrowser,
        fetchRemoteDir,
        showPassword,
        setShowPassword,
      } = panel
      const [groupMode, setGroupMode] = React.useState('flat')
      const [groupReport, setGroupReport] = React.useState([])
      const [bootstrapResult, setBootstrapResult] = React.useState(null)
      const [bootstrapBusy, setBootstrapBusy] = React.useState(false)

      const runBootstrap = async (profile, script = null) => {
        setBootstrapBusy(true)
        setBootstrapResult(null)
        try {
          const res = await fetch('/dsh-remote-workspace/bootstrap/run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: profile.id, script: script || profile.bootstrapScript })
          })
          const data = await res.json()
          setBootstrapResult(data)
        } catch (err) {
          setBootstrapResult({ ok: false, error: err.message })
        } finally {
          setBootstrapBusy(false)
        }
      }
      const sections = groupProfiles(profiles, groupMode)
      const testGroup = async (items) => {
        try {
          const res = await fetch('/dsh-remote-workspace/profiles/test-group', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: items.map((item) => item.id) })
          })
          const data = await res.json()
          if (data && data.ok) setGroupReport(data.results || [])
        } catch (err) {
          setGroupReport([])
        }
      }
      return (
        React.createElement(
          'div',
          { className: 'drw-card' },
          React.createElement(
            'div',
            { className: 'drw-card-title' },
            React.createElement('span', null, t('profilesTitle')),
            !editing
              ? React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'drw-btn drw-btn-primary',
                    onClick: () => {
                      setEditing({
                        id: 'prof_' + Math.random().toString(36).substr(2, 9),
                        name: 'New Server',
                        host: '',
                        port: 22,
                        username: 'root',
                        authType: 'key',
                        privateKeyPath: '~/.ssh/id_rsa',
                        passphrase: '',
                        password: '',
                        remoteWorkspace: '',
                        localMirrorPath: '',
                        environment: '',
                        tags: [],
                        location: '',
                        description: ''
                      })
                      setTestResult(null)
                    }
                  },
                  t('addBtn')
                )
              : null
          ),
          React.createElement('div', { className: 'drw-card-desc' }, t('profilesDesc')),

          // Interactive Editing Form
          editing
            ? React.createElement(
                'div',
                {
                  style: {
                    padding: '16px',
                    borderRadius: '10px',
                    background: 'var(--dsw-alias-bg-layer-2)',
                    border: '1px solid var(--dsw-alias-border-l2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px'
                  }
                },
                React.createElement(
                  'div',
                  { style: { fontWeight: 600, fontSize: '14px', color: 'var(--dsw-alias-label-primary)' } },
                  editing.name ? t('formTitleEdit') : t('formTitleNew')
                ),
                React.createElement(
                  'div',
                  { className: 'drw-grid-2' },
                  React.createElement(
                    'div',
                    { className: 'drw-field' },
                    React.createElement('span', { className: 'drw-label' }, t('fName')),
                    React.createElement('input', {
                      className: 'drw-input',
                      value: editing.name || '',
                      onChange: (e) => setEditing({ ...editing, name: e.target.value })
                    })
                  ),
                  React.createElement(
                    'div',
                    { className: 'drw-field' },
                    React.createElement('span', { className: 'drw-label' }, t('fHost')),
                    React.createElement('input', {
                      className: 'drw-input',
                      placeholder: '192.168.1.100 or server.domain.com',
                      value: editing.host || '',
                      onChange: (e) => setEditing({ ...editing, host: e.target.value })
                    })
                  ),
                  React.createElement(
                    'div',
                    { className: 'drw-field' },
                    React.createElement('span', { className: 'drw-label' }, t('fPort')),
                    React.createElement('input', {
                      className: 'drw-input',
                      type: 'number',
                      value: editing.port || 22,
                      onChange: (e) => setEditing({ ...editing, port: parseInt(e.target.value, 10) || 22 })
                    })
                  ),
                  React.createElement(
                    'div',
                    { className: 'drw-field' },
                    React.createElement('span', { className: 'drw-label' }, t('fUser')),
                    React.createElement('input', {
                      className: 'drw-input',
                      value: editing.username || '',
                      onChange: (e) => setEditing({ ...editing, username: e.target.value })
                    })
                  )
                ),

                React.createElement(
                  'div',
                  { className: 'drw-field' },
                  React.createElement('span', { className: 'drw-label' }, t('fJumpHosts')),
                  React.createElement('input', {
                    className: 'drw-input',
                    placeholder: 'bastion-a, bastion-b',
                    value: editing.jumpHostId || ((editing.jumpHosts || []).join(', ')),
                    onChange: (e) => {
                      const raw = e.target.value;
                      const jumpHosts = raw.split(',').map((item) => item.trim()).filter(Boolean);
                      setEditing({ ...editing, jumpHostId: raw, jumpHosts });
                    }
                  }),
                  React.createElement('span', { className: 'drw-hint' }, t('fJumpHostsHint'))
                ),

                React.createElement(
                  'div',
                  { className: 'drw-field' },
                  React.createElement('span', { className: 'drw-label' }, t('fProxyCommand')),
                  React.createElement('input', {
                    className: 'drw-input',
                    placeholder: 'cloudflared access ssh --hostname %h',
                    value: editing.proxyCommand || '',
                    onChange: (e) => setEditing({ ...editing, proxyCommand: e.target.value })
                  }),
                  React.createElement('span', { className: 'drw-hint' }, t('fProxyCommandHint'))
                ),


                React.createElement(
                  'div',
                  { className: 'drw-grid-2' },
                  React.createElement('div', { className: 'drw-field' },
                    React.createElement('span', { className: 'drw-label' }, t('fEnvironment')),
                    React.createElement('input', { className: 'drw-input', value: editing.environment || '', onChange: (e) => setEditing({ ...editing, environment: e.target.value }) })
                  ),
                  React.createElement('div', { className: 'drw-field' },
                    React.createElement('span', { className: 'drw-label' }, t('fLocation')),
                    React.createElement('input', { className: 'drw-input', value: editing.location || '', onChange: (e) => setEditing({ ...editing, location: e.target.value }) })
                  ),
                  React.createElement('div', { className: 'drw-field' },
                    React.createElement('span', { className: 'drw-label' }, t('fTags')),
                    React.createElement('input', {
                      className: 'drw-input',
                      value: Array.isArray(editing.tags) ? editing.tags.join(', ') : (editing.tags || ''),
                      onChange: (e) => setEditing({ ...editing, tags: e.target.value.split(',').map((item) => item.trim()).filter(Boolean) })
                    })
                  ),
                  React.createElement('div', { className: 'drw-field' },
                    React.createElement('span', { className: 'drw-label' }, t('fDescription')),
                    React.createElement('input', { className: 'drw-input', value: editing.description || '', onChange: (e) => setEditing({ ...editing, description: e.target.value }) })
                  )
                ),

                // Auth Method Segmented Switcher (Key vs Password)
                React.createElement(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
                  React.createElement('span', { className: 'drw-label' }, t('fAuthType')),
                  React.createElement(
                    'div',
                    { className: 'drw-segmented' },
                    React.createElement(
                      'button',
                      {
                        type: 'button',
                        className: `drw-segmented-item ${editing.authType !== 'password' && editing.authType !== 'agent' ? 'drw-segmented-item-active' : ''}`,
                        onClick: () => setEditing({ ...editing, authType: 'key' })
                      },
                      '🔑 ' + t('fAuthKey')
                    ),
                    React.createElement(
                      'button',
                      {
                        type: 'button',
                        className: `drw-segmented-item ${editing.authType === 'agent' ? 'drw-segmented-item-active' : ''}`,
                        onClick: () => setEditing({ ...editing, authType: 'agent' })
                      },
                      t('fAuthAgent')
                    ),
                    React.createElement(
                      'button',
                      {
                        type: 'button',
                        className: `drw-segmented-item ${editing.authType === 'password' ? 'drw-segmented-item-active' : ''}`,
                        onClick: () => setEditing({ ...editing, authType: 'password' })
                      },
                      '🔒 ' + t('fAuthPass')
                    )
                  )
                ),

                // Conditional Auth Inputs
                editing.authType === 'agent'
                  ? React.createElement(
                      'div',
                      { className: 'drw-field' },
                      React.createElement('span', { className: 'drw-label' }, t('fAgentPath')),
                      React.createElement('input', {
                        className: 'drw-input',
                        placeholder: t('fAgentPathHint'),
                        value: editing.agentPath || '',
                        onChange: (e) => setEditing({ ...editing, agentPath: e.target.value })
                      })
                    )
                  : editing.authType === 'password'
                  ? React.createElement(
                      'div',
                      { className: 'drw-field' },
                      React.createElement('span', { className: 'drw-label' }, t('fPassword')),
                      React.createElement(
                        'div',
                        { style: { display: 'flex', gap: '8px' } },
                        React.createElement('input', {
                          className: 'drw-input',
                          type: showPassword ? 'text' : 'password',
                          placeholder: '••••••••••••',
                          value: editing.password || '',
                          onChange: (e) => setEditing({ ...editing, password: e.target.value })
                        }),
                        React.createElement(
                          'button',
                          {
                            type: 'button',
                            className: 'drw-btn',
                            style: { fontSize: '11px', whiteSpace: 'nowrap' },
                            onClick: () => setShowPassword((v) => !v)
                          },
                          showPassword ? 'Hide' : 'Show'
                        )
                      )
                    )
                  : React.createElement(
                      'div',
                      { className: 'drw-grid-2' },
                      React.createElement(
                        'div',
                        { className: 'drw-field' },
                        React.createElement('span', { className: 'drw-label' }, t('fKeyPath')),
                        React.createElement('input', {
                          className: 'drw-input',
                          placeholder: '~/.ssh/id_rsa or /home/user/.ssh/id_ed25519',
                          value: editing.privateKeyPath || '',
                          onChange: (e) => setEditing({ ...editing, privateKeyPath: e.target.value })
                        }),
                        React.createElement('span', { className: 'drw-hint' }, t('fKeyPathHint'))
                      ),
                      React.createElement(
                        'div',
                        { className: 'drw-field' },
                        React.createElement('span', { className: 'drw-label' }, t('fPassphrase')),
                        React.createElement('input', {
                          className: 'drw-input',
                          type: 'password',
                          placeholder: 'Optional passphrase',
                          value: editing.passphrase || '',
                          onChange: (e) => setEditing({ ...editing, passphrase: e.target.value })
                        })
                      )
                    ),

                // Workspace Paths (Remote Workspace & Local Mirror)
                React.createElement(
                  'div',
                  { className: 'drw-grid-2' },
                  React.createElement(
                    'div',
                    { className: 'drw-field' },
                    React.createElement('span', { className: 'drw-label' }, t('fRemotePath')),
                    React.createElement(
                      'div',
                      { style: { display: 'flex', gap: '8px' } },
                      React.createElement('input', {
                        className: 'drw-input',
                        placeholder: '/home/user/project',
                        value: editing.remoteWorkspace || '',
                        onChange: (e) => setEditing({ ...editing, remoteWorkspace: e.target.value })
                      }),
                      React.createElement(
                        'button',
                        {
                          type: 'button',
                          className: 'drw-btn',
                          style: { whiteSpace: 'nowrap', fontSize: '12px' },
                          disabled: !editing.host,
                          onClick: () => openDirectoryBrowser(editing.remoteWorkspace || '/')
                        },
                        t('btnBrowse')
                      )
                    ),
                    React.createElement('span', { className: 'drw-hint' }, t('fRemotePathHint'))
                  ),
                  React.createElement(
                    'div',
                    { className: 'drw-field' },
                    React.createElement('span', { className: 'drw-label' }, t('fLocalMirror')),
                    React.createElement('input', {
                      className: 'drw-input',
                      placeholder: '~/.dsh/mirrors/my-project',
                      value: editing.localMirrorPath || '',
                      onChange: (e) => setEditing({ ...editing, localMirrorPath: e.target.value })
                    }),
                    React.createElement('span', { className: 'drw-hint' }, t('fLocalMirrorHint'))
                  ),
                  React.createElement(
                    'div',
                    { className: 'drw-field', style: { gridColumn: '1 / -1' } },
                    React.createElement(
                      'div',
                      { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                      React.createElement('span', { className: 'drw-label' }, 'Bootstrap / Init Script'),
                      React.createElement(
                        'select',
                        {
                          className: 'drw-input',
                          style: { width: 'auto', fontSize: '11px', padding: '2px 6px' },
                          value: '',
                          onChange: (e) => {
                            const val = e.target.value
                            if (val === 'nodejs') {
                              setEditing({ ...editing, bootstrapScript: '#!/usr/bin/env bash\nset -euo pipefail\ncurl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -n -E bash -\nsudo -n apt-get install -y nodejs build-essential git\ncorepack enable 2>/dev/null || npm i -g pnpm typescript\n' })
                            } else if (val === 'python') {
                              setEditing({ ...editing, bootstrapScript: '#!/usr/bin/env bash\nset -euo pipefail\nsudo -n apt-get update -y && sudo -n apt-get install -y python3 python3-pip python3-venv git\n' })
                            } else if (val === 'docker') {
                              setEditing({ ...editing, bootstrapScript: '#!/usr/bin/env bash\nset -euo pipefail\ncurl -fsSL https://get.docker.com | sudo -n sh\nsudo -n usermod -aG docker "$USER" 2>/dev/null || true\n' })
                            }
                          }
                        },
                        React.createElement('option', { value: '' }, '-- Insert Template --'),
                        React.createElement('option', { value: 'nodejs' }, 'Node.js & TypeScript'),
                        React.createElement('option', { value: 'python' }, 'Python & FastAPI'),
                        React.createElement('option', { value: 'docker' }, 'Docker CE')
                      )
                    ),
                    React.createElement('textarea', {
                      className: 'drw-input',
                      style: { height: '80px', fontFamily: 'monospace', fontSize: '12px', resize: 'vertical' },
                      placeholder: '#!/usr/bin/env bash\n# Custom bash initialization script...',
                      value: editing.bootstrapScript || '',
                      onChange: (e) => setEditing({ ...editing, bootstrapScript: e.target.value })
                    }),
                    React.createElement('span', { className: 'drw-hint' }, 'Automated setup script executed on demand or via LLM tool.')
                  )
                ),

                // Directory Browser Modal
                browserOpen
                  ? React.createElement(
                      'div',
                      { className: 'drw-browser-modal' },
                      React.createElement(
                        'div',
                        { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                        React.createElement('span', { style: { fontSize: '12px', fontWeight: 600, color: 'var(--dsw-alias-label-primary)' } }, `📂 ${browserPath}`),
                        React.createElement(
                          'div',
                          { style: { display: 'flex', gap: '6px' } },
                          React.createElement(
                            'button',
                            {
                              type: 'button',
                              className: 'drw-btn drw-btn-primary',
                              style: { fontSize: '11px', padding: '3px 8px' },
                              onClick: () => {
                                setEditing({ ...editing, remoteWorkspace: browserPath })
                                setBrowserOpen(false)
                              }
                            },
                            t('btnSelectThis')
                          ),
                          React.createElement(
                            'button',
                            {
                              type: 'button',
                              className: 'drw-btn',
                              style: { fontSize: '11px', padding: '3px 8px' },
                              onClick: () => setBrowserOpen(false)
                            },
                            '✕'
                          )
                        )
                      ),
                      React.createElement(
                        'div',
                        { className: 'drw-browser-list' },
                        browserLoading
                          ? React.createElement('div', { style: { padding: '8px', fontSize: '12px', color: 'var(--dsw-alias-label-secondary)' } }, 'Loading directory entries...')
                          : React.createElement(
                              React.Fragment,
                              null,
                              browserPath !== '/'
                                ? React.createElement(
                                    'div',
                                    {
                                      className: 'drw-browser-item',
                                      onClick: () => {
                                        const parent = browserPath.substring(0, browserPath.lastIndexOf('/')) || '/'
                                        fetchRemoteDir(parent)
                                      }
                                    },
                                    '📁 .. (parent directory)'
                                  )
                                : null,
                              browserEntries
                                .filter((e) => e.isDirectory)
                                .map((e) =>
                                  React.createElement(
                                    'div',
                                    {
                                      key: e.filename,
                                      className: 'drw-browser-item',
                                      onClick: () => {
                                        const next = browserPath === '/' ? `/${e.filename}` : `${browserPath}/${e.filename}`
                                        fetchRemoteDir(next)
                                      }
                                    },
                                    `📁 ${e.filename}`
                                  )
                                )
                            )
                      )
                    )
                  : null,

                // Form Action Buttons
                React.createElement(
                  'div',
                  { className: 'drw-row', style: { justifyContent: 'flex-end', marginTop: '6px' } },
                  React.createElement(
                    'button',
                    {
                      type: 'button',
                      className: 'drw-btn',
                      disabled: !editing.host || !!bootstrapBusy || !editing.bootstrapScript,
                      onClick: () => runBootstrap(editing)
                    },
                    bootstrapBusy ? 'Running...' : '🚀 Bootstrap'
                  ),
                  React.createElement(
                    'button',
                    {
                      type: 'button',
                      className: 'drw-btn',
                      disabled: !editing.host || !!busy,
                      onClick: () => handleTest(editing)
                    },
                    busy === 'testing' ? t('testing') : t('btnTest')
                  ),
                  React.createElement(
                    'button',
                    {
                      type: 'button',
                      className: 'drw-btn',
                      onClick: () => {
                        setEditing(null)
                        setBrowserOpen(false)
                        setTestResult(null)
                      }
                    },
                    t('btnCancel')
                  ),
                  React.createElement(
                    'button',
                    {
                      type: 'button',
                      className: 'drw-btn drw-btn-primary',
                      disabled: !editing.host || !!busy,
                      onClick: () => handleSave(editing)
                    },
                    busy === 'saving' ? t('saving') : t('btnSave')
                  )
                ),
                testResult
                  ? React.createElement(
                      'div',
                      {
                        className: 'drw-preview',
                        style: {
                          borderColor: testResult.ok ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)'
                        }
                      },
                      testResult.ok
                        ? t('testOk', { latency: testResult.latencyMs ?? testResult.latency ?? 0, os: testResult.remoteOs || testResult.os || 'Linux' })
                        : t('testFail', { err: testResult.error || 'Connection timed out' })
                    )
                  : null,
                bootstrapResult
                  ? React.createElement(
                      'div',
                      {
                        className: 'drw-preview',
                        style: {
                          borderColor: bootstrapResult.ok ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)',
                          fontFamily: 'monospace',
                          fontSize: '11px',
                          whiteSpace: 'pre-wrap',
                          maxHeight: '200px',
                          overflowY: 'auto'
                        }
                      },
                      React.createElement('div', { style: { fontWeight: 600, marginBottom: '4px' } }, bootstrapResult.ok ? `✓ Bootstrap Succeeded (${bootstrapResult.durationMs}ms)` : `✕ Bootstrap Failed (code ${bootstrapResult.code || 'err'}): ${bootstrapResult.error || ''}`),
                      bootstrapResult.stdout ? React.createElement('div', null, bootstrapResult.stdout) : null,
                      bootstrapResult.stderr ? React.createElement('div', { style: { color: 'var(--dsw-alias-state-error-primary)' } }, bootstrapResult.stderr) : null
                    )
                  : null
              )
            : null,


          React.createElement('div', { style: { display: 'flex', gap: '8px', marginBottom: '8px' } },
            ['flat', 'environment', 'tag'].map((mode) => React.createElement('button', {
              key: mode,
              type: 'button',
              className: groupMode === mode ? 'drw-btn drw-btn-primary' : 'drw-btn',
              onClick: () => setGroupMode(mode)
            }, t(mode === 'flat' ? 'groupFlat' : mode === 'environment' ? 'groupEnvironment' : 'groupTag')))
          ),
          groupReport.length
            ? React.createElement('div', { className: 'drw-hint', role: 'status' },
                groupReport.map((item) => React.createElement('div', { key: item.id + (item.name || '') },
                  (item.name || item.id) + ': ' + (item.ok ? t('groupOnline', { latency: item.latencyMs || 0 }) : t('groupOffline', { err: item.error || '' }))
                ))
              )
            : null,

          // Profiles List Table
          profiles.length > 0
            ? React.createElement(
                'table',
                { className: 'drw-table' },
                React.createElement(
                  'thead',
                  null,
                  React.createElement(
                    'tr',
                    null,
                    React.createElement('th', null, t('nameCol')),
                    React.createElement('th', null, t('hostCol')),
                    React.createElement('th', null, t('portCol')),
                    React.createElement('th', null, t('pathCol')),
                    React.createElement('th', { style: { textAlign: 'right' } }, t('actionsCol'))
                  )
                ),
                React.createElement(
                  'tbody',
                  null,
                  sections.flatMap((section) => {
                    const header = groupMode === 'flat' ? [] : [
                      React.createElement('tr', { key: 'group-' + section.key },
                        React.createElement('td', { colSpan: 5 },
                          React.createElement('strong', null, section.key === 'ungrouped' ? t('groupUngrouped') : section.key),
                          ' ',
                          React.createElement('button', { type: 'button', className: 'drw-btn', onClick: () => testGroup(section.items) }, t('testGroup'))
                        )
                      )
                    ]
                    return header.concat(section.items.map((p) => {
                    const isAct = p.id === activeId
                    return React.createElement(
                      'tr',
                      { key: p.id },
                      React.createElement(
                        'td',
                        null,
                        React.createElement('span', { style: { fontWeight: 600 } }, p.name || 'Server'),
                        React.createElement(
                          'span',
                          { className: 'drw-badge', style: { marginLeft: '8px' } },
                          p.authType === 'password' ? '🔒 ' + t('fAuthPassShort') : p.authType === 'agent' ? t('fAuthAgentShort') : '🔑 ' + t('fAuthKeyShort')
                        ),
                        isAct
                          ? React.createElement('span', { className: 'drw-badge drw-badge-ok', style: { marginLeft: '6px' } }, t('activeBadge'))
                          : null
                      ),
                      React.createElement('td', { style: { fontFamily: 'monospace' } }, `${p.username || 'root'}@${p.host}`),
                      React.createElement('td', { style: { fontFamily: 'monospace' } }, p.port || 22),
                      React.createElement('td', { style: { fontFamily: 'monospace', fontSize: '12px' } }, p.remoteWorkspace || '—'),
                      React.createElement(
                        'td',
                        { style: { textAlign: 'right' } },
                        React.createElement(
                          'div',
                          { style: { display: 'inline-flex', gap: '6px' } },
                          !isAct
                            ? React.createElement(
                                'button',
                                {
                                  type: 'button',
                                  className: 'drw-btn',
                                  style: { fontSize: '11px', padding: '3px 8px' },
                                  onClick: () => handleSetActive(p.id)
                                },
                                t('pinBtn')
                              )
                            : null,
                          React.createElement(
                            'button',
                            {
                              type: 'button',
                              className: 'drw-btn',
                              style: { fontSize: '11px', padding: '3px 8px' },
                              onClick: () => {
                                setEditing({ ...p })
                                setTestResult(null)
                              }
                            },
                            t('editBtn')
                          ),
                          React.createElement(
                            'button',
                            {
                              type: 'button',
                              className: 'drw-btn drw-btn-danger',
                              style: { fontSize: '11px', padding: '3px 8px' },
                              onClick: () => handleDelete(p.id, p.name)
                            },
                            t('delBtn')
                          )
                        )
                      )
                    )
                  }))
                  })
                )
              )
            : !editing
            ? React.createElement('div', { style: { fontSize: '13px', color: 'var(--dsw-alias-label-secondary)' } }, t('noHosts'))
            : null
        )
      )
    }

    function SyncPanel(panel) {
    const {
        t,
        busy,
        activeProfile,
        handleSync,
        syncMsg,
        autoSync,
        setAutoSync,
        reportAction,
        setActionError,
      } = panel
      return (
        activeProfile
          ? React.createElement(
              'div',
              { className: 'drw-card' },
              React.createElement('div', { className: 'drw-card-title' }, t('syncTitle')),
              React.createElement('div', { className: 'drw-card-desc' }, t('syncDesc')),

              React.createElement(
                'div',
                { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--dsw-alias-bg-layer-2)', borderRadius: '8px', border: '1px solid var(--dsw-alias-border-l2)', marginBottom: '12px' } },
                React.createElement(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
                  React.createElement('span', { style: { fontWeight: 600, fontSize: '13px' } }, t('autoSyncTitle')),
                  React.createElement('span', { style: { fontSize: '11px', color: 'var(--dsw-alias-label-secondary)' } }, t('autoSyncDesc'))
                ),
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: `drw-btn ${autoSync ? 'drw-btn-primary' : ''}`,
                    style: { padding: '4px 12px', fontSize: '12px' },
                    onClick: async () => {
                      const next = !autoSync
                      try {
                        const res = await fetch('/dsh-remote-workspace/watcher/toggle', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ enabled: next })
                        })
                        const data = await reportAction(res)
                        if (data && data.ok) setAutoSync(data.autoSync)
                      } catch (err) {
                        setActionError(err && err.message ? err.message : t('actionFailed'))
                      }
                    }
                  },
                  autoSync ? '⚡ Active (ON)' : '⚪ Off'
                )
              ),

              React.createElement(
                'div',
                { className: 'drw-row' },
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'drw-btn',
                    disabled: !!busy || !activeProfile.remoteWorkspace || !activeProfile.localMirrorPath,
                    onClick: () => handleSync('pull')
                  },
                  busy === 'sync_pull' ? t('pulling') : t('pullBtn')
                ),
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'drw-btn',
                    disabled: !!busy || !activeProfile.remoteWorkspace || !activeProfile.localMirrorPath,
                    onClick: () => handleSync('push')
                  },
                  busy === 'sync_push' ? t('pushing') : t('pushBtn')
                )
              ),
              syncMsg
                ? React.createElement(
                    'div',
                    {
                      className: 'drw-preview',
                      style: {
                        borderColor: syncMsg.ok ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)'
                      }
                    },
                    syncMsg.text
                  )
                : null
            )
          : null
      )
    }

    function TunnelsPanel(panel) {
    const {
        t,
        busy,
        activeProfile,
        newTunnelLocal,
        setNewTunnelLocal,
        newTunnelRemote,
        setNewTunnelRemote,
        handleStartTunnel,
        tunnelMsg,
        tunnels,
        handleStopTunnel,
      } = panel
      return (
        React.createElement(
          'div',
          { className: 'drw-card' },
          React.createElement('div', { className: 'drw-card-title' }, t('tunnelsTitle')),
          React.createElement('div', { className: 'drw-card-desc' }, t('tunnelsDesc')),

          // Start tunnel inline row
          activeProfile
            ? React.createElement(
                'div',
                { className: 'drw-row', style: { alignItems: 'flex-end', background: 'var(--dsw-alias-bg-layer-2)', padding: '10px 12px', borderRadius: '8px' } },
                React.createElement(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '3px' } },
                  React.createElement('span', { className: 'drw-label' }, t('tLocalPort')),
                  React.createElement('input', {
                    className: 'drw-input',
                    style: { width: '120px' },
                    type: 'number',
                    value: newTunnelLocal,
                    onChange: (e) => setNewTunnelLocal(e.target.value)
                  })
                ),
                React.createElement('span', { style: { paddingBottom: '8px', color: 'var(--dsw-alias-label-secondary)' } }, '→'),
                React.createElement(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '3px' } },
                  React.createElement('span', { className: 'drw-label' }, t('tRemotePort')),
                  React.createElement('input', {
                    className: 'drw-input',
                    style: { width: '120px' },
                    type: 'number',
                    value: newTunnelRemote,
                    onChange: (e) => setNewTunnelRemote(e.target.value)
                  })
                ),
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'drw-btn drw-btn-primary',
                    disabled: busy === 'tunnel_open',
                    onClick: handleStartTunnel
                  },
                  busy === 'tunnel_open' ? t('tOpening') : t('tOpenBtn')
                )
              )
            : null,

          tunnelMsg
            ? React.createElement(
                'div',
                {
                  className: 'drw-preview',
                  style: {
                    borderColor: tunnelMsg.ok ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)'
                  }
                },
                tunnelMsg.text
              )
            : null,

          // Tunnels Table
          tunnels.length > 0
            ? React.createElement(
                'table',
                { className: 'drw-table' },
                React.createElement(
                  'thead',
                  null,
                  React.createElement(
                    'tr',
                    null,
                    React.createElement('th', null, t('tunnelsColId')),
                    React.createElement('th', null, t('tunnelsColRoute')),
                    React.createElement('th', { style: { textAlign: 'right' } }, t('tunnelsColActions'))
                  )
                ),
                React.createElement(
                  'tbody',
                  null,
                  tunnels.map((tun) =>
                    React.createElement(
                      'tr',
                      { key: tun.id },
                      React.createElement('td', { style: { fontFamily: 'monospace', fontSize: '12px' } }, tun.id),
                      React.createElement(
                        'td',
                        null,
                        React.createElement('span', { className: 'drw-badge drw-badge-ok' }, `127.0.0.1:${tun.localPort}`),
                        ' → ',
                        React.createElement('span', { className: 'drw-badge' }, `${tun.targetHost || '127.0.0.1'}:${tun.remotePort}`)
                      ),
                      React.createElement(
                        'td',
                        { style: { textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' } },
                        React.createElement(
                          'a',
                          {
                            href: `http://127.0.0.1:${tun.localPort}`,
                            target: '_blank',
                            rel: 'noreferrer',
                            className: 'drw-btn',
                            style: { fontSize: '11px', padding: '3px 8px', textDecoration: 'none' }
                          },
                          '🌐 Open'
                        ),
                        React.createElement(
                          'button',
                          {
                            type: 'button',
                            className: 'drw-btn drw-btn-danger',
                            style: { fontSize: '11px', padding: '3px 8px' },
                            onClick: () => handleStopTunnel(tun.id)
                          },
                          t('tStopBtn')
                        )
                      )
                    )
                  )
                )
              )
            : React.createElement('div', { style: { fontSize: '13px', color: 'var(--dsw-alias-label-secondary)' } }, t('tNoTunnels'))
        )
      )
    }

    function ClusterPanel(props) {
      const t = props.t
      const profiles = props.profiles || []
      const [command, setCommand] = React.useState('')
      const [environment, setEnvironment] = React.useState('')
      const [tag, setTag] = React.useState('')
      const [rows, setRows] = React.useState([])
      const [open, setOpen] = React.useState('')
      const [running, setRunning] = React.useState(false)
      const run = async () => {
        setRunning(true)
        try {
          const res = await fetch('/dsh-remote-workspace/cluster', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              command,
              environment,
              tags: tag ? [tag] : [],
              maxWorkers: 8
            })
          })
          const data = await res.json()
          setRows(data && data.results ? data.results : [])
        } catch (err) {
          setRows([])
        }
        setRunning(false)
      }
      return React.createElement('div', { className: 'drw-card' },
        React.createElement('div', { className: 'drw-card-title' }, t('clusterTitle')),
        React.createElement('div', { className: 'drw-grid-2' },
          React.createElement('input', { className: 'drw-input', placeholder: t('fEnvironment'), value: environment, onChange: (e) => setEnvironment(e.target.value) }),
          React.createElement('input', { className: 'drw-input', placeholder: t('fTags'), value: tag, onChange: (e) => setTag(e.target.value) })
        ),
        React.createElement('div', { style: { display: 'flex', gap: '8px', marginTop: '8px' } },
          React.createElement('input', { className: 'drw-input', placeholder: t('clusterCommand'), value: command, onChange: (e) => setCommand(e.target.value) }),
          React.createElement('button', { type: 'button', className: 'drw-btn drw-btn-primary', disabled: running || !command.trim(), onClick: run }, running ? t('clusterRunning') : t('clusterRun'))
        ),
        React.createElement('div', { className: 'drw-hint' }, t('clusterCount', { count: profiles.length })),
        rows.map((row, index) => React.createElement('div', { key: (row.alias || '') + index, className: 'drw-field' },
          React.createElement('button', { type: 'button', className: 'drw-btn', onClick: () => setOpen(open === String(index) ? '' : String(index)) },
            (row.alias || row.host) + ' ' + (row.success ? t('clusterOk') : t('clusterFail')) + ' ' + (row.durationMs || 0) + ' ms'
          ),
          open === String(index)
            ? React.createElement('pre', { className: 'drw-term-body' }, row.error || row.stdout || row.stderr || '')
            : null
        ))
      )
    }

    function SettingsView(props) {
      const [activeTab, setActiveTab] = React.useState('profiles')
      const [healthData, setHealthData] = React.useState(null)
      const [autoSync, setAutoSync] = React.useState(false)

      const t = props.t || (props.locale === 'zh' ? makeT(zh, en) : makeT(en, zh))
      const [profiles, setProfiles] = React.useState([])
      const [activeId, setActiveId] = React.useState(null)
      const [tunnels, setTunnels] = React.useState([])
      const [editing, setEditing] = React.useState(null)
      const [busy, setBusy] = React.useState(null)
      const [testResult, setTestResult] = React.useState(null)
      const [actionError, setActionError] = React.useState('')
      const [authPrompts, setAuthPrompts] = React.useState([])
      const [authAnswers, setAuthAnswers] = React.useState({})
      const [importReport, setImportReport] = React.useState(null)
      const [syncMsg, setSyncMsg] = React.useState(null)
      const [tunnelMsg, setTunnelMsg] = React.useState(null)
      const [showPassword, setShowPassword] = React.useState(false)
      const [terminalFont, setTerminalFont] = React.useState('')
      const [showHeaderIndicator, setShowHeaderIndicator] = React.useState(() => {
        if (typeof localStorage !== 'undefined') {
          const cached = localStorage.getItem('drw_show_header_indicator')
          if (cached !== null) return cached === 'true'
        }
        return true
      })

      // Tunnel creation inputs
      const [newTunnelLocal, setNewTunnelLocal] = React.useState('3000')
      const [newTunnelRemote, setNewTunnelRemote] = React.useState('3000')

      // Remote Directory Browser State
      const [browserOpen, setBrowserOpen] = React.useState(false)
      const [browserPath, setBrowserPath] = React.useState('/')
      const [browserEntries, setBrowserEntries] = React.useState([])
      const [browserLoading, setBrowserLoading] = React.useState(false)


      function actionErrorText(status, data) {
        if (status >= 200 && status < 300 && data && data.ok !== false) return ''
        if (data && typeof data.error === 'string' && data.error) return data.error
        return 'HTTP ' + status
      }

      const reportAction = async (res) => {
        let data = null
        try { data = await res.json() } catch (err) { data = null }
        const text = actionErrorText(res.status, data)
        setActionError(text ? ((data && data.error) ? text : t('actionFailed')) : '')
        return text ? null : data
      }

      const loadInFlight = React.useRef(false)

      const loadState = async (force) => {
        const hidden = typeof document !== 'undefined' && document.hidden
        if (!force && !shouldPoll({ hidden, inFlight: loadInFlight.current })) return
        loadInFlight.current = true
        try {
          const res = await fetch('/dsh-remote-workspace/state')
          const data = await reportAction(res)
          if (data && data.ok) {
            setProfiles(data.profiles || [])
            setActiveId(data.activeId || null)
            setTunnels(data.tunnels || [])
            setAutoSync(Boolean(data.autoSync))
            setAuthPrompts(data.authPrompts || [])
            setTerminalFont(data.terminalFontFamily || '')
            applyTerminalFont(data.terminalFontFamily || '')
            if (data.showHeaderIndicator !== undefined) {
              const nextInd = Boolean(data.showHeaderIndicator)
              setShowHeaderIndicator(nextInd)
              try {
                if (typeof localStorage !== 'undefined') {
                  localStorage.setItem('drw_show_header_indicator', String(nextInd))
                }
              } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }
            }
            try {
              const formScope = props?.ctx?.configForms?.get ? props.ctx.configForms.get(NS) : null
              if (formScope && typeof formScope.getSnapshot === 'function') {
                const snap = formScope.getSnapshot()
                if (snap && snap.value && typeof snap.value.showHeaderIndicator === 'boolean') {
                  setShowHeaderIndicator(snap.value.showHeaderIndicator)
                }
              }
            } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }
            if (data.activeId) {
              fetch(`/dsh-remote-workspace/health?profileId=${data.activeId}`).then(r => r.json()).then(h => { if (h.ok) setHealthData(h.health) }).catch((_err) => { console.debug('dsh-remote-workspace: best-effort', _err && _err.message || _err); })
            }
          }
        } catch (err) {
          setActionError(err && err.message ? err.message : t('actionFailed'))
        } finally {
          loadInFlight.current = false
        }
      }

      React.useEffect(() => {
        ensureCss()
        loadState(true)
        const timer = setInterval(() => loadState(false), 2000)
        const onVisible = () => {
          if (typeof document !== 'undefined' && !document.hidden) loadState(true)
        }
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible)
        return () => {
          clearInterval(timer)
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible)
        }
      }, [])


      const toggleHeaderIndicator = async (val) => {
        const nextVal = Boolean(val)
        setShowHeaderIndicator(nextVal)
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem('drw_show_header_indicator', String(nextVal))
          }
        } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('drw-header-indicator-change', {
            detail: { showHeaderIndicator: nextVal }
          }))
        }

        // Save via DSH configForms for persistent profile storage across restarts (#147)
        try {
          const formScope = props?.ctx?.configForms?.get ? props.ctx.configForms.get(NS) : null
          if (formScope && typeof formScope.set === 'function') {
            await formScope.set('showHeaderIndicator', nextVal)
          }
        } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }

        try {
          const res = await fetch('/dsh-remote-workspace/settings/header-indicator', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ visible: nextVal })
          })
          const data = await reportAction(res)
          if (data && data.ok) {
            setShowHeaderIndicator(Boolean(data.showHeaderIndicator))
          }
        } catch (err) {
          setActionError(err && err.message ? err.message : t('actionFailed'))
        }
      }

      const saveTerminalFont = async () => {
        try {
          const res = await fetch('/dsh-remote-workspace/terminal/font', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fontFamily: terminalFont })
          })
          const data = await reportAction(res)
          if (data && data.ok) {
            setTerminalFont(data.terminalFontFamily || '')
            applyTerminalFont(data.terminalFontFamily || '')
          }
        } catch (err) {
          setActionError(err && err.message ? err.message : t('actionFailed'))
        }
      }

      const submitAuth = async (prompt) => {
        const answers = (prompt.prompts || []).map((_, index) => authAnswers[prompt.profileId + ':' + index] || '')
        try {
          const res = await fetch('/dsh-remote-workspace/auth/keyboard', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: prompt.profileId, answers })
          })
          const data = await reportAction(res)
          if (data) await loadState()
        } catch (err) {
          setActionError(err && err.message ? err.message : t('actionFailed'))
        }
      }

      const handleSave = async (profile) => {
        setBusy('saving')
        try {
          const res = await fetch('/dsh-remote-workspace/profiles/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profile)
          })
          const data = await reportAction(res)
          if (data) {
            setEditing(null)
            setBrowserOpen(false)
            setTestResult(null)
            await loadState()
          }
        } catch (err) {
          setActionError(err && err.message ? err.message : t('actionFailed'))
        }
        setBusy(null)
      }

      const handleDelete = async (id, name) => {
        if (!confirm(t('delConfirm', { name: name || id }))) return
        try {
          const res = await fetch('/dsh-remote-workspace/profiles/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
          })
          const data = await reportAction(res)
          if (data) {
            if (editing && editing.id === id) setEditing(null)
            await loadState()
          }
        } catch (err) {
          setActionError(err && err.message ? err.message : t('actionFailed'))
        }
      }

      const handleSetActive = async (id) => {
        try {
          const res = await fetch('/dsh-remote-workspace/profiles/active', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
          })
          const data = await reportAction(res)
          if (data) await loadState()
        } catch (err) {
          setActionError(err && err.message ? err.message : t('actionFailed'))
        }
      }

      const handleTest = async (prof) => {
        setBusy('testing')
        setTestResult(null)
        try {
          const res = await fetch('/dsh-remote-workspace/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(prof)
          })
          const data = await res.json()
          setTestResult(data)
        } catch (err) {
          setTestResult({ ok: false, error: err.message })
        }
        setBusy(null)
      }

      const openDirectoryBrowser = async (initialPath) => {
        setBrowserOpen(true)
        const target = initialPath && initialPath.startsWith('/') ? initialPath : '/'
        await fetchRemoteDir(target)
      }

      const fetchRemoteDir = async (dirPath) => {
        setBrowserLoading(true)
        try {
          const res = await fetch('/dsh-remote-workspace/browse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profile: editing, remotePath: dirPath })
          })
          const data = await reportAction(res)
          if (data && data.ok) {
            setBrowserPath(data.currentPath || dirPath)
            setBrowserEntries(data.entries || [])
          }
        } catch (err) {
          setActionError(err && err.message ? err.message : t('actionFailed'))
        }
        setBrowserLoading(false)
      }

      const handleSync = async (direction) => {
        setBusy(`sync_${direction}`)
        setSyncMsg(null)
        try {
          const res = await fetch('/dsh-remote-workspace/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ direction })
          })
          const data = await res.json()
          if (data.ok) {
            const count = (direction === 'push' ? data.pushed?.length : data.pulled?.length) || 0
            if (data.conflicts && data.conflicts.length > 0) {
              setSyncMsg({ ok: false, text: t('syncConflict', { count: data.conflicts.length }) })
            } else if (data.errors && data.errors.length > 0) {
              setSyncMsg({ ok: false, text: t('syncErrors', { count: data.errors.length }) })
            } else {
              setSyncMsg({ ok: true, text: t('syncOk', { count }) })
            }
          } else {
            setSyncMsg({ ok: false, text: t('syncErr', { err: data.error || 'Unknown error' }) })
          }
        } catch (err) {
          setSyncMsg({ ok: false, text: t('syncErr', { err: err.message }) })
        }
        setBusy(null)
      }

      const handleStartTunnel = async () => {
        if (!activeId) return
        setBusy('tunnel_open')
        setTunnelMsg(null)
        try {
          const res = await fetch('/dsh-remote-workspace/tunnels/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileId: activeId,
              localPort: newTunnelLocal,
              remotePort: newTunnelRemote
            })
          })
          const data = await res.json()
          if (data.ok) {
            setTunnelMsg({ ok: true, text: t('tOpenOk', { localPort: newTunnelLocal, remotePort: newTunnelRemote }) })
            await loadState()
          } else {
            setTunnelMsg({ ok: false, text: t('tOpenErr', { err: data.error || 'Failed' }) })
          }
        } catch (err) {
          setTunnelMsg({ ok: false, text: t('tOpenErr', { err: err.message }) })
        }
        setBusy(null)
      }

      const handleStopTunnel = async (tunnelId) => {
        try {
          const res = await fetch('/dsh-remote-workspace/tunnels/stop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tunnelId })
          })
          const data = await reportAction(res)
          if (data) await loadState()
        } catch (err) {
          setActionError(err && err.message ? err.message : t('actionFailed'))
        }
      }

      const activeProfile = profiles.find((p) => p.id === activeId)

      const handleImport = async () => {
        try {
          const res = await fetch('/dsh-remote-workspace/profiles/import-ssh-config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{}'
          })
          const data = await reportAction(res)
          if (data) {
            setImportReport(data)
            await loadState()
          }
        } catch (err) {
          setActionError(err && err.message ? err.message : t('actionFailed'))
        }
      }

      const skipReason = (reason) => {
        if (reason === 'wildcard') return t('skipWildcard')
        if (reason === 'match') return t('skipMatch')
        if (reason === 'duplicate') return t('skipDuplicate')
        if (reason === 'missing-include') return t('skipMissing')
        return reason
      }

      return React.createElement(
        'div',
        { className: 'drw-page' },

        // Header with Live Badges (ClineBot Style)
        React.createElement(
          'div',
          { className: 'drw-header' },
          React.createElement(
            'div',
            { className: 'drw-header-top' },
            React.createElement('div', { className: 'drw-page-title' }, '🌐 ' + t('title')),
            React.createElement(
              'div',
              { className: 'drw-header-badges' },
              activeProfile
                ? React.createElement('span', { className: 'drw-badge drw-badge-ok' }, t('badgeOnline', { name: activeProfile.name || activeProfile.host, latency: testResult?.latencyMs ?? 15 }))
                : React.createElement('span', { className: 'drw-badge drw-badge-warn' }, t('badgeOffline')),
              activeProfile
                ? React.createElement('span', { className: 'drw-badge' }, activeProfile.authType === 'password' ? t('badgePassword') : t('badgeKey'))
                : null,
              React.createElement('span', { className: `drw-badge ${tunnels.length > 0 ? 'drw-badge-ok' : ''}` }, t('badgeTunnels', { count: tunnels.length }))
            )
          ),
          React.createElement('div', { className: 'drw-page-sub' }, t('subtitle')),
          actionError
            ? React.createElement('div', { className: 'drw-badge drw-badge-err', role: 'alert' }, actionError)
            : null
        ),



        authPrompts.length
          ? React.createElement(
              'div',
              { className: 'drw-card', role: 'dialog', 'aria-label': t('authPromptTitle') },
              React.createElement('div', { className: 'drw-page-title' }, t('authPromptTitle')),
              authPrompts.map((prompt) => React.createElement(
                'div',
                { key: prompt.profileId, className: 'drw-field' },
                prompt.instructions
                  ? React.createElement('span', { className: 'drw-hint' }, prompt.instructions)
                  : null,
                (prompt.prompts || []).map((field, index) => React.createElement('input', {
                  key: index,
                  className: 'drw-input',
                  type: field.echo ? 'text' : 'password',
                  placeholder: field.prompt || t('authPromptCode'),
                  value: authAnswers[prompt.profileId + ':' + index] || '',
                  onChange: (e) => setAuthAnswers({ ...authAnswers, [prompt.profileId + ':' + index]: e.target.value })
                })),
                React.createElement('button', {
                  type: 'button',
                  className: 'drw-btn drw-btn-primary',
                  onClick: () => submitAuth(prompt)
                }, t('authPromptSubmit'))
              ))
            )
          : null,


        React.createElement(
          'div',
          { className: 'drw-card' },
          React.createElement('button', { type: 'button', className: 'drw-btn', onClick: handleImport }, t('btnImportSsh')),
          importReport
            ? React.createElement(
                'div',
                { className: 'drw-hint', role: 'status' },
                t('importAdded', { count: importReport.count || 0 }),
                (importReport.skipped || []).map((item, index) => React.createElement('div', { key: index }, (item.name || '') + ': ' + skipReason(item.reason)))
              )
            : null
        ),


        React.createElement('div', { className: 'drw-card', 'data-drw-setting': 'header-indicator' },
          React.createElement('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' } },
            React.createElement('div', null,
              React.createElement('label', { className: 'drw-label', style: { marginBottom: '2px', cursor: 'pointer' }, htmlFor: 'drw-toggle-header-ind' }, t('fShowHeaderIndicator')),
              React.createElement('div', { className: 'drw-hint' }, t('fShowHeaderIndicatorHint'))
            ),
            React.createElement('input', {
              id: 'drw-toggle-header-ind',
              type: 'checkbox',
              checked: showHeaderIndicator,
              onChange: (e) => toggleHeaderIndicator(e.target.checked),
              style: { cursor: 'pointer', width: '18px', height: '18px', accentColor: 'var(--dsw-alias-brand, currentColor)' }
            })
          )
        ),

        React.createElement('div', { className: 'drw-card' },
          React.createElement('label', { className: 'drw-label' }, t('fTerminalFont')),
          React.createElement('div', { style: { display: 'flex', gap: '8px' } },
            React.createElement('input', {
              className: 'drw-input',
              type: 'text',
              value: terminalFont,
              placeholder: 'ui-monospace, Consolas, monospace',
              onChange: (e) => setTerminalFont(e.target.value)
            }),
            React.createElement('button', { type: 'button', className: 'drw-btn', onClick: saveTerminalFont }, t('btnSave'))
          ),
          React.createElement('div', { className: 'drw-hint' }, t('fTerminalFontHint'))
        ),

        React.createElement('div', { style: { display: 'flex', gap: '8px' } },
          React.createElement('button', { type: 'button', className: activeTab === 'profiles' ? 'drw-btn drw-btn-primary' : 'drw-btn', onClick: () => setActiveTab('profiles') }, t('tabProfiles')),
          React.createElement('button', { type: 'button', className: activeTab === 'cluster' ? 'drw-btn drw-btn-primary' : 'drw-btn', onClick: () => setActiveTab('cluster') }, t('tabCluster'))
          , React.createElement('button', { type: 'button', className: activeTab === 'files' ? 'drw-btn drw-btn-primary' : 'drw-btn', onClick: () => setActiveTab('files') }, t('tabFiles'))
        ),
        activeTab === 'cluster'
          ? React.createElement(ClusterPanel, { t, profiles })
          : activeTab === 'files'
            ? React.createElement(ExplorerTab, { t, activeProfile })
            : React.createElement(ProfilesPanel, { t, editing, setEditing, setTestResult, profiles, activeId, busy, handleSave, testResult, handleTest, handleSetActive, handleDelete, browserOpen, setBrowserOpen, browserPath, browserEntries, browserLoading, openDirectoryBrowser, fetchRemoteDir, showPassword, setShowPassword }),


        // Section 2: Active Connection Diagnostics (ClineBot Card 4 style)
        activeProfile
          ? React.createElement(
              'div',
              { className: 'drw-card' },
              React.createElement(
                'div',
                { className: 'drw-card-title' },
                React.createElement('span', null, t('diagTitle')),
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'drw-btn',
                    style: { fontSize: '11px', padding: '3px 9px' },
                    disabled: busy === 'testing',
                    onClick: () => handleTest(activeProfile)
                  },
                  busy === 'testing' ? t('testing') : t('diagProbeBtn')
                )
              ),
              React.createElement('div', { className: 'drw-card-desc' }, t('diagDesc')),
              React.createElement(
                'div',
                { className: 'drw-grid-4' },
                React.createElement(
                  'div',
                  { className: 'drw-stat-box' },
                  React.createElement('div', { className: 'drw-stat-val' }, activeProfile.name || activeProfile.host),
                  React.createElement('div', { className: 'drw-stat-lbl' }, `SSH: ${activeProfile.username}@${activeProfile.host}:${activeProfile.port || 22}`)
                ),
                React.createElement(
                  'div',
                  { className: 'drw-stat-box' },
                  React.createElement('div', { className: 'drw-stat-val' }, activeProfile.remoteWorkspace || '—'),
                  React.createElement('div', { className: 'drw-stat-lbl' }, 'Remote Workspace')
                ),
                React.createElement(
                  'div',
                  { className: 'drw-stat-box' },
                  React.createElement('div', { className: 'drw-stat-val' }, activeProfile.localMirrorPath || '—'),
                  React.createElement('div', { className: 'drw-stat-lbl' }, 'Local Mirror Path')
                ),
                React.createElement(
                  'div',
                  { className: 'drw-stat-box' },
                  React.createElement('div', { className: 'drw-stat-val', style: { color: 'var(--dsw-alias-state-success-primary)' } }, 'Ready ✓'),
                  React.createElement('div', { className: 'drw-stat-lbl' }, activeProfile.authType === 'password' ? 'Password Auth' : 'SSH Key Auth')
                )
              )
            )
          : null,


        React.createElement(SyncPanel, { t, busy, activeProfile, handleSync, syncMsg, autoSync, setAutoSync, reportAction, setActionError }),

        React.createElement(TunnelsPanel, { t, busy, activeProfile, newTunnelLocal, setNewTunnelLocal, newTunnelRemote, setNewTunnelRemote, handleStartTunnel, tunnelMsg, tunnels, handleStopTunnel }),

      )
    }

    // Accordion item for Settings -> Plugins section

    function UpdaterSection(props) {
      const t = props.t || ((k) => k);
      const [updateStatus, setUpdateStatus] = React.useState(null);
      const [loading, setLoading] = React.useState(false);
      const [updating, setUpdating] = React.useState(false);
      const [msg, setMsg] = React.useState(null);

      const checkUpdate = React.useCallback(async () => {
        setLoading(true);
        setMsg(null);
        try {
          const res = await fetch('/dsh-remote-workspace/update', {
            headers: { accept: 'application/json' },
            cache: 'no-store'
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          setUpdateStatus(data);
        } catch (e) {
          setMsg({ ok: false, text: (t('updateFailed') || 'Failed: ') + (e?.message || String(e)) });
        } finally {
          setLoading(false);
        }
      }, [t]);

      const doUpdate = async () => {
        setUpdating(true);
        setMsg(null);
        try {
          const res = await fetch('/dsh-remote-workspace/update', {
            method: 'POST',
            headers: {
              'x-dsh-plugin-update': '1',
              'content-type': 'application/json'
            }
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
          setUpdateStatus(data);
          if (data.restartRequired) {
            setMsg({ ok: true, text: t('restartRequired') });
          }
        } catch (e) {
          setMsg({ ok: false, text: (t('updateFailed') || 'Update failed: ') + (e?.message || String(e)) });
        } finally {
          setUpdating(false);
        }
      };

      React.useEffect(() => {
        checkUpdate();
      }, [checkUpdate]);

      return React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            marginBottom: '14px',
            borderRadius: '8px',
            background: 'var(--dsw-alias-bg-layer-2)',
            border: '1px solid var(--dsw-alias-border-l2)',
            fontSize: '13px'
          }
        },
        React.createElement(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
          React.createElement('span', null, '📦'),
          React.createElement(
            'div',
            null,
            React.createElement('span', { style: { fontWeight: 500 } }, (updateStatus?.currentVersion ? 'v' + updateStatus.currentVersion : t('versionUnknown'))),
            updateStatus?.updateAvailable
              ? React.createElement('span', { style: { marginLeft: '8px', color: 'var(--dsw-alias-state-warn-primary)' } }, '→ v' + updateStatus.latestVersion)
              : null,
            msg
              ? React.createElement('div', { style: { fontSize: '11px', marginTop: '3px', color: msg.ok ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary, var(--dsw-alias-state-danger-primary))' } }, msg.text)
              : null
          )
        ),
        React.createElement(
          'div',
          { style: { display: 'flex', gap: '8px' } },
          updateStatus?.updateAvailable
            ? React.createElement(
                'button',
                {
                  type: 'button',
                  className: 'drw-btn drw-btn-primary',
                  disabled: updating,
                  onClick: doUpdate,
                  style: { fontSize: '12px', padding: '4px 10px' }
                },
                updating ? t('updating') : t('updateNow')
              )
            : React.createElement(
                'button',
                {
                  type: 'button',
                  className: 'drw-btn',
                  disabled: loading,
                  onClick: checkUpdate,
                  style: { fontSize: '12px', padding: '4px 10px' }
                },
                loading ? t('checking') : (updateStatus?.updateAvailable === false ? t('upToDate') : t('checkUpdate'))
              )
        )
      );
    }

    function PluginCard(props) {
      const page = !!(props && props.view === 'page')
      const [open, setOpen] = React.useState(!!page)
      const t = props.t || (props.locale === 'zh' ? makeT(zh, en) : makeT(en, zh))

      const [conn, setConn] = React.useState('loading')
      const configForm = (props && props.ctx && props.ctx.configForms && typeof props.ctx.configForms.get === 'function')
        ? props.ctx.configForms.get(NS)
        : null;


      React.useEffect(() => {
        ensureCss()
      }, [])

      React.useEffect(() => {
        let cancelled = false
        fetch('/dsh-remote-workspace/state')
          .then((res) => {
            if (!res.ok) throw new Error('HTTP ' + res.status)
            return res.json()
          })
          .then((data) => {
            if (cancelled) return
            if (!data || data.ok === false) {
              setConn('error')
              return
            }
            const active = (data.profiles || []).find((item) => item.id === data.activeId)
            setConn(active ? 'ready' : 'empty')
          })
          .catch(() => {
            if (!cancelled) setConn('error')
          })
        return () => { cancelled = true }
      }, [])

      // Row seat (plugins.row.config): the host page draws title/icon/crumb and the
      // padding, so the summary is a one-liner and the page drops our card chrome.
      if (props && props.view === 'summary') {
        return React.createElement('span', { style: { fontSize: '13px', color: 'var(--dsw-alias-label-secondary)' } }, t('subtitle'))
      }

      return React.createElement(
        page ? 'div' : 'li',
        { className: page ? 'drw-page' : 'drw-card', style: page ? undefined : { listStyle: 'none', marginBottom: '12px' } },
        React.createElement(
          'button',
          {
            type: 'button',
            style: {
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: page ? 'none' : 'flex',
              alignItems: 'center',
              width: '100%',
              padding: 0,
              textAlign: 'left',
            },
            'aria-expanded': page ? true : open,
            onClick: () => setOpen((v) => !v),
          },
          React.createElement('span', { style: { fontSize: '20px', marginRight: '12px' } }, '🌐'),
          React.createElement(
            'div',
            { style: { flex: 1 } },
            React.createElement('div', { style: { fontWeight: 600, fontSize: '15px', color: 'var(--dsw-alias-label-primary)' } }, t('title')),
            React.createElement('div', { style: { fontSize: '13px', color: 'var(--dsw-alias-label-secondary)' } }, t('subtitle'))
          ),
          React.createElement('span', {
            className: 'drw-badge ' + (
              conn === 'ready' ? 'drw-badge-ok'
                : conn === 'error' ? 'drw-badge-err'
                  : conn === 'empty' ? 'drw-badge-warn' : ''
            ),
            style: { marginRight: '14px' }
          }, t(
            conn === 'ready' ? 'statusReady'
              : conn === 'error' ? 'statusError'
                : conn === 'empty' ? 'statusEmpty' : 'statusLoading'
          )),
          React.createElement(
            'span',
            { style: { transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .16s' } },
            React.createElement(ChevronIcon || FallbackChevron)
          )
        ),
        (page || open)
          ? React.createElement(
              'div',
              { style: { marginTop: '16px', borderTop: '1px solid var(--dsw-alias-border-l2)', paddingTop: '16px' } },
              React.createElement(React.Fragment, null, React.createElement(UpdaterSection, props), React.createElement(SettingsView, props))
            )
          : null
      )
    }

    function RemoteWorkspaceChip(props) {
      ensureCss()
      const [activeHost, setActiveHost] = React.useState(null)
      const [visible, setVisible] = React.useState(() => {
        try {
          if (typeof localStorage !== 'undefined') {
            const cached = localStorage.getItem('drw_show_header_indicator')
            if (cached !== null) return cached === 'true'
          }
        } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }
        return true
      })

      React.useEffect(() => {
        let alive = true

        // 1. Sync from configForms snapshot if available
        try {
          const formScope = props?.ctx?.configForms?.get ? props.ctx.configForms.get(NS) : null
          if (formScope && typeof formScope.getSnapshot === 'function') {
            const snap = formScope.getSnapshot()
            if (snap && snap.value && typeof snap.value.showHeaderIndicator === 'boolean') {
              setVisible(snap.value.showHeaderIndicator)
              try {
                if (typeof localStorage !== 'undefined') {
                  localStorage.setItem('drw_show_header_indicator', String(snap.value.showHeaderIndicator))
                }
              } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }
            }
          }
        } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }

        // 2. Sync from backend /state
        const updateFromState = (d) => {
          if (!alive) return
          if (d && d.ok) {
            if (d.showHeaderIndicator !== undefined) {
              const nextVis = Boolean(d.showHeaderIndicator)
              setVisible(nextVis)
              try {
                if (typeof localStorage !== 'undefined') {
                  localStorage.setItem('drw_show_header_indicator', String(nextVis))
                }
              } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }
            }
            if (d.activeId && d.profiles) {
              const f = d.profiles.find((p) => p.id === d.activeId)
              setActiveHost(f ? (f.name || f.host) : null)
            } else {
              setActiveHost(null)
            }
          }
        }

        fetch('/dsh-remote-workspace/state')
          .then((r) => r.json())
          .then(updateFromState)
          .catch((_err) => { console.debug('dsh-remote-workspace: best-effort', _err && _err.message || _err); })

        // 3. Listen to reactive window events
        const onEvent = (e) => {
          if (e && e.detail && typeof e.detail.showHeaderIndicator === 'boolean') {
            const nextVis = e.detail.showHeaderIndicator
            setVisible(nextVis)
            try {
              if (typeof localStorage !== 'undefined') {
                localStorage.setItem('drw_show_header_indicator', String(nextVis))
              }
            } catch (_) { console.debug('dsh-remote-workspace: best-effort', _ && _.message || _); }
          }
        }

        if (typeof window !== 'undefined') {
          window.addEventListener('drw-header-indicator-change', onEvent)
        }

        return () => {
          alive = false
          if (typeof window !== 'undefined') {
            window.removeEventListener('drw-header-indicator-change', onEvent)
          }
        }
      }, [props?.ctx])

      if (!visible) return null

      return React.createElement(
        'div',
        {
          'data-drw-header-indicator': '',
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '2px 8px',
            fontSize: '11px',
            fontFamily: 'monospace',
            borderRadius: '999px',
            border: '1px solid var(--dsw-alias-border-l2)',
            background: 'var(--dsw-alias-bg-layer-1)',
            color: activeHost ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-label-secondary)',
            cursor: 'pointer'
          },
          onClick: () => {
            if (typeof document !== 'undefined') {
              const entry = document.querySelector('[data-drw-entry]')
              if (entry) entry.click()
            }
          }
        },
        React.createElement('span', null, '🌐'),
        React.createElement('span', null, activeHost ? `SSH: ${activeHost}` : 'SSH: Local')
      )
    }

function drwGetLayout(ctx) {
  try { if (ctx && typeof ctx.get === 'function') { const l = ctx.get('layout'); if (l) return l; } } catch (_) { if (typeof console !== 'undefined' && console.debug) console.debug(_); /* optional layout */ }
  try { return (ctx && ctx.layout) || null; } catch (_) { return null; }
}
    const DRW_ACTIVE = 'data-drw-active'
    const DRW_VIEW = 'data-drw-view'
    const DRW_ENTRY = 'data-drw-entry'
    const DRW_PANEL = 'remote-workspace'
    const DRW_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"></rect><path d="M8 20h8"></path><path d="M12 16v4"></path></svg>'

    function workspaceTranslator(ctx) {
      let lang = ''
      try {
        lang = ctx && ctx.locale && typeof ctx.locale.getLocale === 'function' ? ctx.locale.getLocale() : ''
      } catch (err) { lang = '' }
      if (typeof lang === 'string' && (lang === 'zh' || lang.indexOf('zh') === 0)) return makeT(zh, en)
      return makeT(en, zh)
    }

    function WorkspaceScreen(props) {
      const t = workspaceTranslator(props.ctx)
      const [tab, setTab] = React.useState('hosts')
      const [profiles, setProfiles] = React.useState([])
      const [activeId, setActiveId] = React.useState('')
      const [tunnels, setTunnels] = React.useState([])
      const [localPort, setLocalPort] = React.useState('3000')
      const [remotePort, setRemotePort] = React.useState('3000')
      const [tunnelMsg, setTunnelMsg] = React.useState(null)
      const [busy, setBusy] = React.useState(null)
      const activeProfile = profiles.find((item) => item.id === activeId) || null

      const loadState = async () => {
        try {
          const res = await fetch('/dsh-remote-workspace/state')
          const data = await res.json()
          if (data && data.ok) {
            setProfiles(data.profiles || [])
            setActiveId(data.activeId || '')
            setTunnels(data.tunnels || [])
          }
        } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
      }

      React.useEffect(() => {
        ensureCss()
        loadState()
      }, [])

      const startTunnel = async () => {
        if (!activeId) return
        setBusy('tunnel_open')
        try {
          const res = await fetch('/dsh-remote-workspace/tunnels/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: activeId, localPort, remotePort })
          })
          const data = await res.json()
          setTunnelMsg(data && data.ok
            ? { ok: true, text: t('tOpenOk', { localPort, remotePort }) }
            : { ok: false, text: t('tOpenErr', { err: (data && data.error) || 'Failed' }) })
          if (data && data.ok) await loadState()
        } catch (err) {
          setTunnelMsg({ ok: false, text: t('tOpenErr', { err: err.message }) })
        }
        setBusy(null)
      }

      const stopTunnel = async (tunnelId) => {
        setBusy('tunnel_stop')
        try {
          await fetch('/dsh-remote-workspace/tunnels/stop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tunnelId })
          })
          await loadState()
        } catch (err) { console.debug('dsh-remote-workspace: best-effort', err && err.message || err); }
        setBusy(null)
      }

      const tabs = [
        ['hosts', 'wsHosts'],
        ['terminal', 'wsTerminal'],
        ['files', 'wsFiles'],
        ['docker', 'wsDocker'],
        ['tunnels', 'wsTunnels'],
        ['cluster', 'wsCluster']
      ]

      return React.createElement('div', { className: 'drw-ws', 'data-drw-main-screen': '' },
        React.createElement('div', { className: 'drw-ws-bar' },
          React.createElement('button', { type: 'button', className: 'drw-btn', onClick: () => props.onClose && props.onClose() }, t('wsBack')),
          tabs.map(([id, key]) => React.createElement('button', {
            key: id,
            type: 'button',
            className: tab === id ? 'drw-btn drw-btn-primary' : 'drw-btn',
            onClick: () => setTab(id)
          }, t(key)))
        ),
        React.createElement('div', { className: 'drw-ws-panel', hidden: tab !== 'hosts' }, React.createElement(SettingsView, props)),
        React.createElement('div', { className: 'drw-ws-panel', hidden: tab !== 'terminal' }, React.createElement(TerminalTab, { t, activeProfile })),
        React.createElement('div', { className: 'drw-ws-panel', hidden: tab !== 'files' }, React.createElement(ExplorerTab, { t, activeProfile, profiles, onRefreshState: loadState })),
        React.createElement('div', { className: 'drw-ws-panel', hidden: tab !== 'docker' }, React.createElement(ContainersTab, { t, activeProfile })),
        React.createElement('div', { className: 'drw-ws-panel', hidden: tab !== 'tunnels' }, React.createElement(TunnelsPanel, {
          t, busy, activeProfile, tunnelMsg, tunnels,
          newTunnelLocal: localPort, setNewTunnelLocal: setLocalPort,
          newTunnelRemote: remotePort, setNewTunnelRemote: setRemotePort,
          handleStartTunnel: startTunnel, handleStopTunnel: stopTunnel
        })),
        React.createElement('div', { className: 'drw-ws-panel', hidden: tab !== 'cluster' }, React.createElement(ClusterPanel, { t, profiles }))
      )
    }

    function RemoteWorkspaceNavIcon(props) {
      const size = (props && props.size) || 16
      return React.createElement('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: '2',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        'data-dsh-panel-entry': 'remote-workspace'
      },
        React.createElement('rect', { x: 3, y: 4, width: 18, height: 12, rx: 2 }),
        React.createElement('path', { d: 'M8 20h8' }),
        React.createElement('path', { d: 'M12 16v4' })
      )
    }

    function createWorkspaceToggle() {
      let open = false
      const listeners = new Set()
      return {
        isOpen() { return open },
        set(next) {
          open = Boolean(next)
          listeners.forEach((fn) => fn(open))
        },
        toggle() { this.set(!open) },
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
      }
    }

    function createNavEntry(label, onToggle) {
      const item = document.createElement('div')
      item.className = 'drw-nav-entry panelEntry panelEntryWide'
      item.setAttribute(DRW_ENTRY, '')
      item.setAttribute('data-dsh-plugin', 'dsh-remote-workspace')
      item.setAttribute('data-dsh-part', 'sidebar-entry')

      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'drw-nav-row panelRow'
      btn.setAttribute('aria-label', label)
      btn.setAttribute('title', label)

      const glyph = document.createElement('span')
      glyph.className = 'drw-nav-glyph panelGlyph'
      glyph.setAttribute('aria-hidden', 'true')
      glyph.innerHTML = DRW_ICON

      const title = document.createElement('span')
      title.className = 'drw-nav-title panelTitle wide'
      title.textContent = label

      btn.appendChild(glyph)
      btn.appendChild(title)
      item.appendChild(btn)

      btn.addEventListener('click', (event) => {
        event.preventDefault()
        event.stopPropagation()
        onToggle()
      })

      return item
    }

    function mountRemoteWorkspace(ctx) {
      if (typeof document === 'undefined') return function () {}
      ensureCss()
      const toggle = createWorkspaceToggle()
      const t = workspaceTranslator(ctx)
      let entry = null
      let container = null
      let root = null

      const placeEntry = () => {
        // 1. Clean up legacy clone button from newSessionRow if present
        const legacyClones = document.querySelectorAll('.drw-entry-clone')
        for (const old of legacyClones) old.remove()

        // 2. If native sidebar.panellist entry is already rendered by DSH shell, skip fallback
        if (document.querySelector('[data-dsh-panel-entry="remote-workspace"]')) {
          if (entry && entry.isConnected) entry.remove()
          entry = null
          return
        }

        if (entry && entry.isConnected) return
        if (document.querySelector('[' + DRW_ENTRY + ']')) return

        const navList = document.querySelector('nav[class*="panelList"], nav[aria-label]')
        const entries = document.querySelectorAll('[class*="panelEntry"]')
        const lastEntry = entries.length > 0 ? entries[entries.length - 1] : null

        entry = createNavEntry(t('navLabel'), () => {
          if (ctx && drwGetLayout(ctx) && typeof drwGetLayout(ctx).selectPanel === 'function') {
            drwGetLayout(ctx).selectPanel(toggle.isOpen() ? null : DRW_PANEL)
          }
          toggle.toggle()
        })

        if (navList) {
          navList.appendChild(entry)
        } else if (lastEntry && lastEntry.parentElement) {
          lastEntry.insertAdjacentElement('afterend', entry)
        } else {
          const scrollArea = document.querySelector('[class*="scrollRegion"] [class*="scrollArea"], [class*="scrollArea"], [data-pane="sidebar"] [class*="regionArea"], [class*="sidebarCol"] [class*="regionArea"]')
          if (scrollArea) {
            scrollArea.insertBefore(entry, scrollArea.firstChild)
          }
        }
      }

      const reactDom = () => {
        if (typeof window !== 'undefined' && window.ReactDOM) return window.ReactDOM
        try { return require('react-dom/client') } catch (err) { return null }
      }

      const placeView = () => {
        // If native main slot rendered the screen in center column, don't mount duplicate overlay
        if (document.querySelector('[data-drw-main-screen]')) return
        const column = document.querySelector('[data-pane=conversation], [class*=centerCol]')
        if (!column) return
        if (!container) {
          container = document.createElement('div')
          container.setAttribute(DRW_VIEW, '')
          container.setAttribute('data-dsh-plugin', 'dsh-remote-workspace')
          column.appendChild(container)
          const ReactDOM = reactDom()
          if (ReactDOM && typeof ReactDOM.createRoot === 'function') {
            root = ReactDOM.createRoot(container)
            root.render(React.createElement(WorkspaceScreen, { ctx, onClose: () => {
              if (ctx && drwGetLayout(ctx) && typeof drwGetLayout(ctx).selectPanel === 'function') {
                drwGetLayout(ctx).selectPanel(null)
              }
              toggle.set(false)
            } }))
          }
          return
        }
        if (container.parentElement !== column) column.appendChild(container)
      }

      const applyOpen = () => {
        const isOpen = toggle.isOpen()
        if (isOpen) {
          document.documentElement.setAttribute(DRW_ACTIVE, '')
          document.dispatchEvent(new CustomEvent('dsh-panel-activate', { detail: DRW_PANEL }))
          if (entry) {
            entry.classList.add('panelEntryActive')
            entry.dataset.active = 'true'
            const btn = entry.querySelector('button')
            if (btn) btn.setAttribute('aria-current', 'page')
          }
          const nativeGlyph = document.querySelector('[data-dsh-panel-entry="remote-workspace"]')
          if (nativeGlyph) {
            const nativeEntry = nativeGlyph.closest('[class*="panelEntry"]') || nativeGlyph.closest('button')
            if (nativeEntry) {
              nativeEntry.classList.add('panelEntryActive')
              nativeEntry.dataset.active = 'true'
              if (nativeEntry.tagName === 'BUTTON') nativeEntry.setAttribute('aria-current', 'page')
              const innerBtn = nativeEntry.querySelector('button')
              if (innerBtn) innerBtn.setAttribute('aria-current', 'page')
            }
          }
        } else {
          document.documentElement.removeAttribute(DRW_ACTIVE)
          if (entry) {
            entry.classList.remove('panelEntryActive')
            delete entry.dataset.active
            const btn = entry.querySelector('button')
            if (btn) btn.removeAttribute('aria-current')
          }
          const nativeGlyph = document.querySelector('[data-dsh-panel-entry="remote-workspace"]')
          if (nativeGlyph) {
            const nativeEntry = nativeGlyph.closest('[class*="panelEntry"]') || nativeGlyph.closest('button')
            if (nativeEntry) {
              nativeEntry.classList.remove('panelEntryActive')
              delete nativeEntry.dataset.active
              if (nativeEntry.tagName === 'BUTTON') nativeEntry.removeAttribute('aria-current')
              const innerBtn = nativeEntry.querySelector('button')
              if (innerBtn) innerBtn.removeAttribute('aria-current')
            }
          }
        }
      }

      const onOther = (event) => {
        if (event.detail !== DRW_PANEL && toggle.isOpen()) toggle.set(false)
      }
      const observer = new MutationObserver(() => { placeEntry(); placeView() })
      observer.observe(document.body, { childList: true, subtree: true })
      document.addEventListener('dsh-panel-activate', onOther)
      const unsubscribe = toggle.subscribe(applyOpen)

      let unsubLayout = null
      if (ctx && drwGetLayout(ctx) && drwGetLayout(ctx).panelInfo && typeof drwGetLayout(ctx).panelInfo.subscribe === 'function') {
        unsubLayout = drwGetLayout(ctx).panelInfo.subscribe(() => {
          const snap = drwGetLayout(ctx).panelInfo.getSnapshot()
          const isActive = snap && snap.activePanelId === DRW_PANEL
          if (isActive !== toggle.isOpen()) {
            toggle.set(isActive)
          }
        })
      }

      placeEntry()
      placeView()

      return () => {
        observer.disconnect()
        document.removeEventListener('dsh-panel-activate', onOther)
        unsubscribe()
        if (typeof unsubLayout === 'function') unsubLayout()
        document.documentElement.removeAttribute(DRW_ACTIVE)
        if (root && root.unmount) root.unmount()
        if (container) container.remove()
        if (entry) entry.remove()
      }
    }

    function apply(ctx) {
      try { mountRemoteWorkspace(ctx) } catch (err) { console.warn('[dsh-remote-workspace] workspace mount skipped', err && err.message) }
      if (ctx.locale && typeof ctx.locale.register === 'function') {
        if (typeof ctx.effect === 'function') {
          ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'dsh-remote-workspace: dictionaries');
        } else {
          ctx.locale.register(NS, { en, zh });
        }
      }

      let placed = false;
      const registerPluginSlots = (c) => {
        if (!c.slots || typeof c.slots.inject !== 'function') return () => {};
        if (placed) return () => {};
        placed = true;

        // Plugin-list seat (plugins.item) first
        const offListItem = c.slots.inject('plugins.item', () => {
          try {
            return c.slots.register(
              {
                name: 'plugins.item',
                id: ROW_ID,
                key: ROW_ID,
                order: 60,
                label: () => {
                  try {
                    const lang = c.locale && typeof c.locale.getLocale === 'function'
                      ? c.locale.getLocale()
                      : ''
                    if (typeof lang === 'string' && (lang === 'zh' || lang.indexOf('zh') === 0)) return zh.title
                  } catch (err) {
                    return en.title
                  }
                  return en.title
                },
                locale: NS,
                inject: () => ({ ctx: c })
              },
              (props) => React.createElement(PluginCard, Object.assign({}, props, { ctx: c }))
            );
          } catch (err) {
            console.warn('[dsh-remote-workspace] plugins.item registration skipped:', err && err.message);
          }
        });

        // Row seat (plugins.row.config)
        const offRow = c.slots.inject('plugins.row.config', () => {
          try {
            return c.slots.register(
              {
                name: 'plugins.row.config',
                key: ROW_CONFIG_KEY,
                locale: NS,
                inject: () => ({ ctx: c })
              },
              (props) => React.createElement(PluginCard, Object.assign({}, props, { ctx: c }))
            );
          } catch (err) {
            console.warn('[dsh-remote-workspace] plugins.row.config registration skipped:', err && err.message);
          }
        });

        const offHeader = c.slots.inject('conversation.session.header.utilities', () => {
          try {
            return c.slots.register(
              {
                name: 'conversation.session.header.utilities',
                id: '@goodandready/dsh-remote-workspace',
                order: 30,
                inject: () => ({ ctx: c })
              },
              (props) => React.createElement(RemoteWorkspaceChip, Object.assign({}, props, { ctx: c }))
            );
          } catch (err) {
            console.warn('[dsh-remote-workspace] header utilities registration skipped:', err && err.message);
          }
        });

        // Main left sidebar navigation item (sidebar.panellist)
        const offPanelList = c.slots.inject('sidebar.panellist', () => {
          try {
            return c.slots.register(
              {
                name: 'sidebar.panellist',
                id: 'remote-workspace',
                order: 40,
                label: () => {
                  try {
                    const lang = c.locale && typeof c.locale.getLocale === 'function'
                      ? c.locale.getLocale()
                      : ''
                    if (typeof lang === 'string' && (lang === 'zh' || lang.indexOf('zh') === 0)) return zh.navLabel || zh.title
                  } catch (err) {
                    return en.navLabel || en.title
                  }
                  return en.navLabel || en.title
                },
                locale: NS,
                inject: () => ({ ctx: c })
              },
              RemoteWorkspaceNavIcon
            );
          } catch (err) {
            console.warn('[dsh-remote-workspace] sidebar.panellist registration skipped:', err && err.message);
          }
        });

        // Center column main panel for remote-workspace
        const offMain = c.slots.inject('main', () => {
          try {
            return c.slots.register(
              {
                name: 'main',
                key: 'remote-workspace',
                locale: NS,
                inject: () => ({ ctx: c })
              },
              (props) => React.createElement(WorkspaceScreen, Object.assign({}, props, {
                ctx: c,
                onClose: () => {
                  if (c.layout && typeof c.layout.selectPanel === 'function') {
                    c.layout.selectPanel(null);
                  }
                  document.documentElement.removeAttribute('data-drw-active');
                  document.dispatchEvent(new CustomEvent('dsh-panel-activate', { detail: '' }));
                }
              }))
            );
          } catch (err) {
            console.warn('[dsh-remote-workspace] main slot registration skipped:', err && err.message);
          }
        });

        return () => {
          placed = false;
          try { if (typeof offListItem === 'function') offListItem(); } catch (_err) { console.debug('dsh-remote-workspace: best-effort', _err && _err.message || _err); }
          try { if (typeof offRow === 'function') offRow(); } catch (_err) { console.debug('dsh-remote-workspace: best-effort', _err && _err.message || _err); }
          try { if (typeof offHeader === 'function') offHeader(); } catch (_err) { console.debug('dsh-remote-workspace: best-effort', _err && _err.message || _err); }
          try { if (typeof offPanelList === 'function') offPanelList(); } catch (_err) { console.debug('dsh-remote-workspace: best-effort', _err && _err.message || _err); }
          try { if (typeof offMain === 'function') offMain(); } catch (_err) { console.debug('dsh-remote-workspace: best-effort', _err && _err.message || _err); }
        };
      };

      if (ctx.inject && typeof ctx.inject === 'function') {
        ctx.inject(['configForms'], (c) => {
          const forms = c.configForms;
          if (forms && typeof forms.whileServed === 'function') {
            const gate = () => forms.whileServed([NS], () => registerPluginSlots(c));
            if (typeof c.effect === 'function') {
              c.effect(gate, 'dsh-remote-workspace: plugins card');
            } else {
              gate();
            }
          } else {
            registerPluginSlots(c);
          }
        });
      } else {
        registerPluginSlots(ctx);
      }
    }

    module.exports = { apply, inject: ['slots', 'locale', 'configForms'] }
    return module.exports

  },
})
