import { ResourceVO, TempTree } from "../types"
import { ModuleMeta } from "../types/module-meta"
import { ConfigService } from "./config-service"
import { Request } from "./request"

export class ResourceService {
  private configService: ConfigService

  private request: Request

  constructor() {
    this.configService = ConfigService.getInstance()
    const config = this.configService.getConfig()!
    this.request = new Request({
      baseURL: config.host,
      headers: {
        Accept: "application/json, text/plain, */*",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        cookie: `${config.cookieName}=${config.cookieValue}`,
        "Trantor2-Team": config.teamId + "",
        "Trantor2-TrantorTeamDTO": config.teamId + "",
      },
    })
  }

  getModuleFolders({ module }: { module: string }) {
    return this.request.get<{
      requestId: string
      success: boolean
      data: TempTree
    }>("/api/trantor/console/resource-node/tree", {
      query: {
        teamId: this.configService.getConfig()?.teamId,
      },
      headers: {
        "Trantor2-App": module,
      },
    })
  }

  getResourceByKey = ({
    metaType,
    key,
  }: {
    metaType: string
    key: string
  }): Promise<{ success: boolean; data: ResourceVO }> => {
    return this.request.get(`/api/trantor/console/resource-node/${metaType}/${key}`)
  }

  getModules({ type = "Module" }: { type?: "Module" | "Portal" }) {
    return this.request.get<{ success: boolean; data: ModuleMeta[] }>(
      `/api/trantor/console/module/query`,
      {
        query: {
          type,
        },
      },
    )
  }
}
