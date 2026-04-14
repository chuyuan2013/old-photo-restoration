import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

// API基础配置
const API_BASE_URL = 'https://api.gemini.google.com/v1';
const API_KEY = 'YOUR_API_KEY'; // 实际项目中应该从环境变量获取

// 日志级别
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

// 日志系统
class Logger {
  private logs: Array<{
    timestamp: Date;
    level: LogLevel;
    message: string;
    data?: any;
  }> = [];

  log(level: LogLevel, message: string, data?: any) {
    const logEntry = {
      timestamp: new Date(),
      level,
      message,
      data
    };
    this.logs.push(logEntry);
    
    // 控制台输出
    switch (level) {
      case 'debug':
        console.debug(`[DEBUG] ${message}`, data);
        break;
      case 'info':
        console.info(`[INFO] ${message}`, data);
        break;
      case 'warn':
        console.warn(`[WARN] ${message}`, data);
        break;
      case 'error':
        console.error(`[ERROR] ${message}`, data);
        break;
    }
  }

  getLogs() {
    return this.logs;
  }

  clearLogs() {
    this.logs = [];
  }
}

const logger = new Logger();

// API客户端
class APIClient {
  private axios: AxiosInstance;
  private maxRetries = 3;
  private retryDelay = 1000;

  constructor() {
    this.axios = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      timeout: 30000 // 30秒超时
    });

    // 请求拦截器
    this.axios.interceptors.request.use(
      (config) => {
        logger.log('debug', 'API Request', {
          url: config.url,
          method: config.method,
          data: config.data
        });
        return config;
      },
      (error) => {
        logger.log('error', 'API Request Error', error);
        return Promise.reject(error);
      }
    );

    // 响应拦截器
    this.axios.interceptors.response.use(
      (response) => {
        logger.log('debug', 'API Response', {
          url: response.config.url,
          status: response.status,
          data: response.data
        });
        return response;
      },
      (error) => {
        logger.log('error', 'API Response Error', {
          url: error.config?.url,
          status: error.response?.status,
          message: error.message
        });
        return Promise.reject(error);
      }
    );
  }

  // 带重试机制的请求方法
  private async requestWithRetry<T>(config: AxiosRequestConfig, retries = 0): Promise<T> {
    try {
      const response: AxiosResponse<T> = await this.axios(config);
      return response.data;
    } catch (error: any) {
      if (retries < this.maxRetries && this.isRetryableError(error)) {
        logger.log('warn', `Request failed, retrying (${retries + 1}/${this.maxRetries})`, {
          url: config.url,
          error: error.message
        });
        await this.delay(this.retryDelay * (retries + 1));
        return this.requestWithRetry<T>(config, retries + 1);
      }
      throw error;
    }
  }

  // 判断是否是可重试的错误
  private isRetryableError(error: any): boolean {
    // 网络错误或服务器错误（5xx）
    return !error.response || (error.response.status >= 500 && error.response.status < 600);
  }

  // 延迟函数
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 修复照片
  async restorePhoto(image: File): Promise<{ restoredImage: string }> {
    const formData = new FormData();
    formData.append('image', image);

    const config: AxiosRequestConfig = {
      url: '/restoration',
      method: 'POST',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    };

    return this.requestWithRetry<{ restoredImage: string }>(config);
  }

  // 获取API调用日志
  getLogs() {
    return logger.getLogs();
  }

  // 清除API调用日志
  clearLogs() {
    logger.clearLogs();
  }
}

export const apiClient = new APIClient();
export default apiClient;