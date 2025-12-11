import path from 'path';
import os from 'os';

const isWindows = os.platform() === 'win32';

export function getDefaultRootPath() {
  if (isWindows) {
    return 'C:\\';
  }
  return os.homedir();
}

export function normalizePath(inputPath) {
  if (isWindows) {
    return inputPath.replace(/\//g, '\\');
  }
  return inputPath;
}

export function isPathAllowed(targetPath) {
  const resolvedPath = path.resolve(targetPath);
  
  if (isWindows) {
    const userProfile = os.homedir();
    const allowedPaths = [
      process.cwd(),
      userProfile,
      'C:\\',
      'D:\\',
      'E:\\',
      'F:\\',
      'G:\\',
      'H:\\',
      'I:\\',
      'J:\\',
      'K:\\',
      'L:\\',
      'M:\\',
      'N:\\',
      'O:\\',
      'P:\\',
      'Q:\\',
      'R:\\',
      'S:\\',
      'T:\\',
      'U:\\',
      'V:\\',
      'W:\\',
      'X:\\',
      'Y:\\',
      'Z:\\'
    ];
    
    return allowedPaths.some(allowedPath => 
      resolvedPath.toLowerCase().startsWith(allowedPath.toLowerCase())
    );
  } else {
    return resolvedPath.startsWith(process.cwd()) || 
           resolvedPath.startsWith('/home') || 
           resolvedPath.startsWith('/Users');
  }
}
