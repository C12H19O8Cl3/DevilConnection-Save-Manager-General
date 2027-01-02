/**
 * FSA2FS — File System Access API 的 fs 风格封装
 *
 * 版权所有 (c) 2026 C12H19O8Cl3
 * 以 MIT 许可证发布（见仓库根目录 LICENSE）
 *
 * 说明：
 * 本文件代码在开发过程中借助 DeepSeek (https://deepseek.com) 辅助生成，
 * 并经人工审查、修改与整合。DeepSeek 用户协议约定输出权利归使用者所有。
 */


'use strict';

const constants = Object.freeze({
  F_OK: 0,
  X_OK: 1,
  W_OK: 2,
  R_OK: 4,
  COPYFILE_EXCL: 1
});

const errorCodes = {
  NotAllowedError: 'EACCES',
  SecurityError: 'EACCES',
  NotFoundError: 'ENOENT',
  TypeMismatchError: 'ENOTDIR',
  InvalidModificationError: 'EINVAL',
  NoModificationAllowedError: 'EACCES',
  NotSupportedError: 'ENOTSUP',
  AbortError: 'ABORT_ERR'
};

function makeError(code, syscall, path, dest) {
  const error = new Error(code + ': ' + syscall + " '" + path + "'");
  error.code = code;
  error.syscall = syscall;
  error.path = path;
  if (dest !== undefined) error.dest = dest;
  return error;
}

function translateError(error, syscall, path, dest, overrideCode) {
  if (error && typeof error.code === 'string') return error;
  const code = overrideCode || errorCodes[error && error.name];
  if (!code) return error;

  const translated = makeError(code, syscall, path, dest);
  translated.cause = error;
  return translated;
}

function normalizePath(path) {
  if (typeof path !== 'string') {
    throw new TypeError('The "path" argument must be a string');
  }
  if (path.indexOf('\0') !== -1) {
    throw Object.assign(new TypeError('Path must not contain a null byte'), {
      code: 'EINVAL'
    });
  }

  const parts = [];
  for (const part of path.split(/[\\/]+/)) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (!parts.length) throw makeError('EPERM', 'resolve', path);
      parts.pop();
    } else {
      parts.push(part);
    }
  }
  return parts;
}

function virtualPath(parts) {
  return '/' + parts.join('/');
}

function optionsWithEncoding(options) {
  if (typeof options === 'string') return { encoding: options };
  return options || {};
}

function encodeData(data, encoding) {
  if (typeof data === 'string') {
    const normalizedEncoding = (encoding || 'utf8').toLowerCase();
    if (normalizedEncoding !== 'utf8' && normalizedEncoding !== 'utf-8') {
      const error = new TypeError('Only UTF-8 string writes are supported');
      error.code = 'ERR_ENCODING_NOT_SUPPORTED';
      throw error;
    }
    return new TextEncoder().encode(data);
  }
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  if (typeof Blob !== 'undefined' && data instanceof Blob) return data;
  throw new TypeError('The "data" argument must be a string or binary data');
}

function decodeData(bytes, encoding) {
  if (!encoding) return bytes;
  try {
    return new TextDecoder(encoding).decode(bytes);
  } catch (error) {
    const unsupported = new TypeError('Unsupported text encoding: ' + encoding);
    unsupported.code = 'ERR_UNKNOWN_ENCODING';
    unsupported.cause = error;
    throw unsupported;
  }
}

function createStats(isFile, size, lastModified) {
  const timestamp = isFile ? lastModified : 0;
  return {
    dev: 0,
    ino: 0,
    mode: isFile ? 0o100666 : 0o040777,
    nlink: 1,
    uid: 0,
    gid: 0,
    rdev: 0,
    size: isFile ? size : 0,
    blksize: 0,
    blocks: isFile ? Math.ceil(size / 512) : 0,
    atime: new Date(timestamp),
    mtime: new Date(timestamp),
    ctime: new Date(timestamp),
    birthtime: new Date(timestamp),
    isFile: function () { return isFile; },
    isDirectory: function () { return !isFile; },
    isSymbolicLink: function () { return false; },
    isBlockDevice: function () { return false; },
    isCharacterDevice: function () { return false; },
    isFIFO: function () { return false; },
    isSocket: function () { return false; }
  };
}

function createFSOperations(rootHandle) {
  async function ensurePermission(mode, syscall, path) {
    if (typeof rootHandle.queryPermission !== 'function') return;
    let state;
    try {
      state = await rootHandle.queryPermission({ mode: mode });
      if (state !== 'granted' && typeof rootHandle.requestPermission === 'function') {
        state = await rootHandle.requestPermission({ mode: mode });
      }
    } catch (error) {
      throw translateError(error, syscall, path);
    }
    if (state !== 'granted') throw makeError('EACCES', syscall, path);
  }

  async function getDirectory(parts, create, syscall, originalPath) {
    let directory = rootHandle;
    for (const part of parts) {
      try {
        directory = await directory.getDirectoryHandle(part, { create: !!create });
      } catch (error) {
        throw translateError(error, syscall, originalPath, undefined,
          error && error.name === 'TypeMismatchError' ? 'ENOTDIR' : undefined);
      }
    }
    return directory;
  }

  async function getParent(path, syscall, createParents) {
    const parts = normalizePath(path);
    if (!parts.length) throw makeError('EISDIR', syscall, path);
    const name = parts.pop();
    const parent = await getDirectory(parts, createParents, syscall, path);
    return { parent: parent, name: name, parts: parts, path: path };
  }

  async function getEntry(parent, name, syscall, path) {
    try {
      return await parent.getDirectoryHandle(name);
    } catch (directoryError) {
      if (directoryError && directoryError.name === 'NotFoundError') {
        try {
          return await parent.getFileHandle(name);
        } catch (fileError) {
          throw translateError(fileError, syscall, path);
        }
      }
      if (directoryError && directoryError.name === 'TypeMismatchError') {
        try {
          return await parent.getFileHandle(name);
        } catch (fileError) {
          throw translateError(fileError, syscall, path);
        }
      }
      throw translateError(directoryError, syscall, path);
    }
  }

  async function getExisting(path, syscall) {
    const parts = normalizePath(path);
    if (!parts.length) return rootHandle;
    const parent = await getDirectory(parts.slice(0, -1), false, syscall, path);
    return getEntry(parent, parts[parts.length - 1], syscall, path);
  }

  async function getFile(path, syscall, create) {
    const target = await getParent(path, syscall, false);
    try {
      return await target.parent.getFileHandle(target.name, { create: !!create });
    } catch (error) {
      throw translateError(error, syscall, path, undefined,
        error && error.name === 'TypeMismatchError' ? 'EISDIR' : undefined);
    }
  }

  async function writeBytes(handle, bytes, append, syscall, path) {
    let writable;
    try {
      const file = append ? await handle.getFile() : null;
      writable = await handle.createWritable({ keepExistingData: !!append });
      if (append) await writable.seek(file.size);
      await writable.write(bytes);
      await writable.close();
    } catch (error) {
      if (writable && typeof writable.abort === 'function') {
        try {
          await writable.abort();
        } catch (abortError) {
          if (error && typeof error === 'object') error.abortError = abortError;
        }
      }
      throw translateError(error, syscall, path);
    }
  }

  async function readFile(path, options) {
    const opts = optionsWithEncoding(options);
    await ensurePermission('read', 'open', path);
    const handle = await getFile(path, 'open', false);
    try {
      const file = await handle.getFile();
      return decodeData(new Uint8Array(await file.arrayBuffer()), opts.encoding);
    } catch (error) {
      throw translateError(error, 'read', path);
    }
  }

  async function writeFile(path, data, options) {
    const opts = optionsWithEncoding(options);
    const flag = opts.flag || 'w';
    if (flag === 'a' || flag === 'ax') return appendFile(path, data, opts);
    if (flag !== 'w' && flag !== 'wx') {
      const error = new TypeError('Unsupported writeFile flag: ' + flag);
      error.code = 'ERR_INVALID_ARG_VALUE';
      throw error;
    }
    await ensurePermission('readwrite', 'open', path);
    const bytes = encodeData(data, opts.encoding);
    if (flag === 'wx') {
      try {
        await getExisting(path, 'open');
        throw makeError('EEXIST', 'open', path);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    const handle = await getFile(path, 'open', true);
    await writeBytes(handle, bytes, false, 'write', path);
  }

  async function appendFile(path, data, options) {
    const opts = optionsWithEncoding(options);
    if (opts.flag && opts.flag !== 'a' && opts.flag !== 'ax') {
      const error = new TypeError('Unsupported appendFile flag: ' + opts.flag);
      error.code = 'ERR_INVALID_ARG_VALUE';
      throw error;
    }
    await ensurePermission('readwrite', 'open', path);
    if (opts.flag === 'ax') {
      try {
        await getExisting(path, 'open');
        throw makeError('EEXIST', 'open', path);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    const bytes = encodeData(data, opts.encoding);
    const handle = await getFile(path, 'open', true);
    await writeBytes(handle, bytes, true, 'write', path);
  }

  const fs = {
    root: rootHandle,

    readFile: readFile,
    writeFile: writeFile,
    appendFile: appendFile,

    async readdir(path, options) {
      const opts = optionsWithEncoding(options);
      const dirPath = path === undefined ? '.' : path;
      await ensurePermission('read', 'scandir', dirPath);
      const parts = normalizePath(dirPath);
      const directory = await getDirectory(parts, false, 'scandir', dirPath);
      const entries = [];
      try {
        for await (const pair of directory.entries()) {
          const name = pair[0];
          const handle = pair[1];
          if (opts.withFileTypes) {
            entries.push({
              name: name,
              parentPath: virtualPath(parts),
              isFile: function () { return handle.kind === 'file'; },
              isDirectory: function () { return handle.kind === 'directory'; },
              isSymbolicLink: function () { return false; }
            });
          } else {
            entries.push(name);
          }
        }
      } catch (error) {
        throw translateError(error, 'scandir', dirPath);
      }
      if (opts.encoding && opts.encoding !== 'utf8' && opts.encoding !== 'utf-8') {
        const error = new TypeError('Only UTF-8 directory names are supported');
        error.code = 'ERR_ENCODING_NOT_SUPPORTED';
        throw error;
      }
      return entries;
    },

    async mkdir(path, options) {
      const opts = options || {};
      const parts = normalizePath(path);
      if (!parts.length) throw makeError('EEXIST', 'mkdir', path);
      await ensurePermission('readwrite', 'mkdir', path);

      if (opts.recursive) {
        let directory = rootHandle;
        let createdPath;
        for (let index = 0; index < parts.length; index++) {
          try {
            directory = await directory.getDirectoryHandle(parts[index]);
          } catch (error) {
            if (!error || error.name !== 'NotFoundError') {
              throw translateError(error, 'mkdir', path,
                undefined, error && error.name === 'TypeMismatchError' ? 'ENOTDIR' : undefined);
            }
            try {
              directory = await directory.getDirectoryHandle(parts[index], { create: true });
            } catch (createError) {
              throw translateError(createError, 'mkdir', path);
            }
            if (createdPath === undefined) createdPath = virtualPath(parts.slice(0, index + 1));
          }
        }
        return createdPath;
      }

      const target = await getParent(path, 'mkdir', false);
      try {
        await target.parent.getDirectoryHandle(target.name);
        throw makeError('EEXIST', 'mkdir', path);
      } catch (error) {
        const missing = error &&
          (error.name === 'NotFoundError' || error.code === 'ENOENT');
        if (!missing) {
          if (error && error.name === 'TypeMismatchError') {
            throw makeError('EEXIST', 'mkdir', path);
          }
          throw translateError(error, 'mkdir', path);
        }
      }
      try {
        await target.parent.getDirectoryHandle(target.name, { create: true });
      } catch (error) {
        throw translateError(error, 'mkdir', path);
      }
    },

    async stat(path) {
      await ensurePermission('read', 'stat', path);
      const handle = await getExisting(path, 'stat');
      if (handle.kind === 'directory') return createStats(false, 0, 0);
      try {
        const file = await handle.getFile();
        return createStats(true, file.size, file.lastModified);
      } catch (error) {
        throw translateError(error, 'stat', path);
      }
    },

    async lstat(path) {
      return fs.stat(path);
    },

    async access(path, mode) {
      const requestedMode = mode === undefined ? constants.F_OK : mode;
      if (requestedMode & constants.X_OK) {
        throw makeError('ENOTSUP', 'access', path);
      }
      await ensurePermission(
        requestedMode & constants.W_OK ? 'readwrite' : 'read',
        'access',
        path
      );
      await getExisting(path, 'access');
    },

    async unlink(path) {
      await ensurePermission('readwrite', 'unlink', path);
      const target = await getParent(path, 'unlink', false);
      try {
        await target.parent.getFileHandle(target.name);
        await target.parent.removeEntry(target.name);
      } catch (error) {
        throw translateError(error, 'unlink', path,
          undefined, error && error.name === 'TypeMismatchError' ? 'EISDIR' : undefined);
      }
    },

    async rmdir(path, options) {
      const opts = options || {};
      await ensurePermission('readwrite', 'rmdir', path);
      const target = await getParent(path, 'rmdir', false);
      try {
        await target.parent.getDirectoryHandle(target.name);
        await target.parent.removeEntry(target.name, { recursive: !!opts.recursive });
      } catch (error) {
        throw translateError(error, 'rmdir', path,
          undefined, error && error.name === 'TypeMismatchError' ? 'ENOTDIR' :
          error && error.name === 'InvalidModificationError' ? 'ENOTEMPTY' : undefined);
      }
    },

    async rm(path, options) {
      const opts = options || {};
      await ensurePermission('readwrite', 'rm', path);
      const parts = normalizePath(path);
      if (!parts.length) throw makeError('EPERM', 'rm', path);
      try {
        const parent = await getDirectory(parts.slice(0, -1), false, 'rm', path);
        await getEntry(parent, parts[parts.length - 1], 'rm', path);
        await parent.removeEntry(parts[parts.length - 1], { recursive: !!opts.recursive });
      } catch (error) {
        const translated = translateError(error, 'rm', path, undefined,
          error && error.name === 'InvalidModificationError' ? 'ENOTEMPTY' : undefined);
        if (opts.force && translated.code === 'ENOENT') return;
        throw translated;
      }
    },

    async copyFile(source, destination, mode) {
      if (mode !== undefined &&
        (!Number.isInteger(mode) || mode < 0 || (mode & ~constants.COPYFILE_EXCL))) {
        throw makeError('ENOTSUP', 'copyfile', source, destination);
      }
      await ensurePermission('readwrite', 'copyfile', destination);
      if (mode & constants.COPYFILE_EXCL) {
        try {
          await getExisting(destination, 'copyfile');
          throw makeError('EEXIST', 'copyfile', destination);
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
      }
      const contents = await readFile(source);
      await writeFile(destination, contents);
    },

    async rename(oldPath, newPath) {
      await ensurePermission('readwrite', 'rename', oldPath);
      const source = await getExisting(oldPath, 'rename');
      if (source === rootHandle) throw makeError('EPERM', 'rename', oldPath, newPath);
      const target = await getParent(newPath, 'rename', false);
      if (typeof source.move !== 'function') {
        throw makeError('ENOTSUP', 'rename', oldPath, newPath);
      }
      try {
        await source.move(target.parent, target.name);
      } catch (error) {
        throw translateError(error, 'rename', oldPath, newPath);
      }
    },

    async realpath(path) {
      await ensurePermission('read', 'realpath', path);
      await getExisting(path, 'realpath');
      return virtualPath(normalizePath(path));
    }
  };

  fs.constants = constants;
  return fs;
}

export default class FSA2FS {
  constructor(rootHandle) {
    if (!rootHandle || rootHandle.kind !== 'directory') {
      throw new TypeError('A directory handle is required');
    }

    this.root = rootHandle;
    this.constants = constants;
    this.promises = this;
    this._fs = createFSOperations(rootHandle);
  }

  static get isAvailable() {
    return typeof window !== 'undefined' &&
      typeof window.showDirectoryPicker === 'function';
  }

  static get constants() {
    return constants;
  }

  static async create(rootHandle) {
    if (!rootHandle) {
      if (!FSA2FS.isAvailable) {
        throw new Error('The File System Access API is not available in this browser');
      }
      rootHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
    }
    return new FSA2FS(rootHandle);
  }

  static async start(rootHandle) {
    const fs = await FSA2FS.create(rootHandle);
    window.fs = fs;
    return fs;
  }

  readFile(path, options) {
    return this._fs.readFile(path, options);
  }

  writeFile(path, data, options) {
    return this._fs.writeFile(path, data, options);
  }

  appendFile(path, data, options) {
    return this._fs.appendFile(path, data, options);
  }

  readdir(path, options) {
    return this._fs.readdir(path, options);
  }

  mkdir(path, options) {
    return this._fs.mkdir(path, options);
  }

  stat(path) {
    return this._fs.stat(path);
  }

  lstat(path) {
    return this._fs.lstat(path);
  }

  access(path, mode) {
    return this._fs.access(path, mode);
  }

  unlink(path) {
    return this._fs.unlink(path);
  }

  rmdir(path, options) {
    return this._fs.rmdir(path, options);
  }

  rm(path, options) {
    return this._fs.rm(path, options);
  }

  copyFile(source, destination, mode) {
    return this._fs.copyFile(source, destination, mode);
  }

  rename(oldPath, newPath) {
    return this._fs.rename(oldPath, newPath);
  }

  realpath(path) {
    return this._fs.realpath(path);
  }
}