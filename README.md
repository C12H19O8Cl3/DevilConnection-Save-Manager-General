# DevilConnection Save Manager

《恶魔连结》存档管理工具，提供 ZIP 上传和浏览器目录访问两种操作模式，可查看、编辑游戏变量与存档，并查看收集进度和照片记录。

## 环境要求

- Node.js `^20.19.0` 或 `>=22.12.0`
- npm

## 开发与构建

```sh
npm install
npm run dev
```

常规生产构建输出到 `dist/`：

```sh
npm run build
npm run preview
```

生成包含页面、脚本、样式、图片和字体的单文件 HTML：

```sh
npm run build:singleFile
```

产物为 `dist-singlefile/index.html`，可单独分发。由于资源全部内联，文件体积较大。单文件构建不会绕过浏览器限制：目录访问仍取决于浏览器对 File System Access API 的支持及运行环境；不支持时可使用 ZIP 模式。

## 使用提示

- ZIP 模式下，修改先保存在页面内存中；完成后使用“导出”下载 ZIP，再按需替换游戏存档。
- 目录模式会直接访问所选游戏目录下的 `_storage`。保存前请备份存档，并完全关闭游戏，避免游戏和工具同时写入。
- 页面提供全局系统变量、存档管理、收藏进度、照片记录和内置文档等功能。

## 许可证

本项目以 MIT 许可证发布，详见 [LICENSE](./LICENSE)。