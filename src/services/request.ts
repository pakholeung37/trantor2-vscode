export interface RequestConfig {
  baseURL?: string
  timeout?: number
  headers?: Record<string, string>
  retries?: number
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "HEAD"
  headers?: Record<string, string>
  body?: any
  query?: Record<string, any>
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
    let fullUrl = this.config.baseURL ? `${this.config.baseURL}${url}` : url

    // Add query parameters if provided
    if (options.query) {
      const queryParams = new URLSearchParams()
      Object.entries(options.query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value))
        }
      })
      if (queryParams.toString()) {
        fullUrl += (fullUrl.includes("?") ? "&" : "?") + queryParams.toString()
      }
    }

    const headers = { ...this.config.headers, ...options.headers }
    const timeout = options.timeout || this.config.timeout

    // Don't include body for GET/HEAD requests
    const method = options.method || "GET"
    const requestBody = method === "GET" || method === "HEAD" ? undefined : options.body

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)

    console.log(`[Request] ${method} ${fullUrl}`, {
      headers: headers,
      body: requestBody,
    })

    try {
      const fetchOptions: RequestInit = {
        method,
        headers,
        signal: controller.signal,
      }

      if (requestBody !== undefined) {
        fetchOptions.body = JSON.stringify(requestBody)
      }

      const response = await fetch(fullUrl, fetchOptions)

      clearTimeout(timeoutId)

      if (!response.ok) {
        const errorText = await response.text()
        console.error(`[Error Response] ${errorText}`)
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const result = await response.json()
      return result as T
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
