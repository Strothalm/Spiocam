const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('demiurge', { addons: ipcRenderer.sendSync('addons'), quit: () => ipcRenderer.send('ende'), ready: () => ipcRenderer.send('bereit') });
