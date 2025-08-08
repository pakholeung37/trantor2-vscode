/**
 * 当前文件由 openapi-typescript-codegen 自动生成，请勿修改！！！
 *
 */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

import { ResourceType } from "./resource"
import type { ResourceNodeLite } from "./resource-node-lite"

export type ResourceVO = {
  type?: ResourceType
  key?: string
  name?: string
  parentPath?: string
  description?: string
  props?: Record<string, any>
  /**
   * @deprecated
   */
  parentKey?: string
  access?: "Public" | "Private"
  /**
   * @deprecated
   */
  id?: number
  /**
   * @deprecated
   */
  appId?: number
  /**
   * @deprecated
   */
  teamId?: number
  teamCode?: string
  createdBy?: number
  createdAt?: string
  updatedBy?: number
  updatedAt?: string
  lockedBy?: number
  posLeft?: number
  posRight?: number
  oid?: string
  extended?: boolean
  customExt?: boolean
  path?: Array<ResourceNodeLite>
}
