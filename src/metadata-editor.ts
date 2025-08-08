import * as vscode from "vscode"

export class MetadataCustomEditorProvider implements vscode.CustomReadonlyEditorProvider {
  public static readonly viewType = "trantor.metadataViewer"

  static register(context: vscode.ExtensionContext) {
    const provider = new MetadataCustomEditorProvider(context)
    return vscode.window.registerCustomEditorProvider(
      MetadataCustomEditorProvider.viewType,
      provider,
      {
        webviewOptions: { retainContextWhenHidden: true },
      },
    )
  }

  constructor(private readonly context: vscode.ExtensionContext) {}

  async openCustomDocument(
    uri: vscode.Uri,
    _openContext: vscode.CustomDocumentOpenContext,
    _token: vscode.CancellationToken,
  ): Promise<vscode.CustomDocument> {
    return { uri, dispose: () => {} }
  }

  async resolveCustomEditor(
    document: vscode.CustomDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken,
  ): Promise<void> {
    webviewPanel.webview.options = { enableScripts: true }
    webviewPanel.webview.html = this.getHtml(webviewPanel.webview)

    const load = async () => {
      try {
        const text = await vscode.workspace.fs.readFile(document.uri)
        const json = JSON.parse(new TextDecoder().decode(text))
        webviewPanel.webview.postMessage({ type: "set-data", value: json })
      } catch (e: any) {
        webviewPanel.webview.postMessage({ type: "set-data", value: { error: String(e) } })
      }
    }

    await load()

    webviewPanel.webview.onDidReceiveMessage(async (msg) => {
      if (msg.type === "ready") {
        await load()
      }
    })
  }

  private getHtml(webview: vscode.Webview) {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, "media", "metadataViewer.js"),
    )
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, "media", "metadataViewer.css"),
    )
    const nonce = String(Date.now())
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data:; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Trantor Metadata</title>
  <link rel="stylesheet" href="${styleUri}">
</head>
<body>
  <pre id="content">Loading...</pre>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`
  }
}
