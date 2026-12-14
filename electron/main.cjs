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

ipcMain.handle('gema:chat', async (_event, { endpoint, model, prompt, messages, systemPrompt }) => {
  if (!endpoint || !prompt) throw new Error('Adresse du serveur ou message manquant.');
  const url = endpoint.trim();
  if (!/^https?:\/\//i.test(url)) throw new Error('L’adresse de l’API doit commencer par http:// ou https://.');
  const chatMessages = [
    ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
    ...(Array.isArray(messages) ? messages : []),
    { role: 'user', content: prompt }
  ];
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model || 'gemma-4',
        messages: chatMessages,
        temperature: 0.8,
        max_tokens: 180,
        stream: false
      }),
      signal: AbortSignal.timeout(90000)
    });
  } catch (error) {
    if (error.name === 'TimeoutError') throw new Error('Gemma met trop de temps à répondre. Vérifie que le modèle est bien chargé.');
    throw new Error('Impossible de joindre le serveur local. Vérifie que llama.cpp est démarré sur la bonne adresse.');
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error('Serveur IA : HTTP ' + response.status + (detail ? ' — ' + detail.slice(0,180) : ''));
  }
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || data.choices?.[0]?.text || data.message || '';
  if (!content) throw new Error('Le serveur a répondu, mais aucun texte n’a été reçu.');
  return content;
});
