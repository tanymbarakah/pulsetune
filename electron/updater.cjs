const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');

const GITHUB_OWNER = 'tanymbarakah';
const GITHUB_REPO = 'pulsetune';
const LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;

function parseVersion(v) {
  const clean = String(v || '0.0.0').replace(/^v/i, '').split('-')[0];
  return clean.split('.').map((n) => parseInt(n, 10) || 0);
}

function compareSemver(remote, current) {
  const a = parseVersion(remote);
  const b = parseVersion(current);
  const len = Math.max(a.length, b.length, 3);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function fetchJson(url, userAgent) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': userAgent,
          Accept: 'application/vnd.github+json'
        }
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return resolve(fetchJson(res.headers.location, userAgent));
        }
        let body = '';
        res.on('data', (chunk) => { body += chunk.toString('utf8'); });
        res.on('end', () => {
          if (res.statusCode !== 200) {
            return reject(new Error(`GitHub API returned HTTP ${res.statusCode}`));
          }
          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(err);
          }
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(15000, () => {
      req.destroy(new Error('Update check timed out'));
    });
  });
}

function fetchText(url, userAgent) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { 'User-Agent': userAgent } },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return resolve(fetchText(res.headers.location, userAgent));
        }
        let body = '';
        res.on('data', (chunk) => { body += chunk.toString('utf8'); });
        res.on('end', () => {
          if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode}`));
          resolve(body);
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(15000, () => req.destroy(new Error('Checksum fetch timed out')));
  });
}

function downloadFileWithProgress(url, destPath, userAgent, onProgress) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { 'User-Agent': userAgent } },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return resolve(downloadFileWithProgress(res.headers.location, destPath, userAgent, onProgress));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`Download failed (HTTP ${res.statusCode})`));
        }

        const totalBytes = parseInt(res.headers['content-length'] || '0', 10) || 0;
        let downloadedBytes = 0;
        let lastEmit = 0;

        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        const fileStream = fs.createWriteStream(destPath);

        res.on('data', (chunk) => {
          downloadedBytes += chunk.length;
          const now = Date.now();
          if (onProgress && (now - lastEmit > 150 || downloadedBytes === totalBytes)) {
            lastEmit = now;
            const percent = totalBytes > 0 ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100)) : 0;
            onProgress({
              stage: 'downloading',
              percent,
              downloadedMB: Number((downloadedBytes / (1024 * 1024)).toFixed(2)),
              totalMB: Number((totalBytes / (1024 * 1024)).toFixed(2))
            });
          }
        });

        res.pipe(fileStream);

        fileStream.on('finish', () => {
          fileStream.close(() => resolve(destPath));
        });
        fileStream.on('error', (err) => {
          try { fs.unlinkSync(destPath); } catch {}
          reject(err);
        });
      }
    );
    req.on('error', reject);
  });
}

function computeFileSha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex').toUpperCase()));
    stream.on('error', reject);
  });
}

function detectInstallMode() {
  return process.env.PORTABLE_EXECUTABLE_FILE ? 'portable' : 'msi';
}

function fetchLatestTagViaWebRedirect(userAgent) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
      { headers: { 'User-Agent': userAgent } },
      (res) => {
        res.resume();
        const loc = res.headers.location || '';
        const m = loc.match(/\/releases\/tag\/([^/?#]+)/i);
        if (m && m[1]) {
          return resolve({ tagName: decodeURIComponent(m[1]), releaseUrl: loc });
        }
        reject(new Error(`Unable to resolve latest release tag (HTTP ${res.statusCode})`));
      }
    );
    req.on('error', reject);
    req.setTimeout(15000, () => req.destroy(new Error('Release redirect check timed out')));
  });
}

async function checkForUpdates(currentVersion) {
  const userAgent = `PulseTune/${currentVersion}`;
  const installMode = detectInstallMode();

  try {
    const release = await fetchJson(LATEST_RELEASE_API, userAgent);
    const latestVersion = String(release.tag_name || '').replace(/^v/i, '');
    const updateAvailable = compareSemver(latestVersion, currentVersion) > 0;

    const assets = Array.isArray(release.assets) ? release.assets : [];
    const portableAsset = assets.find((a) => /\.exe$/i.test(a.name) && /portable/i.test(a.name)) || assets.find((a) => /\.exe$/i.test(a.name));
    const msiAsset = assets.find((a) => /\.msi$/i.test(a.name));
    const checksumAsset = assets.find((a) => /sha256/i.test(a.name));

    const preferredAsset = installMode === 'portable' ? (portableAsset || msiAsset) : (msiAsset || portableAsset);

    return {
      currentVersion,
      latestVersion,
      tagName: release.tag_name || `v${latestVersion}`,
      releaseName: release.name || `PulseTune v${latestVersion}`,
      releaseUrl: release.html_url || `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
      publishedAt: release.published_at || '',
      notes: release.body || '',
      updateAvailable,
      installMode,
      preferredAsset: preferredAsset
        ? {
            name: preferredAsset.name,
            url: preferredAsset.browser_download_url,
            sizeMB: Number((preferredAsset.size / (1024 * 1024)).toFixed(2)),
            kind: /\.msi$/i.test(preferredAsset.name) ? 'msi' : 'portable'
          }
        : null,
      portableAsset: portableAsset
        ? {
            name: portableAsset.name,
            url: portableAsset.browser_download_url,
            sizeMB: Number((portableAsset.size / (1024 * 1024)).toFixed(2)),
            kind: 'portable'
          }
        : null,
      msiAsset: msiAsset
        ? {
            name: msiAsset.name,
            url: msiAsset.browser_download_url,
            sizeMB: Number((msiAsset.size / (1024 * 1024)).toFixed(2)),
            kind: 'msi'
          }
        : null,
      checksumUrl: checksumAsset ? checksumAsset.browser_download_url : null,
      checkedAt: new Date().toISOString()
    };
  } catch {
    // Rate-limit-proof fallback via github.com/releases/latest 302 redirect (never hits api.github.com 403 limits)
    const { tagName, releaseUrl } = await fetchLatestTagViaWebRedirect(userAgent);
    const latestVersion = tagName.replace(/^v/i, '');
    const updateAvailable = compareSemver(latestVersion, currentVersion) > 0;
    const baseDl = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/${tagName}`;

    const portableAsset = {
      name: `PulseTune-${latestVersion}-Portable.exe`,
      url: `${baseDl}/PulseTune-${latestVersion}-Portable.exe`,
      sizeMB: 75,
      kind: 'portable'
    };
    const msiAsset = {
      name: `PulseTune-${latestVersion}-Setup.msi`,
      url: `${baseDl}/PulseTune-${latestVersion}-Setup.msi`,
      sizeMB: 94,
      kind: 'msi'
    };
    const preferredAsset = installMode === 'portable' ? portableAsset : msiAsset;

    return {
      currentVersion,
      latestVersion,
      tagName,
      releaseName: `PulseTune ${tagName}`,
      releaseUrl,
      publishedAt: '',
      notes: `PulseTune ${tagName} is available on GitHub Releases.\nClick "Update Now" to download, verify SHA-256 checksum, and install directly.`,
      updateAvailable,
      installMode,
      preferredAsset,
      portableAsset,
      msiAsset,
      checksumUrl: `${baseDl}/SHA256SUMS.txt`,
      checkedAt: new Date().toISOString()
    };
  }
}

async function downloadAndInstallUpdate({ asset, checksumUrl, currentVersion, onProgress, onBeforeQuit }) {
  if (!asset || !asset.url || !asset.name) {
    throw new Error('No downloadable release asset selected.');
  }
  const userAgent = `PulseTune/${currentVersion}`;

  // Choose destination directory: next to current portable EXE if writable, else Downloads/Temp
  let destDir = path.join(os.tmpdir(), 'PulseTune-Updates');
  if (asset.kind === 'portable' && process.env.PORTABLE_EXECUTABLE_FILE) {
    const portableDir = path.dirname(process.env.PORTABLE_EXECUTABLE_FILE);
    try {
      fs.accessSync(portableDir, fs.constants.W_OK);
      destDir = portableDir;
    } catch {}
  }

  const destPath = path.join(destDir, asset.name);

  if (onProgress) {
    onProgress({ stage: 'downloading', percent: 0, downloadedMB: 0, totalMB: asset.sizeMB || 0 });
  }

  await downloadFileWithProgress(asset.url, destPath, userAgent, onProgress);

  // Verify SHA-256 against release SHA256SUMS.txt when available
  let sha256Verified = false;
  if (checksumUrl) {
    if (onProgress) {
      onProgress({ stage: 'verifying', percent: 100, downloadedMB: asset.sizeMB || 0, totalMB: asset.sizeMB || 0 });
    }
    try {
      const sumsText = await fetchText(checksumUrl, userAgent);
      const actualHash = await computeFileSha256(destPath);
      const line = sumsText
        .split(/\r?\n/)
        .find((l) => l.toLowerCase().includes(asset.name.toLowerCase()));
      if (line) {
        const expectedHash = line.trim().split(/\s+/)[0].toUpperCase();
        if (expectedHash && expectedHash !== actualHash) {
          try { fs.unlinkSync(destPath); } catch {}
          throw new Error('SHA-256 checksum verification failed. Download aborted for safety.');
        }
        sha256Verified = true;
      }
    } catch (err) {
      if (err.message.includes('checksum verification failed')) throw err;
    }
  }

  if (onProgress) {
    onProgress({ stage: 'launching', percent: 100, downloadedMB: asset.sizeMB || 0, totalMB: asset.sizeMB || 0 });
  }

  // Launch installer or new portable EXE detached, then quit current app cleanly
  if (asset.kind === 'msi') {
    const child = spawn('msiexec.exe', ['/i', destPath], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    });
    child.unref();
  } else {
    const child = spawn(destPath, [], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    });
    child.unref();
  }

  if (onBeforeQuit) {
    setTimeout(() => onBeforeQuit(), 700);
  }

  return { ok: true, destPath, sha256Verified, kind: asset.kind };
}

module.exports = {
  checkForUpdates,
  downloadAndInstallUpdate,
  detectInstallMode
};
