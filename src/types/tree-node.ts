/**
 * 当前文件由 openapi-typescript-codegen 自动生成，请勿修改！！！
 *
 */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

import { ResourceSubType, ResourceType } from "./resource"

export type TreeNode = {
  key?: string
  type?: ResourceType
  subType?: ResourceSubType
  name?: string
  path?: string
  innerKey?: string
  innerType?: string
  innerName?: string
  isInner?: boolean
  extended?: boolean
  children?: TreeNode[]
}
