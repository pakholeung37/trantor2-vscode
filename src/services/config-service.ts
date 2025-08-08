import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { AppConfig, ConfigValidationResult } from '../types/config';

/**
 * 配置服务，用于管理应用配置
 */
export class ConfigService {
  private static instance: ConfigService;
  private config: AppConfig | null = null;
  
  private constructor() {}
  
  public static getInstance(): ConfigService {
    if (!ConfigService.instance) {
      ConfigService.instance = new ConfigService();
    }
    return ConfigService.instance;
  }

  /**
   * 获取配置，优先从工作区的 .env 文件读取，然后从 VS Code 设置读取
   */
  public async getConfig(): Promise<AppConfig | null> {
    if (this.config) {
      return this.config;
    }

    // 1. 尝试从工作区的 .env 文件读取
    const envConfig = await this.loadFromEnvFile();
    if (envConfig && this.validateConfig(envConfig).isValid) {
      this.config = envConfig;
      return this.config;
    }

    // 2. 尝试从 VS Code 设置读取
    const vscodeConfig = this.loadFromVSCodeSettings();
    if (vscodeConfig && this.validateConfig(vscodeConfig).isValid) {
      this.config = vscodeConfig;
      return this.config;
    }

    // 3. 如果都没有，提示用户配置
    await this.promptUserToConfigureSettings();
    return null;
  }

  /**
   * 从工作区的 .env 文件加载配置
   */
  private async loadFromEnvFile(): Promise<AppConfig | null> {
    try {
      const workspaceFolders = vscode.workspace.workspaceFolders;
      if (!workspaceFolders || workspaceFolders.length === 0) {
        return null;
      }

      const envPath = path.join(workspaceFolders[0]!.uri.fsPath, '.env');
      if (!fs.existsSync(envPath)) {
        return null;
      }

      const envContent = fs.readFileSync(envPath, 'utf8');
      const envVars = this.parseEnvFile(envContent);

      return {
        host: envVars.HOST || '',
        cookieName: envVars.COOKIE_NAME || '',
        cookieValue: envVars.COOKIE_VALUE || '',
        cookieDomain: envVars.COOKIE_DOMAIN || '',
        teamId: parseInt(envVars.TEAM_ID || '0', 10),
        branchId: parseInt(envVars.BRANCH_ID || '0', 10),
        portalKey: parseInt(envVars.PROTAL_KEY || '0', 10), // 注意：原文件中是 PROTAL_KEY
      };
    } catch (error) {
      console.error('Error loading .env file:', error);
      return null;
    }
  }

  /**
   * 从 VS Code 设置加载配置
   */
  private loadFromVSCodeSettings(): AppConfig | null {
    const config = vscode.workspace.getConfiguration('trantor');
    
    return {
      host: config.get<string>('host') || '',
      cookieName: config.get<string>('cookieName') || '',
      cookieValue: config.get<string>('cookieValue') || '',
      cookieDomain: config.get<string>('cookieDomain') || '',
      teamId: config.get<number>('teamId') || 0,
      branchId: config.get<number>('branchId') || 0,
      portalKey: config.get<number>('portalKey') || 0,
    };
  }

  /**
   * 解析 .env 文件内容
   */
  private parseEnvFile(content: string): Record<string, string> {
    const result: Record<string, string> = {};
    const lines = content.split('\n');
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine && !trimmedLine.startsWith('#')) {
        const [key, ...valueParts] = trimmedLine.split('=');
        if (key && valueParts.length > 0) {
          result[key.trim()] = valueParts.join('=').trim();
        }
      }
    }
    
    return result;
  }

  /**
   * 验证配置完整性
   */
  public validateConfig(config: AppConfig): ConfigValidationResult {
    const missingFields: string[] = [];
    const errors: string[] = [];

    if (!config.host) {
      missingFields.push('host');
    } else if (!this.isValidUrl(config.host)) {
      errors.push('HOST must be a valid URL');
    }

    if (!config.cookieName) {
      missingFields.push('cookieName');
    }

    if (!config.cookieValue) {
      missingFields.push('cookieValue');
    }

    if (!config.cookieDomain) {
      missingFields.push('cookieDomain');
    }

    if (!config.teamId || config.teamId <= 0) {
      missingFields.push('teamId');
    }

    if (!config.branchId || config.branchId <= 0) {
      missingFields.push('branchId');
    }

    if (!config.portalKey || config.portalKey <= 0) {
      missingFields.push('portalKey');
    }

    return {
      isValid: missingFields.length === 0 && errors.length === 0,
      missingFields,
      errors,
    };
  }

  /**
   * 验证 URL 格式
   */
  private isValidUrl(urlString: string): boolean {
    try {
      new URL(urlString);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 提示用户配置设置
   */
  private async promptUserToConfigureSettings(): Promise<void> {
    const action = await vscode.window.showWarningMessage(
      'Trantor extension requires configuration. Please set up your connection settings.',
      'Open Settings',
      'Create .env file'
    );

    if (action === 'Open Settings') {
      await vscode.commands.executeCommand('workbench.action.openSettings', 'trantor');
    } else if (action === 'Create .env file') {
      await this.createEnvTemplate();
    }
  }

  /**
   * 创建 .env 模板文件
   */
  private async createEnvTemplate(): Promise<void> {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      vscode.window.showErrorMessage('No workspace folder found. Please open a folder first.');
      return;
    }

    const envPath = path.join(workspaceFolders[0]!.uri.fsPath, '.env');
    const templateContent = `# Trantor Configuration
HOST=https://console-test.app.terminus.io
COOKIE_NAME=t_iam_test
COOKIE_VALUE=
COOKIE_DOMAIN=.terminus.io
TEAM_ID=54
BRANCH_ID=84
PROTAL_KEY=517787
`;

    try {
      fs.writeFileSync(envPath, templateContent);
      const document = await vscode.workspace.openTextDocument(envPath);
      await vscode.window.showTextDocument(document);
      
      vscode.window.showInformationMessage(
        'Created .env template file. Please fill in your configuration values.',
        'OK'
      );
    } catch (error) {
      vscode.window.showErrorMessage(`Failed to create .env file: ${error}`);
    }
  }

  /**
   * 重新加载配置（清除缓存）
   */
  public async reloadConfig(): Promise<AppConfig | null> {
    this.config = null;
    return this.getConfig();
  }

  /**
   * 获取请求头，包含认证信息
   */
  public async getRequestHeaders(): Promise<Record<string, string> | null> {
    const config = await this.getConfig();
    if (!config) {
      return null;
    }

    return {
      'Content-Type': 'application/json',
      'Cookie': `${config.cookieName}=${config.cookieValue}`,
      'User-Agent': 'Trantor-VSCode-Extension/1.0.0',
    };
  }

  /**
   * 构建 API URL
   */
  public async buildApiUrl(endpoint: string): Promise<string | null> {
    const config = await this.getConfig();
    if (!config) {
      return null;
    }

    const baseUrl = config.host.endsWith('/') ? config.host.slice(0, -1) : config.host;
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    
    return `${baseUrl}${cleanEndpoint}`;
  }

  /**
   * 获取当前配置的团队和分支信息
   */
  public async getTeamAndBranchInfo(): Promise<{ teamId: number; branchId: number; portalKey: number } | null> {
    const config = await this.getConfig();
    if (!config) {
      return null;
    }

    return {
      teamId: config.teamId,
      branchId: config.branchId,
      portalKey: config.portalKey,
    };
  }
}
