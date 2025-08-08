import * as vscode from "vscode"

export interface RequestConfig {
  baseURL?: string
  timeout?: number
  headers?: Record<string, string>
  retries?: number
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH"
  headers?: Record<string, string>
  body?: any
  timeout?: number
}

export class Request {
  private config: RequestConfig

  constructor(config: RequestConfig = {}) {
    this.config = {
      timeout: 10000,
      retries: 3,
      headers: {
        "Content-Type": "application/json",
      },
      ...config,
    }
  }

  public init(config: RequestConfig) {
    this.config = {
      ...this.config,
      ...config,
    }
  }

  async request<T = any>(url: string, options: RequestOptions = {}): Promise<T> {
    const fullUrl = this.config.baseURL ? `${this.config.baseURL}${url}` : url
    const headers = { ...this.config.headers, ...options.headers }
    const timeout = options.timeout || this.config.timeout

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)

    try {
      const response = await fetch(fullUrl, {
        method: options.method || "GET",
        headers,
        body: options.body ?? undefined,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      return (await response.json()) as T
    } catch (error) {
      clearTimeout(timeoutId)
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("Request timeout")
      }
      throw error
    }
  }

  async get<T = any>(url: string, options: Omit<RequestOptions, "method"> = {}): Promise<T> {
    return this.request<T>(url, { ...options, method: "GET" })
  }

  async post<T = any>(
    url: string,
    body?: any,
    options: Omit<RequestOptions, "method" | "body"> = {},
  ): Promise<T> {
    return this.request<T>(url, { ...options, method: "POST", body })
  }

  async put<T = any>(
    url: string,
    body?: any,
    options: Omit<RequestOptions, "method" | "body"> = {},
  ): Promise<T> {
    return this.request<T>(url, { ...options, method: "PUT", body })
  }

  async delete<T = any>(url: string, options: Omit<RequestOptions, "method"> = {}): Promise<T> {
    return this.request<T>(url, { ...options, method: "DELETE" })
  }
}
