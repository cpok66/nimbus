const { contextBridge, ipcRenderer } = require('electron');
const call = name => (...a) => ipcRenderer.invoke(name, ...a);
contextBridge.exposeInMainWorld('onSleep', cb => ipcRenderer.on('sleep', (_, v) => cb(!!v)));
contextBridge.exposeInMainWorld('host', Object.fromEntries(['api', 'logged', 'login', 'loginKey', 'logout', 'check', 'spotify', 'lyrics', 'open', 'updateCheck', 'updateInstall', 'ready', 'discord', 'discordStatus', 'presence', 'statsLoad', 'statsAdd', 'statsClear', 'proxySet', 'proxyGet', 'geo', 'channel'].map(n => [n, call(n)])));
