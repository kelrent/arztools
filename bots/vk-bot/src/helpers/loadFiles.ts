import logger from '~/logger';
import { Dirent, readdirSync } from 'fs';
import path from 'path';

/**
 * Load all files in the specified directories.
 * @param {string} basePath - The base path to the directories.
 * @param {Dirent[]} dirs - The directories to load files from.
 * @returns {Promise<T[]>} - An array of loaded files.
 */
export default async <T>(basePath: string, dirs: Dirent[]): Promise<T[]> => {
  const array: T[] = [];

  const processDirectory = async (dirPath: string) => {
    const entries = readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const entryPath = path.join(dirPath, entry.name);

      if (entry.isDirectory()) {
        await processDirectory(entryPath);
      } else if (entry.isFile() && entry.name.endsWith('.ts')) {
        const importPath = `file://${entryPath}`;

        try {
          const module = await import(importPath);
          if (module.default) {
            array.push(module.default);
          } else {
            logger.warn(`В модуле не обнаружено экспорта по умолчанию: ${importPath}`);
          }
        } catch (err) {
          logger.error(`Не удалось загрузить модуль: ${importPath}`, err);
        }
      }
    }
  };

  for (const dirent of dirs) {
    const direntPath = path.join(basePath, dirent.name);

    if (dirent.isDirectory()) {
      await processDirectory(direntPath);
    } else if (dirent.isFile() && dirent.name.endsWith('.ts')) {
      const importPath = `file://${direntPath}`;

      try {
        const module = await import(importPath);
        if (module.default) {
          array.push(module.default);
        } else {
          logger.warn(`В модуле не обнаружено экспорта по умолчанию: ${importPath}`);
        }
      } catch (err) {
        logger.error(`Не удалось загрузить модуль: ${importPath}`, err);
      }
    }
  }

  return array;
};
