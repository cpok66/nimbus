const { contextBridge, ipcRenderer } = require('electron');
const call = name => (...a) => ipcRenderer.invoke(name, ...a);
contextBridge.exposeInMainWorld('host', Object.fromEntries(['api', 'logged', 'login', 'logout', 'check', 'spotify', 'lyrics', 'open', 'updateCheck', 'updateInstall', 'ready', 'discord', 'discordStatus', 'presence', 'statsLoad', 'statsAdd', 'statsClear', 'proxySet', 'proxyGet', 'geo'].map(n => [n, call(n)])));
