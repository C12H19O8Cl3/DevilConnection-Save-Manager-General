# FSA2FS

`FSA2FS.js` 在浏览器中以 File System Access API 封装常用的异步文件操作。所有路径都相对于用户授权的目录根句柄，不会访问授权目录以外的文件。

## 使用

在加载 `FSA2FS.js` 后，可由模块弹出目录选择器，也可传入已经授权的目录句柄：

```js
const fs = await FSA2FS.create();
// 或：const fs = await FSA2FS.create(directoryHandle);

await fs.mkdir('notes', { recursive: true });
await fs.writeFile('notes/today.txt', 'hello');
const text = await fs.readFile('notes/today.txt', 'utf8');
```

`FSA2FS.start()` 与现有页面的 `start()` 入口兼容：选择目录并将实例保存到 `window.fs`。实例方法也可通过 `fs.promises` 访问。

## 支持的接口

- 文件：`readFile`、`writeFile`、`appendFile`、`copyFile`、`rename`、`unlink`
- 目录：`readdir`、`mkdir`、`rmdir`、`rm`
- 查询：`stat`、`lstat`、`access`、`realpath`
- 常量：`F_OK`、`R_OK`、`W_OK`、`X_OK`、`COPYFILE_EXCL`

相对路径和以 `/` 开头的路径都以授权目录为根；路径分隔符 `/`、`\` 均可用。试图通过 `..` 越过根目录会以 `EPERM` 拒绝。默认 `readFile` 返回 `Uint8Array`，传入受浏览器 `TextDecoder` 支持的编码时返回字符串。字符串写入目前仅支持 UTF-8；写入也接受 `ArrayBuffer`、TypedArray、DataView 和 Blob。

`readdir(path, { withFileTypes: true })` 返回含 `name`、`isFile()`、`isDirectory()` 等成员的 Dirent-like 对象。`stat`/`lstat` 提供 Node 风格的近似对象；FSA 不提供目录时间、inode、所有者等完整元数据。`realpath` 返回模块内以 `/` 开头的虚拟路径，并非宿主机的真实绝对路径。

`writeFile` 支持 `w`、`wx`、`a`、`ax` 标志；`appendFile` 支持 `a`、`ax`。字符串编码写入仅支持 UTF-8。可运行 `node --test FSA2FS.test.js` 执行内存文件句柄测试。

## 浏览器限制

该封装不是 Node `fs` 的完整替代品：不提供同步或回调 API、`open`/FileHandle、读写流、watch、符号链接/硬链接或真实文件权限/所有者控制。`lstat` 与 `stat` 等价；执行权限检查（`X_OK`）会返回 `ENOTSUP`。移动/重命名依赖浏览器对 `FileSystemHandle.move()` 的支持，不支持时返回 `ENOTSUP`。

浏览器授权和用户手势要求仍然适用；不支持 FSA 的浏览器或非安全上下文无法使用目录选择器，此时模块的默认导出为 `null`。`wx` 与 `COPYFILE_EXCL` 会先检查目标是否存在，但浏览器 API 无法保证该检查与后续写入是原子操作。
