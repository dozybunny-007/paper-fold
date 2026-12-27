<p align="center"><img src="frontend/public/logo.png" width="320" alt="纸间 · PaperFold"></p>

# PaperFold（纸间）V0.2

> **在线体验（支持电脑与手机，可直接安装为 PWA 应用）**：[https://zyn070909-alt.github.io/paper-fold/](https://zyn070909-alt.github.io/paper-fold/)

纸间让儿童跟着三维动画折纸，也让成人把平面图解制作成可反复练习的教程。首页默认展示可旋转的立体千纸鹤。三套立体教程由 OrigamiSimulator 折痕图求解生成，另有八套 PurelandFold 平折教程。对于新图解，智谱 `glm-4v-flash` 提出候选步骤，成人对照原图微调，确定性三维折纸内核计算并校验每一步。

## 桌面客户端

[前往 GitHub Releases 下载](https://github.com/zyn070909-alt/paper-fold/releases)。Apple 芯片 Mac 请选择 arm64 DMG，Windows x64 可选择 Setup 安装版或 Portable 便携版。当前构建未配置开发者证书，系统可能提示来源未验证。

内置 11 套作品可离线使用。需要 AI 识别时，请按下文启动本地后端（端口 8000）。桌面端优先使用 18472 端口，端口被占用时会临时切换，原有存档将在端口恢复后重新可见。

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

## 从图解到教程

```mermaid
flowchart LR
    A[平面图解] --> B[VLM 步骤草案]
    B --> C[成人双窗微调]
    S[示例草案] --> C
    C --> D{几何硬校验}
    D -->|未通过，定位问题步骤| C
    D -->|通过并确认| E[本地作品库]
    E --> F[3D 舞台]
    G[FOLD 文件] -->|浏览器解析| F
    H[OrigamiSimulator 与 PurelandFold 内置教程] --> F
    F --> I[A4 打印]
```

**成人双窗校验台** 将原图与 3D 预演并排展示。成人可逐步修改折痕端点、折向和步骤，核查面积守恒、移动面与静止面、折向及层范围。全部通过后才能确认发布。几何通过仍需人工判断步骤是否符合原图。

**本地自定义作品管理** 支持将确认后的教程保存到当前浏览器，回到首页再次练习。自定义教程与作品架记录按站点保存在本地，切换端口、设备或浏览器不会自动同步，清除站点数据会丢失记录。

## 四阶段交互与功能亮点

孩子依次经过首页选作品、准备页选纸、步骤页跟折、完成后回看作品四个阶段。

- **多帧三维折纸演示** · 内置教程使用 `foldFrames` 保存关键帧，通过 `hinges` 区分 180° 连续 U 形折脊、0° 平痕和开放纸边。模型以浅马卡龙色厚卡纸和深色描边呈现，支持绕模型 360° 旋转，切换步骤时自动回到默认斜俯视角。
- **折前准备与逐步教学** · 首页提供实时三维预览、搜索和分类筛选。选定教程后，先在准备页切换单色纸或双色纸，所选配色会沿用到步骤页。步骤页提供播放、重播、小乌龟慢动作和「听一听」朗读，可用「上一步」和「我折好啦」推进练习。
- **遇到困难时的提示** · 「没看懂」将演示定格在当前动作的 50% 进度，并给出步骤提示。点击「折错了」后，可以选择「找不到折痕」「方向折反了」或「回到上一步」。
- **免提、打印与作品架** · 使用 Web Speech API 中文朗读，并在支持语音识别且已授权麦克风的浏览器中响应「下一步」「重播」「慢一点」「没看懂」等指令。完成后可通过 `@media print` 打印 A4 省墨版说明书。作品架将进度和完成记录保存在当前浏览器的 `localStorage`，无需填写儿童个人信息。
- **FOLD 文件互通** · 可拖入使用 FOLD 格式的 `.fold` 或 `.json` 文件，由浏览器本地解析和三维预览。导入支持带面几何的模型，可读取标准 `file_frames` 多帧数据及帧继承关系。完成内置教程后可一键导出完成态为 FOLD 1.2 文件。

## 内置教程

11 套教程中，前三套采用三维弹簧与折痕求解，其余八套由 PurelandFold 数据集的折纸序列转换而来。步数按教程动作计算，初始纸张状态单独作为首帧。

| 模型 | 分类 | 步数 |
| --- | --- | ---: |
| 经典立体千纸鹤 | 飞行器 | 6 |
| 传统立体双篷船 | 器物 | 5 |
| 经典立体纸飞机 | 飞行器 | 5 |
| 经典小帆船 | 器物 | 3 |
| 懒洋洋小树懒 | 动物 | 4 |
| 叽喳小鸟 | 飞行器 | 5 |
| 优雅郁金香 | 自然 | 5 |
| 立耳小狐狸 | 动物 | 6 |
| 乖巧小猫咪 | 动物 | 7 |
| 实用小水杯 | 器物 | 8 |
| 长耳小兔子 | 动物 | 8 |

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
    ├── import_origami_simulator.py  从 SVG 求解立体模型
    └── import_pureland_fold.py     从 PurelandFold 生成内置教程
```

## 配置视觉大模型（可选）

### 在导入页使用个人密钥

1. 打开「导入折纸文件」→「连接视觉大模型」，选择阿里云百炼、硅基流动、OpenRouter、智谱清言或自定义接口。核对 Base URL 和支持图片输入的模型名，地址无需包含 `/chat/completions`。
2. 填入 API Key，点击「测试连接」再「保存配置」。测试只发送简短文本，保存后状态栏显示当前配置。网页直连需要服务商支持跨域，智谱建议使用桌面端的本机代理或下方后端配置。
3. 选择不超过 10 MB 的 PNG、JPEG 或 WebP，点击「开始 AI 识图并生成步骤」，在成人校验台对照原图和 3D 预览逐步核对后发布。

个人密钥优先于后端配置，以明文保存在当前来源的 localStorage 中。仅在可信设备上使用，识别时密钥和图片将发往选定接口，可能产生费用。通过「修改配置」→「清除密钥」恢复使用后端。手动创建和导入 .fold 无需密钥。

### 使用本地后端

在仓库根目录复制配置模板。已有 `backend/.env` 时请直接编辑，避免覆盖。

- macOS / Linux 使用 `cp backend/.env.example backend/.env`。
- Windows CMD 使用 `copy backend\.env.example backend\.env`。

在 `backend/.env` 中填写 `VLM_API_KEY` 并重启服务。模板默认使用智谱免费视觉模型 `glm-4v-flash`，实际额度以平台账户为准。打开 <http://localhost:8000/api/vlm/status> 查看 `configured`，该字段仅表示已设置密钥。密钥只放在后端，请勿提交。启用识别后，后端会将图片发送到配置的模型服务。

**无密钥演示** 在导入页点击「手动创建 / 体验成人校验台」，即可微调、校验并发布。示例步骤与上传图片无关，此时没有运行识别。

## 后端 API

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | `/api/health` | 返回服务状态和版本。 |
| GET | `/api/tutorials` | 返回内置教程集合。 |
| GET | `/api/tutorials/{tutorial_id}` | 按 ID 读取教程，未知 ID 返回 404。 |
| POST | `/api/guidance` | 根据教程、当前步骤与反馈类型返回规则辅导。 |
| GET | `/api/vlm/status` | 返回 `configured`、`baseUrl` 和 `model`。 |
| POST | `/api/import/diagram` | 使用 `multipart/form-data` 的 `file` 字段提交非空 PNG、JPEG 或 WebP，最大 10 MiB。检查 MIME、文件头和大小。 |

图解接口未配置密钥时返回 `mode=demo_unconfigured`，仅完成文件校验。识别成功时返回 `mode=vlm_draft`，包含 `draftTutorial`、`stepConfidences` 和 `warnings`。格式错误或空文件返回 400，超限返回 413，模型提取失败返回 502。

单端口模式下 FastAPI 从 `frontend/dist/` 提供静态文件，未匹配的非 API 页面请求回退到 `index.html`，未知 API 保留 404。可在 [FastAPI 交互文档](http://localhost:8000/docs) 查看请求结构。

## 3 分钟答辩演示

提前启动服务，准备一份从内置教程导出的 `.fold` 文件和一张折纸图解。

| 时间 | 演示动作 |
| --- | --- |
| 0:00–0:25 | 首页切换模型，旋转实时 3D 预览，选择经典小帆船。 |
| 0:25–0:45 | 准备页切换双色纸与单色纸，选定双色，进入步骤页展示配色联动。 |
| 0:45–1:40 | 播放一次，再用小乌龟慢放。点「没看懂」观察半程定格，点「折错了」演示方向补救。打开「打印说明书」预览 A4，再取消打印。 |
| 1:40–2:00 | 进入导入页，拖入 `.fold`，点击「立即 3D 播放 →」。 |
| 2:00–3:00 | 回到导入页上传图解，打开识别草案或示例草案。对照原图调整折痕，检查逐步结果，通过后点击「确认并发布到作品库 →」，回首页找到新作品。 |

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

在仓库根目录运行 `python3 scripts/import_origami_simulator.py` 即可离线更新前三套教程，需要 NumPy。追加 `--fold-dir /tmp/paperfold3d` 可同时导出三份多帧 FOLD 1.2 文件。安装 Pillow 后可追加 `--preview /tmp/origami3d_check.png` 生成俯视、45° 斜视和侧视图。

脚本按 SVG 折痕切分纸面，通过轴向弹簧、二面角弹簧与阻尼求解逐步收拢的纸张，关键帧收敛后统一校正总面积。千纸鹤和船使用方纸，纸飞机沿用原图的 3∶4 长方形。动画在关键帧之间线性插值，步骤文字提示观察重点。求解器没有纸层碰撞约束，插值期间也不保证等面积。

如需重建全部 11 套，先联网从 Hugging Face 获取 PurelandFold 数据，再合并立体教程。第一条命令会覆盖 `shared/tutorials.json`。

```bash
python3 scripts/import_pureland_fold.py
python3 scripts/import_origami_simulator.py
```

## 致谢与许可证

- 三张原始折痕图来自 [OrigamiSimulator](https://github.com/amandaghassaei/OrigamiSimulator)（Amanda Ghassaei，[MIT](shared/origami_simulator/LICENSE-MIT.txt)）。NumPy 实现参考其弹簧与折痕模型。
- 八套平折教程源自 Maya Moriya 等人（MIT 与 Weizmann Institute of Science）发布的 CC BY 4.0 数据集。[PurelandFold](https://huggingface.co/datasets/mayaweiz/PurelandFold)
- 感谢 MIT 的 Erik Demaine 等人参与开发的 FOLD 项目为折纸模型、折痕图和折叠状态提供开放的交换格式。[FOLD 1.2 开放格式标准](https://github.com/edemaine/fold)
- PaperFold 项目代码采用 MIT 许可证。[LICENSE](LICENSE)
