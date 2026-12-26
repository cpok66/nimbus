// Запускает скачанное обновление, если оно новее установленной версии. Если оно дважды не открылось, берёт установленную.
const { app } = require('electron'), path = require('path'), fs = require('original-fs'), crypto = require('crypto');
const own = require('../package.json').version, dir = path.join(app.getPath('userData'), 'update'), stateFile = path.join(dir, 'state.json');
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
global.nimbus = { dir, stateFile, newer, installed: own };
let entry = null;
try {
  const s = JSON.parse(fs.readFileSync(stateFile, 'utf8')), file = path.join(dir, path.basename(s.file));
  if (newer(s.version, own) && s.tries < 2 && crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') === s.sha256) {
    fs.writeFileSync(stateFile, JSON.stringify({ ...s, tries: s.tries + 1 })); entry = path.join(file, 'src', 'main.js');
  }
} catch {}
if (entry) { try { require(entry); } catch (e) { console.error(e); app.relaunch(); app.exit(1); } } else require('./main.js');
