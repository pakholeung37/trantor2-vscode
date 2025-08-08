import * as vscode from "vscode"
import { ResourceService } from "./services/resource-service"
import { TreeNode, Module } from "./types"

interface Entry {
  type: vscode.FileType.File | vscode.FileType.Directory
  ctime: number
  mtime: number
  size: number
  data?: Uint8Array
  children?: Map<string, Entry>
  treeNode?: TreeNode
  isVirtual?: boolean
}

export class TrantorVfsProvider implements vscode.FileSystemProvider {
  private readonly root: Entry
  private readonly _onDidChangeFile: vscode.EventEmitter<vscode.FileChangeEvent[]> =
    new vscode.EventEmitter()
  readonly onDidChangeFile: vscode.Event<vscode.FileChangeEvent[]> = this._onDidChangeFile.event
  private resourceService: ResourceService
  private initialized = false

  constructor() {
    this.root = this.directory()
    this.resourceService = new ResourceService()
  }

  // Helpers
  private now() {
    return Date.now()
  }
  private file(data: Uint8Array = new Uint8Array(), treeNode?: TreeNode): Entry {
    return {
      type: vscode.FileType.File,
      ctime: this.now(),
      mtime: this.now(),
      size: data.byteLength,
      data,
      ...(treeNode && { treeNode }),
      isVirtual: !!treeNode,
    }
  }
  private directory(treeNode?: TreeNode): Entry {
    return {
      type: vscode.FileType.Directory,
      ctime: this.now(),
      mtime: this.now(),
      size: 0,
      children: new Map(),
      ...(treeNode && { treeNode }),
      isVirtual: !!treeNode,
    }
  }

  // Initialize virtual file system from resource service
  private async initializeVFS() {
    if (this.initialized) return

    try {
      const response = await this.resourceService.getResourceFolders()
      if (response.success && response.data?.modules) {
        this.populateFromModules(response.data.modules)
      }
      this.initialized = true
    } catch (error) {
      console.error("Failed to initialize VFS:", error)
    }
  }

  private populateFromModules(modules: Module[]) {
    for (const module of modules) {
      if (module.key && module.name && module.children) {
        const moduleEntry = this.directory()
        this.root.children!.set(module.name, moduleEntry)
        this.populateFromTreeNodes(module.children, moduleEntry)
      }
    }
  }

  private populateFromTreeNodes(nodes: TreeNode[], parent: Entry) {
    for (const node of nodes) {
      if (!node.name) continue

      if (node.type === "Folder") {
        const folderEntry = this.directory(node)
        parent.children!.set(node.name, folderEntry)
        if (node.children) {
          this.populateFromTreeNodes(node.children, folderEntry)
        }
      } else {
        // Create file for non-folder resources
        const fileEntry = this.file(new Uint8Array(), node)
        const fileName = this.getResourceFileName(node)
        parent.children!.set(fileName, fileEntry)
      }
    }
  }

  private getResourceFileName(node: TreeNode): string {
    const extension = this.getFileExtension(node.type)
    return `${node.name}${extension}`
  }

  private getFileExtension(type?: string): string {
    switch (type) {
      case "Scene":
        return ".scene.json"
      case "Model":
        return ".model.json"
      case "ServiceDefinition":
        return ".service.json"
      case "Permission":
        return ".permission.json"
      case "Event":
        return ".event.json"
      case "Action":
        return ".action.json"
      case "Process":
        return ".process.json"
      default:
        return ".json"
    }
  }

  // Public methods
  async refresh() {
    this.initialized = false
    this.root.children!.clear()
    await this.initializeVFS()
    this._onDidChangeFile.fire([
      { type: vscode.FileChangeType.Changed, uri: vscode.Uri.parse("trantor:/") },
    ])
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
  async stat(uri: vscode.Uri): Promise<vscode.FileStat> {
    await this.initializeVFS()
    const e = this.lookup(uri)
    return { type: e.type, ctime: e.ctime, mtime: e.mtime, size: e.size }
  }

  async readDirectory(uri: vscode.Uri): Promise<[string, vscode.FileType][]> {
    await this.initializeVFS()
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

  async readFile(uri: vscode.Uri): Promise<Uint8Array> {
    await this.initializeVFS()
    const e = this.lookup(uri)
    if (e.type !== vscode.FileType.File) throw vscode.FileSystemError.FileIsADirectory(uri)

    // If it's a virtual file (has treeNode), fetch the actual content
    if (e.isVirtual && e.treeNode) {
      try {
        const content = await this.loadResourceContent(e.treeNode)
        return content
      } catch (error) {
        console.error("Failed to load resource content:", error)
        return e.data ?? new Uint8Array()
      }
    }

    return e.data ?? new Uint8Array()
  }

  private async loadResourceContent(treeNode: TreeNode): Promise<Uint8Array> {
    if (!treeNode.key || !treeNode.type) {
      return new Uint8Array()
    }

    try {
      const { data: resource } = await this.resourceService.getResourceByKey({
        metaType: treeNode.type,
        key: treeNode.key,
      })

      const content = JSON.stringify(resource, null, 2)
      return new TextEncoder().encode(content)
    } catch (error) {
      console.error("Failed to fetch resource:", error)
      return new Uint8Array()
    }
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

    // If it's a virtual file, prevent editing for now
    if (existing.isVirtual) {
      throw vscode.FileSystemError.NoPermissions(uri)
    }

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
