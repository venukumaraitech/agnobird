/**
 * Electron main process: windows, menus, and the privileged side of the host contract.
 *
 * Security posture (docs/DECISIONS.md, D15): context isolation, sandboxed renderer, no Node in
 * the renderer, every IPC payload validated, navigation and window creation locked down,
 * and file writes confined to projects the user opened or created in this session.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  type AppInfo,
  createProjectRequestSchema,
  type HostEvent,
  IPC,
  type ProjectSnapshot,
  type RecentProject,
  saveFlowRequestSchema,
} from '@shared/host'
import { PRODUCT } from '@shared/product'
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  type MenuItemConstructorOptions,
  nativeTheme,
  shell,
} from 'electron'
import { z } from 'zod'
import { createProject, readProject, saveFlow } from './projects'

const isMac = process.platform === 'darwin'
const BG = '#0b0b0d'

app.setName(PRODUCT.name)
nativeTheme.themeSource = 'dark'

/** Project roots the user opened or created in this session: the only places we write to. */
const trustedRoots = new Set<string>()

// ---------------------------------------------------------------------------- recent projects

const recentFile = () => join(app.getPath('userData'), 'recent-projects.json')

async function readRecent(): Promise<RecentProject[]> {
  try {
    const parsed = z
      .array(z.object({ path: z.string(), name: z.string(), openedAt: z.number() }))
      .safeParse(JSON.parse(await readFile(recentFile(), 'utf8')))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

async function remember(snapshot: ProjectSnapshot): Promise<void> {
  trustedRoots.add(snapshot.path)
  const list = (await readRecent()).filter((r) => r.path !== snapshot.path)
  list.unshift({ path: snapshot.path, name: snapshot.manifest.name, openedAt: Date.now() })
  await writeFile(recentFile(), JSON.stringify(list.slice(0, 12), null, 2)).catch(() => {})
  app.addRecentDocument(snapshot.path)
}

// ---------------------------------------------------------------------------- windows

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    backgroundColor: BG,
    title: PRODUCT.name,
    titleBarStyle: 'hidden',
    ...(isMac
      ? { trafficLightPosition: { x: 14, y: 13 } }
      : { titleBarOverlay: { color: BG, symbolColor: '#a1a1aa', height: 40 } }),
    webPreferences: {
      preload: join(import.meta.dirname, '../preload/index.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
    },
  })

  win.once('ready-to-show', () => win.show())

  // Never navigate away from the app or open new Electron windows; external links go to the OS.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (url !== win.webContents.getURL()) event.preventDefault()
  })

  const devUrl = process.env.ELECTRON_RENDERER_URL
  if (devUrl) void win.loadURL(devUrl)
  else void win.loadFile(join(import.meta.dirname, '../renderer/index.html'))
  return win
}

function send(event: HostEvent): void {
  BrowserWindow.getFocusedWindow()?.webContents.send(IPC.event, event)
}

function buildMenu(): void {
  // The renderer owns keyboard shortcuts (so they respect focus, e.g. text fields keep native
  // undo). Menu items still *show* their accelerators but don't register them, so a key press
  // never fires twice.
  const shown = (accelerator: string) => ({ accelerator, registerAccelerator: false })
  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? [{ role: 'appMenu' as const }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'New Project…', ...shown('CmdOrCtrl+N'), click: () => send('menu:new-project') },
        { label: 'Open Project…', ...shown('CmdOrCtrl+O'), click: () => send('menu:open-project') },
        { type: 'separator' },
        { label: 'Save', ...shown('CmdOrCtrl+S'), click: () => send('menu:save') },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        // Document undo/redo is ours (operation history); text fields keep native undo.
        { label: 'Undo', ...shown('CmdOrCtrl+Z'), click: () => send('menu:undo') },
        {
          label: 'Redo',
          ...shown(isMac ? 'Cmd+Shift+Z' : 'Ctrl+Y'),
          click: () => send('menu:redo'),
        },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { label: 'Select All', ...shown('CmdOrCtrl+A'), click: () => send('menu:select-all') },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Show Python Code',
          ...shown('CmdOrCtrl+J'),
          click: () => send('menu:toggle-code'),
        },
        {
          label: 'Command Palette…',
          ...shown('CmdOrCtrl+K'),
          click: () => send('menu:command-palette'),
        },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        ...(app.isPackaged ? [] : [{ role: 'toggleDevTools' as const }]),
      ],
    },
    { role: 'windowMenu' },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

// ---------------------------------------------------------------------------- IPC

function registerIpc(): void {
  ipcMain.handle(
    IPC.info,
    (): AppInfo => ({
      version: app.getVersion(),
      platform: process.platform as AppInfo['platform'],
      host: 'electron',
    }),
  )

  ipcMain.handle(IPC.recentProjects, () => readRecent())

  ipcMain.handle(IPC.openProject, async (event, rawPath: unknown) => {
    let folder = typeof rawPath === 'string' && rawPath ? rawPath : undefined
    if (folder && !(await readRecent()).some((r) => r.path === folder)) {
      // Only recent projects may be opened by path; anything else goes through the dialog.
      folder = undefined
    }
    if (!folder) {
      const win = BrowserWindow.fromWebContents(event.sender)
      const options = { title: 'Open Project', properties: ['openDirectory' as const] }
      const picked = win
        ? await dialog.showOpenDialog(win, options)
        : await dialog.showOpenDialog(options)
      if (picked.canceled || !picked.filePaths[0]) return null
      folder = picked.filePaths[0]
    }
    const snapshot = await readProject(folder)
    await remember(snapshot)
    return snapshot
  })

  ipcMain.handle(IPC.createProject, async (event, raw: unknown) => {
    const request = createProjectRequestSchema.parse(raw)
    let parent = request.parent
    if (!parent) {
      const win = BrowserWindow.fromWebContents(event.sender)
      const options = {
        title: 'Choose where to create the project',
        buttonLabel: 'Create Here',
        properties: ['openDirectory' as const, 'createDirectory' as const],
      }
      const picked = win
        ? await dialog.showOpenDialog(win, options)
        : await dialog.showOpenDialog(options)
      if (picked.canceled || !picked.filePaths[0]) return null
      parent = picked.filePaths[0]
    }
    const snapshot = await createProject(parent, request)
    await remember(snapshot)
    return snapshot
  })

  ipcMain.handle(IPC.saveFlow, async (_event, raw: unknown) => {
    const request = saveFlowRequestSchema.parse(raw)
    if (!trustedRoots.has(request.projectPath)) {
      throw new Error('Refusing to write outside a project opened in this session.')
    }
    return saveFlow(request.projectPath, request.slug, request.flow, request.layout, request.files)
  })

  ipcMain.on(IPC.documentState, (event, raw: unknown) => {
    const parsed = z.object({ title: z.string().max(300), dirty: z.boolean() }).safeParse(raw)
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!parsed.success || !win) return
    win.setTitle(parsed.data.title)
    win.setDocumentEdited(parsed.data.dirty)
  })
}

// ---------------------------------------------------------------------------- lifecycle

void app.whenReady().then(() => {
  registerIpc()
  buildMenu()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (!isMac) app.quit()
})
