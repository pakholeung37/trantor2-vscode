import { ConfigService } from './config-service';

export class ResourceService {
  private configService: ConfigService;

  constructor() {
    this.configService = ConfigService.getInstance();
  }

  /**
   * 获取资源树
   */
  async getTree() {
    const headers = await this.configService.getRequestHeaders();
    if (!headers) {
      throw new Error('Configuration not found. Please set up your Trantor connection settings.');
    }

    const apiUrl = await this.configService.buildApiUrl('/api/trantor/console/resource-node/tree');
    if (!apiUrl) {
      throw new Error('Failed to build API URL.');
    }

    const teamAndBranch = await this.configService.getTeamAndBranchInfo();
    if (!teamAndBranch) {
      throw new Error('Team and branch information not found.');
    }

    // 构建查询参数
    const queryParams = new URLSearchParams({
      teamId: teamAndBranch.teamId.toString(),
      branchId: teamAndBranch.branchId.toString(),
      portalKey: teamAndBranch.portalKey.toString(),
    });

    const fullUrl = `${apiUrl}?${queryParams.toString()}`;

    try {
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Failed to fetch resource tree:', error);
      throw error;
    }
  }

  /**
   * 获取特定资源的详细信息
   */
  async getResource(resourceId: string) {
    const headers = await this.configService.getRequestHeaders();
    if (!headers) {
      throw new Error('Configuration not found. Please set up your Trantor connection settings.');
    }

    const apiUrl = await this.configService.buildApiUrl(`/api/trantor/console/resource/${resourceId}`);
    if (!apiUrl) {
      throw new Error('Failed to build API URL.');
    }

    const teamAndBranch = await this.configService.getTeamAndBranchInfo();
    if (!teamAndBranch) {
      throw new Error('Team and branch information not found.');
    }

    const queryParams = new URLSearchParams({
      teamId: teamAndBranch.teamId.toString(),
      branchId: teamAndBranch.branchId.toString(),
      portalKey: teamAndBranch.portalKey.toString(),
    });

    const fullUrl = `${apiUrl}?${queryParams.toString()}`;

    try {
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Failed to fetch resource ${resourceId}:`, error);
      throw error;
    }
  }
}
