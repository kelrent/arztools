import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const readCookieFile = (filename: string): string => {
  const filePath = join(__dirname, '..', 'cookie', filename);
  try {
    return readFileSync(filePath, 'utf-8').trim();
  } catch (error) {
    throw new Error(`Failed to read cookie file ${filename}: ${error}`);
  }
};

export const LOGS_ARIZONA_COOKIE = readCookieFile('arizona.cookie.txt');
export const LOGS_RODINA_COOKIE = readCookieFile('rodina.cookie.txt');

