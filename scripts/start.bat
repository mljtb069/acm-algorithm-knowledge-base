@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo.
echo =====================================
echo   ACM Knowledge Base — 一键启动
echo =====================================
echo.

REM 检查 Node.js 是否安装
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js
    echo        下载地址: https://nodejs.org/
    pause
    exit /b 1
)

REM 获取脚本所在目录（项目根目录）
set "PROJECT_DIR=%~dp0.."
cd /d "%PROJECT_DIR%"

echo [1/3] 工作目录: %CD%
echo.

REM 检查依赖是否安装
if not exist "node_modules\" (
    echo [2/3] 正在安装依赖，请稍候...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖安装失败
        pause
        exit /b 1
    )
    echo [OK] 依赖安装完成
) else (
    echo [2/3] 依赖已安装，跳过
)
echo.

echo [3/3] 启动服务...
echo.
echo   后端服务: http://127.0.0.1:5175
echo   前端页面: http://localhost:5173
echo.
echo   按 Ctrl+C 可停止所有服务
echo =====================================
echo.

REM 打开浏览器（延迟 5 秒等待服务启动）
start "" cmd /c "timeout /t 5 /nobreak >nul && start http://localhost:5173 && exit"

REM 启动开发服务
call npm run dev

echo.
echo 服务已停止
pause
