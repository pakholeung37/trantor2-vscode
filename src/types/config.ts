/**
 * 应用配置接口
 */
export interface AppConfig {
  /** 主机地址 */
  host: string;
  /** Cookie 名称 */
  cookieName: string;
  /** Cookie 值 */
  cookieValue: string;
  /** Cookie 域名 */
  cookieDomain: string;
  /** 团队 ID */
  teamId: number;
//   /** 分支 ID */
//   branchId: number;
//   /** Portal Key */
//   portalKey: number;
}

/**
 * 配置验证结果
 */
export interface ConfigValidationResult {
  isValid: boolean;
  missingFields: string[];
  errors: string[];
}
