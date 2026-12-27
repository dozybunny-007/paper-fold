@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
python -c "import sys; sys.exit(sys.version_info < (3, 11))" >nul 2>&1
if errorlevel 1 (
  echo 请安装 Python 3.11 或更高版本，并将 python 加入 PATH。
  goto fail
)
where node >nul 2>&1 || goto missingnode
where npm >nul 2>&1 || goto missingnode
cd backend || goto fail
if not exist ".venv\Scripts\python.exe" (
  python -m venv .venv || goto fail
)
.venv\Scripts\python.exe -c "import fastapi, httpx, multipart, pytest, uvicorn" >nul 2>&1
if errorlevel 1 (
  .venv\Scripts\pip.exe install -e ".[dev]" || goto fail
)
cd ..\frontend || goto fail
if not exist "node_modules\.bin\vite.cmd" (
  call npm install || goto fail
)
if not exist "dist\index.html" (
  call npm run build || goto fail
)
cd ..\backend || goto fail
echo 纸间 http://localhost:8000
echo 同一可信局域网的设备可访问 http://本机局域网IP:8000，请勿暴露到公网。
.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000
if errorlevel 1 goto fail
popd
exit /b 0

:missingnode
echo 请安装包含 npm 的 Node.js LTS，并将其加入 PATH。
:fail
echo 启动失败，请检查上方提示。
popd
pause
exit /b 1
