#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mode=${1:-}
if (( $# > 1 )) || [[ -n "$mode" && "$mode" != --dev && "$mode" != --rebuild ]]; then
  echo '用法：./start.sh [--dev | --rebuild]' >&2
  exit 2
fi
if ! command -v python3 >/dev/null || ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))'; then
  echo '请安装 Python 3.11 或更高版本，并确保 python3 在 PATH 中。' >&2
  exit 1
fi
for tool in node npm; do
  if ! command -v "$tool" >/dev/null; then
    echo "缺少 $tool，请安装包含 npm 的 Node.js LTS。" >&2
    exit 1
  fi
done

cd "$ROOT_DIR/backend"
if [[ ! -x .venv/bin/python ]]; then
  python3 -m venv .venv
fi
if [[ ! -x .venv/bin/uvicorn ]] || ! .venv/bin/python -c 'import fastapi, httpx, multipart, pytest' 2>/dev/null; then
  .venv/bin/pip install -e ".[dev]"
fi
cd "$ROOT_DIR/frontend"
if [[ ! -x node_modules/.bin/vite ]]; then
  npm install
fi
server=(.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000)
if [[ "$mode" == --dev ]]; then
  api_pid=''
  web_pid=''
  cleanup() {
    trap - EXIT INT TERM
    for pid in "$web_pid" "$api_pid"; do
      if [[ -n "$pid" ]]; then kill -TERM "$pid" 2>/dev/null || true; fi
    done
    wait || true
  }
  trap cleanup EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM
  echo '开发页面 http://localhost:5173  后端 http://localhost:8000  按 Ctrl+C 停止两项服务。'
  (cd "$ROOT_DIR/backend" && exec "${server[@]}" --reload) &
  api_pid=$!
  node_modules/.bin/vite --host 0.0.0.0 --port 5173 --strictPort &
  web_pid=$!
  # macOS 自带 Bash 3.2 不支持 wait -n。
  while kill -0 "$api_pid" 2>/dev/null && kill -0 "$web_pid" 2>/dev/null; do sleep 1; done
  echo '开发服务已退出，请检查上方日志。' >&2
  exit 1
fi
if [[ ! -f dist/index.html || "$mode" == --rebuild ]]; then
  npm run build
fi
cd "$ROOT_DIR/backend"
echo '纸间 http://localhost:8000'
echo '同一可信局域网的设备可访问 http://本机局域网IP:8000，请勿暴露到公网。'
exec "${server[@]}"
