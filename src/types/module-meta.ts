/**
 * 当前文件由 openapi-typescript-codegen 自动生成，请勿修改！！！
 *
 */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

export type ModuleMeta = {
  oid?: string
  key?: string
  name?: string
  description?: string
  access?: "Public" | "Private"
  lockedBy?: number
  /**
   * @deprecated
   */
  id?: number
  createdBy?: number
  createdAt?: string
  updatedBy?: number
  updatedAt?: string
  /**
   * @deprecated
   */
  parentKey?: string
  path?: string
  teamId?: number
  teamCode?: string
  appId?: number
  /**
   * 是否为扩展资源
   */
  extended?: boolean
  /**
   * 是否为可定制扩展资源，可任意修改
   */
  customExt?: boolean
  /**
   * 是否可被扩展
   */
  extensible?: boolean
  datasourceName?: string
  autoDDL?: boolean
  enableEnhance?: boolean
  isAuth?: boolean
  metaType?:
    | "Root"
    | "MenuRoot"
    | "Module"
    | "ModuleSourceLib"
    | "ExtModule"
    | "Ext"
    | "ExtNode"
    | "ModuleVariable"
    | "PromptVariable"
    | "FolderRoot"
    | "ErrorCodeRoot"
    | "TakeCodeRoot"
    | "StateConfigRoot"
    | "Model"
    | "Flow"
    | "Process"
    | "Event"
    | "StateConfig"
    | "Action"
    | "TakeCode"
    | "ErrorCode"
    | "Menu"
    | "MenuTree"
    | "Scene"
    | "View"
    | "Validation"
    | "ServiceDefinition"
    | "AIAgent"
    | "KnowledgeBase"
    | "Folder"
    | "WorkflowGroup"
    | "ConnectorInst"
    | "PortalIcon"
    | "MenuIcon"
    | "EventDefinition"
    | "Trigger"
    | "NoticeScene"
    | "Permission"
    | "PermissionView"
    | "DataCondition"
    | "DataControlDimension"
    | "ImportExportTemplate"
    | "PrintScene"
    | "Api"
    | "Overview"
    | "OverviewProcess"
  nativeModule?: boolean
}
