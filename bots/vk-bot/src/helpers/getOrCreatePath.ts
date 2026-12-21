import fs from 'fs';
import path from 'path';

/**
 * Get or create a path
 * @param pathStr
 */
export default (pathStr: string) => {
  const fullPath = path.resolve(pathStr);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }

  return fullPath;
};
