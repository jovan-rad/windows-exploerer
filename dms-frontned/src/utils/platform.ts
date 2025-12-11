export const isWindows = (): boolean => {
  if (typeof window !== 'undefined') {
    return navigator.userAgent.toLowerCase().includes('windows');
  }
  return false;
};

export const isLinux = (): boolean => {
  if (typeof window !== 'undefined') {
    return navigator.userAgent.toLowerCase().includes('linux');
  }
  return false;
};

export const isMac = (): boolean => {
  if (typeof window !== 'undefined') {
    return navigator.userAgent.toLowerCase().includes('mac');
  }
  return false;
};

export const getDefaultRootPath = (): string => {
  if (typeof window === 'undefined') {
    return '/home';
  }
  
  if (isWindows()) {
    return '\\';
  } else if (isMac()) {
    return '/Users';
  } else {
    return '/home';
  }
};

export const normalizePath = (inputPath: string): string => {
  if (isWindows()) {
    return inputPath.replace(/\//g, '\\');
  }
  return inputPath;
};

export const formatPathForDisplay = (path: string): string => {
  if (isWindows()) {
    return path.replace(/\//g, '\\');
  }
  return path;
};

export const getPathSeparator = (): string => {
  return isWindows() ? '\\' : '/';
};

export const isDriveLetter = (path: string): boolean => {
  return isWindows() && /^[A-Z]:\\?$/.test(path);
};

export const getWindowsDrives = (): string[] => {
  const commonDrives = ['C:\\', 'D:\\', 'E:\\', 'F:\\'];
  return commonDrives;
};

export const getAvailableWindowsDrives = async (): Promise<string[]> => {
  const drives = [];
  for (let i = 0; i < 26; i++) {
    const driveLetter = String.fromCharCode(65 + i);
    drives.push(`${driveLetter}:\\`);
  }
  return drives;
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

export const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(new Date(date));
};
