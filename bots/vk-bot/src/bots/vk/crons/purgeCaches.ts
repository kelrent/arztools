import BaseCron from '~/structures/BaseCron';
import logger from '~/logger';
import path from 'path';
import { SITES_DIR } from '~/envs';
import fileExists from '~/helpers/fileExists';
import fs from 'fs/promises';

interface CleanupConfig {
  directory: string;
  extension: string;
  maxAgeMs: number;
  description: string;
}

interface CleanupResult {
  deletedCount: number;
  errorCount: number;
}

class PurgeCachesCron extends BaseCron {
  constructor() {
    super({
      data: {
        name: 'purgeCaches',
        time: '0 * * * *',
        description: 'Очистка кэша различных команд',
        startOnAppStart: true
      },
      settings: undefined,
      beforeExecute: []
    });
  }

  private readonly config: CleanupConfig[] = [
    {
      directory: path.join(SITES_DIR, 'storage.arztools.tech', 'tech', 'logsdump'),
      extension: '.txt',
      maxAgeMs: 3_600_000 * 3, // 3 часа
      description: 'отчёт /logsdump'
    },
    {
      directory: path.join(SITES_DIR, 'storage.arztools.tech', 'tech', 'fullinfo'),
      extension: '.json',
      maxAgeMs: 86_400_000 * 2, // 2 дня
      description: 'отчёт /fullinfo'
    },
    {
      directory: path.join(SITES_DIR, 'storage.arztools.tech', 'tech', 'online'),
      extension: '.json',
      maxAgeMs: 86_400_000, // 1 день
      description: 'отчёт /online'
    }
  ];

  private async cleanupDirectory(config: CleanupConfig): Promise<CleanupResult> {
    const result: CleanupResult = { deletedCount: 0, errorCount: 0 };

    if (!(await fileExists(config.directory))) {
      return result;
    }

    const files = await fs.readdir(config.directory);
    const maxTime = Date.now() - config.maxAgeMs;

    const cleanupPromises = files
      .filter((file) => file.endsWith(config.extension))
      .map(async (file) => {
        const filePath = path.join(config.directory, file);
        try {
          const stats = await fs.stat(filePath);
          if (stats.mtime.getTime() < maxTime) {
            await fs.unlink(filePath);
            logger.log(`Удален старый ${config.description}: ${file}`);
            result.deletedCount++;
          }
        } catch (error) {
          logger.error(`Ошибка при обработке файла ${file}:`, error);
          result.errorCount++;
        }
      });

    await Promise.all(cleanupPromises);
    return result;
  }

  override async cmd() {
    if (process.env.NODE_ENV === 'development') {
      return;
    }

    try {
      await Promise.all(this.config.map((config) => this.cleanupDirectory(config)));
    } catch (error) {
      logger.error('Ошибка при очистке кэшей:', error);
    }
  }
}

export default new PurgeCachesCron();
