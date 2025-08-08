import * as vscode from "vscode"
import { TrantorVfsProvider } from "./vfs-provider"
import { MetadataCustomEditorProvider } from "./metadata-editor"
import { ConfigService } from "./services/config-service"

export function activate(context: vscode.ExtensionContext) {
  const scheme = "trantor"
  const configService = ConfigService.getInstance()
  let vfsProvider: TrantorVfsProvider | null = null

  // Initialize configuration first, then register providers and commands
  configService
    .getConfigAsync()
    .then(async (config) => {
      if (config) {
        console.log("Trantor configuration loaded successfully")
        vfsProvider = await registerProvidersAndCommands(context, scheme, vfsProvider)
      } else {
        vscode.window.showWarningMessage(
          "Trantor configuration not found. Please configure the extension first.",
        )
      }
    })
    .catch((error) => {
      console.error("Failed to load Trantor configuration:", error)
      vscode.window.showErrorMessage(
        `Failed to load Trantor configuration: ${error.message || error}`,
      )
    })

  // Register reload config command immediately (doesn't depend on config)
  context.subscriptions.push(
    vscode.commands.registerCommand("trantor.reloadConfig", async () => {
      try {
        const config = await configService.reloadConfig()
        if (config) {
          vscode.window.showInformationMessage("Trantor configuration reloaded successfully.")
          // Refresh VFS if already initialized
          if (vfsProvider) {
            await vfsProvider.refresh()
            vscode.window.showInformationMessage("VFS refreshed with new configuration.")
          } else {
            // Register providers if not already done
            vfsProvider = await registerProvidersAndCommands(context, scheme, vfsProvider)
          }
        } else {
          vscode.window.showWarningMessage("Failed to load Trantor configuration.")
        }
      } catch (error) {
        vscode.window.showErrorMessage(`Failed to reload configuration: ${error}`)
      }
    }),
  )
}

async function registerProvidersAndCommands(
  context: vscode.ExtensionContext,
  scheme: string,
  existingVfs?: TrantorVfsProvider | null,
): Promise<TrantorVfsProvider> {
  // Use existing VFS or create new one
  const vfs = existingVfs || new TrantorVfsProvider()

  // Only register VFS if not already registered
  if (!existingVfs) {
    context.subscriptions.push(
      vscode.workspace.registerFileSystemProvider(scheme, vfs, { isCaseSensitive: true }),
    )
  }

  // Command to mount a virtual workspace folder
  if (!existingVfs) {
    context.subscriptions.push(
      vscode.commands.registerCommand("trantor.mountVFS", async () => {
        const uri = vscode.Uri.parse(`${scheme}:/`)
        const name = "Trantor Virtual Workspace"
        const wsFolders = vscode.workspace.workspaceFolders || []
        const alreadyMounted = wsFolders.find(
          (f: vscode.WorkspaceFolder) => f.uri.scheme === scheme,
        )
        if (!alreadyMounted) {
          await vscode.workspace.updateWorkspaceFolders(wsFolders.length, 0, { uri, name })
        }
        vscode.window.showInformationMessage("Trantor Virtual FS mounted.")
      }),
    )

    // Command to refresh VFS content
    context.subscriptions.push(
      vscode.commands.registerCommand("trantor.refreshVFS", async () => {
        try {
          await vfs.refresh()
          vscode.window.showInformationMessage("Trantor Virtual FS refreshed.")
        } catch (error) {
          vscode.window.showErrorMessage(`Failed to refresh VFS: ${error}`)
        }
      }),
    )

    // Command to refresh a specific module
    context.subscriptions.push(
      vscode.commands.registerCommand("trantor.refreshModule", async (uri?: vscode.Uri) => {
        try {
          let moduleName: string | undefined
          
          if (uri && uri.scheme === scheme) {
            // Extract module name from URI path
            const pathParts = uri.path.split('/').filter(Boolean)
            moduleName = pathParts[0]
          } else {
            // Show quick pick to select module
            const moduleNames = vfs.getModuleNames()
            if (moduleNames.length === 0) {
              vscode.window.showWarningMessage("No modules found to refresh.")
              return
            }
            moduleName = await vscode.window.showQuickPick(moduleNames, {
              placeHolder: "Select a module to refresh"
            })
          }

          if (moduleName) {
            await vfs.refreshModule(moduleName)
            vscode.window.showInformationMessage(`Module "${moduleName}" refreshed.`)
          }
        } catch (error) {
          vscode.window.showErrorMessage(`Failed to refresh module: ${error}`)
        }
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

    // Register custom editor for metadata
    context.subscriptions.push(MetadataCustomEditorProvider.register(context))

    // Command to activate icon theme
    context.subscriptions.push(
      vscode.commands.registerCommand("trantor.activateIconTheme", async () => {
        try {
          await vscode.commands.executeCommand('workbench.iconTheme.select', 'trantor-icons')
          vscode.window.showInformationMessage("Trantor icon theme activated.")
        } catch (error) {
          vscode.window.showErrorMessage(`Failed to activate icon theme: ${error}`)
        }
      }),
    )

    // Optional: open a welcome doc in VFS
    const welcome = vscode.Uri.parse(`${scheme}:/README.tmeta`)
    const welcomeContent = Buffer.from(
      JSON.stringify({ welcome: "Trantor metadata", ts: Date.now() }, null, 2),
    )
    vfs.seedFile(welcome, welcomeContent)
  }

  return vfs
}

export function deactivate() {}
