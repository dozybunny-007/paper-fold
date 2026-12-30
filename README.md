<p align="center"><img src="frontend/public/logo.png" width="320" alt="纸间 · PaperFold"></p>

# PaperFold（纸间）V0.2

> **在线体验（支持电脑与手机，可直接安装为 PWA 应用）**：[https://zyn070909-alt.github.io/paper-fold/](https://zyn070909-alt.github.io/paper-fold/)

纸间提供 **45 套全真 3D 立体折纸**，分为入门基础、动物折纸、玩具与飞行、鲜花自然、盒子与小物五类。孩子可以拖动滑块跳到任意一步，在工坊里拍照问 AI 折纸老师，听老师实时讲解哪里折歪、怎么改。

## 桌面客户端

[前往 GitHub Releases 下载](https://github.com/zyn070909-alt/paper-fold/releases)。Apple 芯片 Mac 请选择 arm64 DMG，Windows x64 可选择 Setup 安装版或 Portable 便携版。当前构建未配置开发者证书，系统可能提示来源未验证。

内置 45 套作品可离线使用。拍照查错需要联网并配置个人密钥。桌面端优先使用 18472 端口，端口被占用时会临时切换，原有存档将在端口恢复后重新可见。

在仓库根目录安装依赖，然后在对应系统执行打包命令。产物位于 `desktop/release/`。

```sh
npm ci --prefix frontend
npm ci --prefix desktop
npm run dist:mac --prefix desktop  # macOS
npm run dist:win --prefix desktop  # Windows
```

手动运行 Release Desktop 工作流可下载构建产物。推送 `v*` 标签会自动发布到 GitHub Releases。

## 一键启动（推荐评委使用）

准备 Python 3.11+ 和带 npm 的 Node.js 22 LTS。首次运行需联网安装依赖。在仓库根目录启动。

- **macOS / Linux** 运行 `./start.sh`。
- **Windows** 双击 `start.bat`，或在 CMD 运行 `start.bat`。确保 `python` 命令可用。

待服务启动后打开 <http://localhost:8000>。脚本自动创建虚拟环境、安装依赖，并在缺少首页时构建前端。按 Ctrl+C 停止服务。

同一可信局域网内可将 localhost 换成运行脚本的电脑的局域网 IP。服务监听所有网卡，其他可访问服务的设备也能发起识别请求，请勿直接开放到公网。

**更新前端后**，macOS / Linux 运行 `./start.sh --rebuild`。Windows 在 `frontend/` 下运行 `npm run build`，再重新启动。已有构建不会自动检查源码变化。

**双端口开发** 在 macOS / Linux 运行 `./start.sh --dev`，打开 <http://localhost:5173>。Vite 将 `/api` 代理至 8000，后端开启自动重载。按 Ctrl+C 同时关闭两个服务。

## 在工坊拍照查错

1. 打开作品，拖动步骤滑块，等示范动作播放完。点「折错了」，拍照、选照片或拖入一张照片。
2. 请家长确认画面中只有折纸，避开人脸和个人信息。支持 PNG、JPEG、WebP，最大 10 MB。浏览器支持时会将长边超过 1280 像素的照片等比缩小。
3. 点「让 AI 老师帮我看看」，模型会结合当前步骤、示范截图和实拍照片给出建议。截图失败时仅用步骤说明和实拍照片。
4. 点「听 AI 老师说」朗读建议，也可以返回上一步。切步后清空本次照片和建议。没有密钥时仍可使用折痕和方向提示。

## 四阶段交互与功能亮点

孩子依次经过首页选作品、准备页选纸、步骤页跟折、完成后回看作品四个阶段。

- **多帧三维折纸演示** · 作品库使用 Story 按步骤计算纸面位置。导入的多帧教程使用 `foldFrames` 保存关键帧，通过 `hinges` 区分 180° 连续 U 形折脊、0° 平痕和开放纸边。模型以浅马卡龙色厚卡纸和深色描边呈现，支持绕模型 360° 旋转，切换步骤时自动回到默认斜俯视角。
- **折前准备与逐步教学** · 首页提供实时三维预览、搜索和分类筛选。选定教程后，先在准备页切换单色纸或双色纸，所选配色会沿用到步骤页。步骤页提供播放、重播、小乌龟慢动作和「听一听」朗读，可用「上一步」和「我折好啦」推进练习。
- **遇到困难时的提示** · 「没看懂」将演示定格在当前动作的 50% 进度，并给出步骤提示。点击「折错了」后，可以选择「找不到折痕」「方向折反了」或「回到上一步」。
- **免提、打印与作品架** · 使用 Web Speech API 中文朗读，并在支持语音识别且已授权麦克风的浏览器中响应「下一步」「重播」「慢一点」「没看懂」等指令。完成后可通过 `@media print` 打印 A4 省墨版说明书。作品架将进度和完成记录保存在当前浏览器的 `localStorage`，无需填写儿童个人信息。
- **FOLD 文件互通** · 可拖入使用 FOLD 格式的 `.fold` 或 `.json` 文件，由浏览器本地解析和三维预览。导入支持带面几何的模型，可读取标准 `file_frames` 多帧数据及帧继承关系。

## 内置教程

内置作品采用 [Origami in 3D](https://github.com/mihaistancu/origami) 引擎（[MIT 许可](frontend/src/origami3d/LICENSE-MIT.txt)）。首页精选千纸鹤、纸飞机、海盗小帆船、小狗狗和小红房。立体教程可打印步骤，暂不支持 FOLD 导出。

## 技术栈与目录

前端使用 React、TypeScript、Vite、Three.js 和 Tailwind CSS，以 Vitest 运行测试。后端使用 FastAPI、Pydantic 和 Uvicorn，以 pytest 运行测试。

```text
.
├── frontend/                       前端应用与几何测试
│   ├── package.json
│   └── src/
├── backend/                        API、规则辅导与接口测试
│   ├── app/
│   ├── tests/
│   └── pyproject.toml
├── shared/                         前后端共用的教程数据和结构定义
│   ├── schema.json
│   └── tutorials.json
└── scripts/
    └── import_pureland_fold.py     从 PurelandFold 生成后端示例教程
```

## 配置 AI 折纸老师（可选）

从首页「✦ AI 老师」或工坊「折错了」打开配置卡。选择阿里云百炼、硅基流动、OpenRouter、智谱清言或自定义接口，填写支持图片输入的模型名称和 API Key。测试连接成功后保存。测试仅验证文字请求，图片能力取决于所选模型。

密钥保存在当前站点的本地存储中，可在配置卡清除。网页直接请求所填接口，智谱可能受浏览器跨域限制。桌面端优先通过本机 `/api/vlm/proxy` 转发。照片、截图、步骤信息和密钥会发送至所选服务商，请家长确认地址可信并了解服务商的隐私与计费规则。

在设置页底部展开「更多：导入本地 .fold 折纸文件」，拖入模型即可本地播放，无需密钥。

## 后端 API

单端口模式下 FastAPI 从 `frontend/dist/` 提供静态文件。可在 [FastAPI 交互文档](http://localhost:8000/docs) 查看健康检查、示例教程及规则辅导等接口。

## 自动化测试

首次启动后，从仓库根目录分别执行以下命令。

**前端类型检查、构建与 Vitest**

```bash
cd frontend
npm run typecheck && npm run build && npm test
```

**后端 pytest（macOS / Linux）**

```bash
cd backend
.venv/bin/pytest -v
```

Windows CMD 在 `backend` 目录执行 `.venv\Scripts\pytest.exe -v`。

**重新生成教程数据**

在仓库根目录执行以下命令。脚本通过 `curl` 联网读取 Hugging Face 上的 PurelandFold 数据，并覆盖 `shared/tutorials.json`。

```bash
python3 scripts/import_pureland_fold.py
```

## 致谢与许可证

- 后端示例教程源自 Maya Moriya 等人（MIT 与 Weizmann Institute of Science）发布的 CC BY 4.0 数据集。[PurelandFold](https://huggingface.co/datasets/mayaweiz/PurelandFold)
- 感谢 MIT 的 Erik Demaine 等人参与开发的 FOLD 项目为折纸模型、折痕图和折叠状态提供开放的交换格式。[FOLD 1.2 开放格式标准](https://github.com/edemaine/fold)
- PaperFold 项目代码采用 MIT 许可证。[LICENSE](LICENSE)
