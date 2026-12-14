const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1050, minHeight: 680,
    backgroundColor: '#101116',
    title: 'Gema Live Studio',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  if (app.isPackaged) win.loadFile(path.join(__dirname, '../dist/index.html'));
  else win.loadURL('http://127.0.0.1:5173');
}
app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

ipcMain.handle('gema:chat', async (_event, { endpoint, model, prompt, messages }) => {
  if (!endpoint || !prompt) throw new Error('Adresse du serveur ou message manquant.');
  const url = endpoint.replace(/\/$/, '');
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: model || 'gemma',
      messages: [...(messages || []), { role: 'user', content: prompt }],
      temperature: 0.85,
      max_tokens: 180,
      stream: false
    })
  });
  if (!response.ok) throw new Error('Serveur IA : HTTP ' + response.status);
  const data = await response.json();
  return data.choices?.[0]?.message?.content || data.message || 'Je suis là !';
});