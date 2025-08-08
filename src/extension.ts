import * as vscode from "vscode"
import { TrantorVfsProvider } from "./vfs-provider"
import { MetadataCustomEditorProvider } from "./metadata-editor"
import { ConfigService } from "./services/config-service"

export function activate(context: vscode.ExtensionContext) {
  const scheme = "trantor"
  const vfs = new TrantorVfsProvider()
  const configService = ConfigService.getInstance()

  // Register VFS
  context.subscriptions.push(
    vscode.workspace.registerFileSystemProvider(scheme, vfs, { isCaseSensitive: true }),
  )

  // Command to mount a virtual workspace folder
  context.subscriptions.push(
    vscode.commands.registerCommand("trantor.mountVFS", async () => {
      const uri = vscode.Uri.parse(`${scheme}:/`)
      const name = "Trantor Virtual Workspace"
      const wsFolders = vscode.workspace.workspaceFolders || []
      const alreadyMounted = wsFolders.find((f: vscode.WorkspaceFolder) => f.uri.scheme === scheme)
      if (!alreadyMounted) {
        await vscode.workspace.updateWorkspaceFolders(wsFolders.length, 0, { uri, name })
      }
      vscode.window.showInformationMessage("Trantor Virtual FS mounted.")
    }),
  )

  // Command: open current document using metadata viewer
  context.subscriptions.push(
    vscode.commands.registerCommand("trantor.openMetadataPreview", async () => {
      const active = vscode.window.activeTextEditor?.document?.uri
      if (!active) {
        vscode.window.showWarningMessage("No active document to preview.")
        return
      }
      await vscode.commands.executeCommand(
        "vscode.openWith",
        active,
        MetadataCustomEditorProvider.viewType,
      )
    }),
  )

  // Command: reload configuration
  context.subscriptions.push(
    vscode.commands.registerCommand("trantor.reloadConfig", async () => {
      try {
        const config = await configService.reloadConfig()
        if (config) {
          vscode.window.showInformationMessage("Trantor configuration reloaded successfully.")
        } else {
          vscode.window.showWarningMessage("Failed to load Trantor configuration.")
        }
      } catch (error) {
        vscode.window.showErrorMessage(`Failed to reload configuration: ${error}`)
      }
    }),
  )

  // Register custom editor for metadata
  context.subscriptions.push(MetadataCustomEditorProvider.register(context))

  // Initialize configuration on activation
  configService
    .getConfigAsync()
    .then((config) => {
      if (config) {
        console.log("Trantor configuration loaded successfully")
      }
    })
    .catch((error) => {
      console.error("Failed to load Trantor configuration:", error)
    })

  // Optional: open a welcome doc in VFS
  const welcome = vscode.Uri.parse(`${scheme}:/README.tmeta`)
  const welcomeContent = Buffer.from(
    JSON.stringify({ welcome: "Trantor metadata", ts: Date.now() }, null, 2),
  )
  vfs.seedFile(welcome, welcomeContent)
}

export function deactivate() {}
