// Pont minimal et sûr entre l'interface et l'ordinateur : presse-papiers et liens externes.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('outsidersDesktop', {
  readText: () => ipcRenderer.invoke('clipboard:read'),
  writeText: (text) => ipcRenderer.invoke('clipboard:write', String(text)),
  openExternal: (url) => ipcRenderer.invoke('open:external', String(url)),
  platform: process.platform,
});
