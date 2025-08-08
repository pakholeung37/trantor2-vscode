import * as vscode from "vscode"

interface Entry {
  type: vscode.FileType.File | vscode.FileType.Directory
  ctime: number
  mtime: number
  size: number
  data?: Uint8Array
  children?: Map<string, Entry>
}

export class TrantorVfsProvider implements vscode.FileSystemProvider {
  private readonly root: Entry
  private readonly _onDidChangeFile: vscode.EventEmitter<vscode.FileChangeEvent[]> =
    new vscode.EventEmitter()
  readonly onDidChangeFile: vscode.Event<vscode.FileChangeEvent[]> = this._onDidChangeFile.event

  constructor() {
    this.root = this.directory()
  }

  // Helpers
  private now() {
    return Date.now()
  }
  private file(data: Uint8Array = new Uint8Array()): Entry {
    return {
      type: vscode.FileType.File,
      ctime: this.now(),
      mtime: this.now(),
      size: data.byteLength,
      data,
    }
  }
  private directory(): Entry {
    return {
      type: vscode.FileType.Directory,
      ctime: this.now(),
      mtime: this.now(),
      size: 0,
      children: new Map(),
    }
  }

  // Public helper to seed content
  seedFile(uri: vscode.Uri, data: Uint8Array) {
    const { parent, name } = this.ensureParent(uri)
    parent.children!.set(name, this.file(data))
    this._onDidChangeFile.fire([{ type: vscode.FileChangeType.Created, uri }])
  }

  // Resolve path into entry
  private lookup(uri: vscode.Uri, silent = false): Entry {
    const parts = uri.path.split("/").filter(Boolean)
    let entry: Entry = this.root
    for (const part of parts) {
      if (entry.type !== vscode.FileType.Directory)
        throw vscode.FileSystemError.FileNotADirectory(uri)
      entry = entry.children!.get(part)!
      if (!entry) {
        if (silent) return undefined as any
        throw vscode.FileSystemError.FileNotFound(uri)
      }
    }
    return entry
  }

  private ensureParent(uri: vscode.Uri) {
    const parts = uri.path.split("/").filter(Boolean)
    const name = parts.pop() || ""
    let entry: Entry = this.root
    for (const part of parts) {
      let next = entry.children!.get(part)
      if (!next) {
        next = this.directory()
        entry.children!.set(part, next)
      }
      if (next.type !== vscode.FileType.Directory)
        throw vscode.FileSystemError.FileNotADirectory(uri)
      entry = next
    }
    return { parent: entry, name }
  }

  // FS Provider API
  stat(uri: vscode.Uri): vscode.FileStat {
    const e = this.lookup(uri)
    return { type: e.type, ctime: e.ctime, mtime: e.mtime, size: e.size }
  }

  readDirectory(uri: vscode.Uri): [string, vscode.FileType][] {
    const e = this.lookup(uri)
    if (e.type !== vscode.FileType.Directory) throw vscode.FileSystemError.FileNotADirectory(uri)
    return Array.from(e.children!.entries()).map(([name, child]) => [name, child.type])
  }

  createDirectory(uri: vscode.Uri): void {
    const { parent, name } = this.ensureParent(uri)
    if (parent.children!.has(name)) throw vscode.FileSystemError.FileExists(uri)
    parent.children!.set(name, this.directory())
    this._onDidChangeFile.fire([{ type: vscode.FileChangeType.Created, uri }])
  }

  readFile(uri: vscode.Uri): Uint8Array {
    const e = this.lookup(uri)
    if (e.type !== vscode.FileType.File) throw vscode.FileSystemError.FileIsADirectory(uri)
    return e.data ?? new Uint8Array()
  }

  writeFile(
    uri: vscode.Uri,
    content: Uint8Array,
    opts: { create: boolean; overwrite: boolean },
  ): void {
    const existing = this.lookup(uri, true)
    if (!existing) {
      if (!opts.create) throw vscode.FileSystemError.FileNotFound(uri)
      const { parent, name } = this.ensureParent(uri)
      parent.children!.set(name, this.file(content))
      this._onDidChangeFile.fire([{ type: vscode.FileChangeType.Created, uri }])
      return
    }
    if (existing.type !== vscode.FileType.File) throw vscode.FileSystemError.FileIsADirectory(uri)
    if (!opts.overwrite) throw vscode.FileSystemError.FileExists(uri)
    existing.data = content
    existing.mtime = this.now()
    existing.size = content.byteLength
    this._onDidChangeFile.fire([{ type: vscode.FileChangeType.Changed, uri }])
  }

  delete(uri: vscode.Uri, opts: { recursive: boolean }): void {
    if (uri.path === "/") return // ignore root
    const parts = uri.path.split("/").filter(Boolean)
    const name = parts.pop()!
    const parentUri = uri.with({ path: "/" + parts.join("/") })
    const parent = this.lookup(parentUri)
    if (parent.type !== vscode.FileType.Directory)
      throw vscode.FileSystemError.FileNotADirectory(uri)
    const existed = parent.children!.delete(name)
    if (!existed) throw vscode.FileSystemError.FileNotFound(uri)
    this._onDidChangeFile.fire([{ type: vscode.FileChangeType.Deleted, uri }])
  }

  rename(oldUri: vscode.Uri, newUri: vscode.Uri, opts: { overwrite: boolean }): void {
    const entry = this.lookup(oldUri)
    this.delete(oldUri, { recursive: true })
    const { parent, name } = this.ensureParent(newUri)
    if (!opts.overwrite && parent.children!.has(name))
      throw vscode.FileSystemError.FileExists(newUri)
    parent.children!.set(name, entry)
    this._onDidChangeFile.fire([
      { type: vscode.FileChangeType.Deleted, uri: oldUri },
      { type: vscode.FileChangeType.Created, uri: newUri },
    ])
  }

  watch(_uri: vscode.Uri, _options: { recursive: boolean; excludes: string[] }): vscode.Disposable {
    // No-op for in-memory FS
    return new vscode.Disposable(() => {})
  }
}
