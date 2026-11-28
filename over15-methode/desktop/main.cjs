// Outsiders pour ordinateur (Windows, Mac, Linux) : la même application, dans une fenêtre Electron.
const { app, BrowserWindow, Menu, clipboard, ipcMain, shell } = require('electron');
const path = require('node:path');

const EXTERNAL = /^(https?:|mailto:|tel:)/i;

function openExternal(url) {
  if (typeof url === 'string' && EXTERNAL.test(url)) shell.openExternal(url);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 460,
    height: 900,
    minWidth: 360,
    minHeight: 600,
    title: 'Outsiders',
    backgroundColor: '#fafaf9',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // Les liens (Claude, Transfermarkt, OddsPortal…) s'ouvrent dans ton navigateur habituel.
  win.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      openExternal(url);
    }
  });
  win.loadFile(path.join(__dirname, 'dist', 'index.html'));
}

// Presse-papiers et liens externes pour l'interface (via preload.cjs).
ipcMain.handle('clipboard:read', () => clipboard.readText());
ipcMain.handle('clipboard:write', (_event, text) => {
  clipboard.writeText(String(text ?? ''));
  return true;
});
ipcMain.handle('open:external', (_event, url) => {
  openExternal(url);
  return true;
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    // Sur Mac, on garde le menu standard (copier / coller au clavier) ; ailleurs, pas de menu.
    if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
