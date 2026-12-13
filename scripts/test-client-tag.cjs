'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

test('客户端版本优先使用构建参数，否则按版本号选择最新正式标签', (t) => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'rhine-tags-'));
    t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
    const git = (...args) => execFileSync('git', args, { cwd });
    const resolve = (version = '') => execFileSync(process.execPath, [
        path.join(__dirname, 'release-plugins.cjs'), 'client-tag',
    ], {
        env: { ...process.env, RHINE_PANEL_ROOT: cwd, RHINE_RELEASE_CLIENT_VERSION: version },
        encoding: 'utf8',
        stdio: 'pipe',
    }).trim();

    git('init', '-q');
    assert.throws(() => resolve(), /缺少正式标签/);
    git('-c', 'user.name=test', '-c', 'user.email=test@example.org', 'commit', '--allow-empty', '-qm', 'test');
    for (const tag of ['v1.9.0', 'v1.10.0', 'v2.0.0-beta', 'v02.0.0']) {
        git('tag', tag);
    }
    assert.equal(resolve(), 'v1.10.0');
    assert.equal(resolve('v1.9.0'), 'v1.9.0');
    assert.equal(resolve('1.9.0'), 'v1.9.0');
    assert.throws(() => resolve('invalid'), /RHINE_RELEASE_CLIENT_VERSION/);
});
