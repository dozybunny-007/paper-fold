const http = require('http')
const fs = require('fs')
const path = require('path')
const root = path.join(__dirname, 'app-dist')
const mime = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript',
  css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json',
  png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', avif: 'image/avif',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', wasm: 'application/wasm',
  mp4: 'video/mp4', mp3: 'audio/mpeg', pdf: 'application/pdf', txt: 'text/plain'
}

function serve(req, res) {
  const fail = code => res.writeHead(code).end()
  const host = '127.0.0.1:' + req.socket.localPort
  if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host)) return fail(403)
  let name
  try { name = decodeURIComponent(req.url.split('?')[0]) } catch { return fail(400) }
  if (!name.startsWith('/') || /[\\:\0]/.test(name) || name.split('/').includes('..')) return fail(403)
  if (req.url.startsWith('/api/')) {
    const upstream = http.request({
      hostname: '127.0.0.1', port: 8000, path: req.url, method: req.method,
      headers: { ...req.headers, host: '127.0.0.1:8000' }
    }, response => {
      res.writeHead(response.statusCode, response.headers)
      response.on('error', () => res.destroy()).pipe(res)
    })
    upstream.setTimeout(1200, () => upstream.destroy())
    upstream.on('error', () => {
      if (res.headersSent) return res.destroy()
      res.writeHead(404, { 'Content-Type': 'application/json' }).end('{"detail":"offline"}')
    })
    return req.pipe(upstream)
  }
  if (!['GET', 'HEAD'].includes(req.method)) return fail(405)
  const file = path.resolve(root, name === '/' ? 'index.html' : name.slice(1))
  if (!file.startsWith(root + path.sep)) return fail(403)
  fs.readFile(file, (error, data) => {
    if (error) return fail(404)
    res.setHeader('Content-Type', mime[path.extname(file).slice(1)] || 'application/octet-stream')
    res.end(data)
  })
}

module.exports = serve
if (process.versions.electron) {
  const { app, BrowserWindow, Menu, shell } = require('electron')
  if (!app.requestSingleInstanceLock()) app.quit()
  else {
    const server = http.createServer(serve)
    let win
    function open() {
      if (win) {
        if (win.isMinimized()) win.restore()
        return win.focus()
      }
      if (!server.listening) return
      const origin = 'http://127.0.0.1:' + server.address().port
      win = new BrowserWindow({
        title: '纸间 · PaperFold', width: 1280, height: 840, minWidth: 920, minHeight: 620,
        backgroundColor: '#FCFCFA', show: false,
        webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
      })
      const external = url => { if (/^https?:\/\//i.test(url)) shell.openExternal(url) }
      win.webContents.setWindowOpenHandler(({ url }) => {
        external(url)
        return { action: 'deny' }
      })
      win.webContents.on('will-navigate', (event, url) => {
        if (new URL(url).origin !== origin) {
          event.preventDefault()
          external(url)
        }
      })
      win.on('page-title-updated', event => event.preventDefault())
      win.once('ready-to-show', () => win?.show())
      win.on('closed', () => { win = null })
      win.loadURL(origin)
    }
    app.on('second-instance', open)
    app.on('activate', open)
    app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
    app.on('before-quit', () => server.close())
    app.whenReady().then(() => {
      const role = (label, role) => ({ label, role })
      Menu.setApplicationMenu(Menu.buildFromTemplate([
        ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
        { label: '文件', submenu: [
          { label: '打印', accelerator: 'CmdOrCtrl+P', click: () => win?.webContents.print() },
          role('关闭', 'close'), role('退出', 'quit')] },
        { label: '编辑', submenu: [role('撤销','undo'), role('重做','redo'), role('剪切','cut'),
          role('复制','copy'), role('粘贴','paste'), role('全选','selectAll')] },
        { label: '视图', submenu: [role('刷新','reload'), role('放大','zoomIn'), role('缩小','zoomOut'),
          role('实际大小','resetZoom'), role('切换全屏','togglefullscreen')] },
        { label: '窗口', submenu: [role('最小化','minimize'), role('缩放','zoom')] },
        { label: '帮助', submenu: [{ label: '项目主页', click: () => shell.openExternal('https://github.com/zyn070909-alt/paper-fold') }] }
      ]))
      server.once('error', error => {
        if (error.code !== 'EADDRINUSE') throw error
        server.listen(0, '127.0.0.1')
      })
      server.once('listening', open)
      server.listen(18472, '127.0.0.1')
    })
  }
}
