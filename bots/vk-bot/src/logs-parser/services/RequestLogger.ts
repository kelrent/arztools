import path from 'path';
import fs from 'fs';
import logger from '~/logger';

export interface RequestLogEntry {
  timestamp: string;
  method: string;
  url: string;
  status?: number;
  duration?: number;
  error?: string;
}

export class RequestLogger {
  private enableFileLogging: boolean;
  private logFilePath: string;

  constructor(options?: { enableFileLogging?: boolean; logFilePath?: string }) {
    this.enableFileLogging = options?.enableFileLogging ?? true;
    this.logFilePath = options?.logFilePath ?? path.join(import.meta.dirname, '..', 'logs', 'requests.log');
  }

  logRequest(method: string, url: string): void {
    const entry: RequestLogEntry = {
      timestamp: new Date().toISOString(),
      method,
      url
    };

    this.writeLog(entry);
    logger.debug(`${method} ${url}`);
  }

  logResponse(method: string, url: string, status: number, duration: number): void {
    const entry: RequestLogEntry = {
      timestamp: new Date().toISOString(),
      method,
      url,
      status,
      duration
    };

    this.writeLog(entry);
    logger.debug(`${method} ${url} - ${status} (${duration}ms)`);
  }

  logError(method: string, url: string, error: Error): void {
    const entry: RequestLogEntry = {
      timestamp: new Date().toISOString(),
      method,
      url,
      error: error.message
    };

    this.writeLog(entry);
    logger.error(`${method} ${url} - ERROR: ${error.message}`);
  }

  private writeLog(entry: RequestLogEntry): void {
    if (!this.enableFileLogging) {
      return;
    }

    try {
      const logsDir = path.dirname(this.logFilePath);
      if (!fs.existsSync(logsDir)) {
        fs.mkdirSync(logsDir, { recursive: true });
      }

      const logLine = this.formatLogEntry(entry);
      fs.appendFileSync(this.logFilePath, logLine + '\n');
    } catch { }
  }

  private formatLogEntry(entry: RequestLogEntry): string {
    const parts = [entry.timestamp, entry.method, entry.url];

    if (entry.status) {
      parts.push(`status=${entry.status}`);
    }

    if (entry.duration) {
      parts.push(`duration=${entry.duration}ms`);
    }

    if (entry.error) {
      parts.push(`error="${entry.error}"`);
    }

    return parts.join(' | ');
  }
}
