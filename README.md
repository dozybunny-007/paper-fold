<img src="assets/icon.svg" width="56" height="56" alt="PaperFold">

# PaperFold（纸间）

PaperFold 是面向儿童与家庭的交互式三维折纸学习系统，帮助孩子边看三维演示，边用手中的纸完成作品。

## 核心功能

- **多帧三维折纸演示** · 内置教程使用 `foldFrames` 保存关键帧，通过 `hinges` 区分 180° 连续 U 形折脊、0° 平痕和开放纸边。模型以浅马卡龙色厚卡纸和深色描边呈现，支持绕模型 360° 旋转，切换步骤时自动回到默认斜俯视角。
- **折前准备与逐步教学** · 首页提供实时三维预览、搜索和分类筛选。选定教程后，先在准备页切换单色纸或双色纸，所选配色会沿用到步骤页。步骤页提供播放、重播、小乌龟慢动作和「听一听」朗读，可用「上一步」和「我折好啦」推进练习。
- **遇到困难时的提示** · 「没看懂」将演示定格在当前动作的 50% 进度，并给出步骤提示。点击「折错了」后，可以选择「找不到折痕」「方向折反了」或「回到上一步」。
- **免提、打印与作品架** · 使用 Web Speech API 中文朗读，并在支持语音识别且已授权麦克风的浏览器中响应「下一步」「重播」「慢一点」「没看懂」等指令。完成后可通过 `@media print` 打印 A4 省墨版说明书。作品架将进度和完成记录保存在当前浏览器的 `localStorage`，无需填写儿童个人信息。
- **FOLD 文件互通** · 可拖入使用 FOLD 格式的 `.fold` 或 `.json` 文件，由浏览器本地解析和三维预览。导入支持带面几何的模型，可读取标准 `file_frames` 多帧数据及帧继承关系。完成内置教程后可一键导出完成态为 FOLD 1.2 文件。

## 内置教程

8 套教程均由 PurelandFold 数据集的折纸序列转换而来。步数按教程动作计算，初始纸张状态单独作为首帧。

| 模型 | 分类 | 步数 |
| --- | --- | ---: |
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
    └── import_pureland_fold.py     从 PurelandFold 生成内置教程
```

## 本地运行与测试

需要 Node.js 18.x 或 20+、npm 和 Python 3.11+。以下启动命令分别在两个终端中从仓库根目录执行。

**启动后端**

```bash
cd backend &&
  python3 -m venv .venv &&
  .venv/bin/pip install -e ".[dev]" &&
  .venv/bin/uvicorn app.main:app --reload --port 8000
```

**启动前端**

```bash
cd frontend && npm install && npm run dev
```

打开 <http://localhost:5173>。开发服务器会将 `/api` 请求代理到本地后端的 8000 端口。

**运行自动化测试**

在 `frontend/` 中执行类型检查和 66 项测试。

```bash
npm run typecheck && npm test
```

在 `backend/` 中使用已安装开发依赖的虚拟环境运行 30 项测试。

```bash
.venv/bin/pytest -v
```

**重新生成教程数据**

在仓库根目录执行以下命令。脚本通过 `curl` 联网读取 Hugging Face 上的 PurelandFold 数据，并覆盖 `shared/tutorials.json`。

```bash
python3 scripts/import_pureland_fold.py
```

## 后端 API

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | `/api/health` | 返回服务状态和版本。 |
| GET | `/api/tutorials` | 返回内置教程集合。 |
| GET | `/api/tutorials/{tutorial_id}` | 按 ID 读取教程，未知 ID 返回 404。 |
| POST | `/api/guidance` | 根据教程、当前步骤与反馈类型返回规则辅导。 |
| POST | `/api/import/diagram` | 校验上传图片的 MIME 类型、文件头和大小，支持非空 PNG、JPEG、WebP，上限 10 MiB。 |

图解上传接口在 V0.1 仅提供校验。当前未配置多模态视觉大模型（VLM）密钥，图片识别和折纸步骤生成列入后续路线图。

## 路线图（V0.2+）

- 接入多模态视觉大模型，从上传的折纸图解生成候选步骤。
- 增加成人双窗确认与微调流程，并排核对原始图解和三维预览，再确认识别结果。

## 致谢与许可证

- 内置教程源自 Maya Moriya 等人（MIT 与 Weizmann Institute of Science）发布的 CC BY 4.0 数据集。[PurelandFold](https://huggingface.co/datasets/mayaweiz/PurelandFold)
- 感谢 FOLD 项目为折纸模型、折痕图和折叠状态提供开放的交换格式。[FOLD 开放格式标准](https://github.com/edemaine/fold)
- PaperFold 项目代码采用 MIT 许可证。[LICENSE](LICENSE)
