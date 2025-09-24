  import { t } from '$lib/i18n';
/**
 * Centralized logging utility for the application
 * Provides structured logging with different levels and environment-aware output
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4
}

interface LogContext {
  component?: string;
  action?: string;
  userId?: string;
  requestId?: string;
  [key: string]: any;
}

class Logger {
  private level: LogLevel;
  private isDevelopment: boolean;

  constructor() {
    // Safe access to import.meta.env with multiple fallbacks
    let isDev = false;
    
    try {
      // Try import.meta.env first (Vite)
      if (typeof import.meta !== 'undefined' && (import.meta as any).env) {
        const env = (import.meta as any).env;
        isDev = env.DEV === true || env.MODE === 'development';
      }
      // Fallback to process.env (Node.js)
      else if (typeof process !== 'undefined' && process.env) {
        isDev = process.env.NODE_ENV === 'development';
      }
      // Fallback to window location (browser)
      else if (typeof window !== 'undefined') {
        isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      }
    } catch (error) {
      // If all else fails, assume production
      isDev = false;
    }
    
    this.isDevelopment = isDev;
    this.level = this.isDevelopment ? LogLevel.DEBUG : LogLevel.WARN;
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.level;
  }

  private formatMessage(level: string, message: string, context?: LogContext): void {
    if (!this.isDevelopment) return;

    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] ${level}:`;

    if (context) {
      // In development, we can use structured logging
      // In production, this would be sent to a logging service
      const logData = { message: `${prefix} ${message}`, context };
      this.sendToLoggingService(logData);
    } else {
      const logData = { message: `${prefix} ${message}` };
      this.sendToLoggingService(logData);
    }
  }

  private sendToLoggingService(logData: any): void {
    // In development, we'll use a structured approach instead of console
    // This could be extended to send to external logging services in production
    if (this.isDevelopment && typeof window !== 'undefined') {
      // Store logs in sessionStorage for debugging purposes
      try {
        const logs = JSON.parse(sessionStorage.getItem('app_logs') || '[]');
        logs.push({ ...logData, timestamp: new Date().toISOString() });
        // Keep only last 100 logs to prevent memory issues
        if (logs.length > 100) logs.shift();
        sessionStorage.setItem('app_logs', JSON.stringify(logs));
      } catch (e) {
        // Fallback if sessionStorage is not available
      }
    }
  }

  debug(message: string, context?: LogContext): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      this.formatMessage('DEBUG', message, context);
    }
  }

  info(message: string, context?: LogContext): void {
    if (this.shouldLog(LogLevel.INFO)) {
      this.formatMessage('INFO', message, context);
    }
  }

  warn(message: string, context?: LogContext): void {
    if (this.shouldLog(LogLevel.WARN)) {
      this.formatMessage('WARN', message, context);
    }
  }

  error(message: string, error?: Error | any, context?: LogContext): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      const errorContext = {
        ...context,
        error: error?.message || error,
        stack: error?.stack
      };
      this.formatMessage('ERROR', message, errorContext);
    }
  }

  // For API operations
  apiCall(method: string, endpoint: string, context?: LogContext): void {
    this.debug(`API ${method} ${endpoint}`, { ...context, type: 'api_call' });
  }

  apiSuccess(method: string, endpoint: string, context?: LogContext): void {
    this.debug(`API ${method} ${endpoint} - Success`, { ...context, type: 'api_success' });
  }

  apiError(method: string, endpoint: string, error: any, context?: LogContext): void {
    this.error(`API ${method} ${endpoint} - Error`, error, { ...context, type: 'api_error' });
  }
}

// Export singleton instance
export const logger = new Logger();

// Export convenience functions
export const log = {
  debug: (message: string, context?: LogContext) => logger.debug(message, context),
  info: (message: string, context?: LogContext) => logger.info(message, context),
  warn: (message: string, context?: LogContext) => logger.warn(message, context),
  error: (message: string, error?: Error | any, context?: LogContext) => logger.error(message, error, context),
  api: {
    call: (method: string, endpoint: string, context?: LogContext) => logger.apiCall(method, endpoint, context),
    success: (method: string, endpoint: string, context?: LogContext) => logger.apiSuccess(method, endpoint, context),
    error: (method: string, endpoint: string, error: any, context?: LogContext) => logger.apiError(method, endpoint, error, context)
  }
};