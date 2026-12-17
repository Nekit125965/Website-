const path = require('node:path');
module.exports = function dependency(name) {
  try { return require(name); } catch (error) {
    const root = path.join(process.env.USERPROFILE || '', '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
    try { return require(path.join(root, name)); } catch { throw error; }
  }
};
