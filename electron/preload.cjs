const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('gema', {
  chat: (payload) => ipcRenderer.invoke('gema:chat', payload),
  isDesktop: true
});