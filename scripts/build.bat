@echo off
REM =============================================================================
REM ACM Knowledge Base — Build Script (Windows / cmd)
REM Usage: build.bat          Full build with tests
REM        build.bat --no-tests  Skip tests
REM =============================================================================

setlocal enabledelayedexpansion

echo =========================================
echo  ACM Knowledge Base — Build
echo  Node: %NODE_VERSION%
echo =========================================

if defined NODE_ENV (
  echo  NODE_ENV=%NODE_ENV%
) else (
  set NODE_ENV=development
  echo  NODE_ENV=development (default)
)

REM Load .env if present
if exist .env (
  for /f "tokens=*" %%a in (.env) do set %%a
  echo [build] Loaded .env
)

echo.
echo [1/4] Installing dependencies...
call npm ci 2>nul || call npm install

echo.
echo [2/4] Type checking...
call npx tsc -b --noEmit 2>nul || echo [build] WARNING: Type check had issues

echo.
echo [3/4] Running tests...
set SKIP_TESTS=0
for %%a in (%*) do (
  if "%%a"=="--no-tests" set SKIP_TESTS=1
)
if %SKIP_TESTS%==1 (
  echo Tests skipped
) else (
  call npx vitest run --reporter=verbose || (
    echo [build] ERROR: Tests failed
    exit /b 1
  )
)

echo.
echo [4/4] Building packages...
echo   - Building shared...
call npm run build -w shared
echo   - Building server...
call npm run build -w server
echo   - Building client...
call npm run build -w client

echo.
echo =========================================
echo  Build Complete
echo =========================================

if exist "client\dist" echo   [OK] client\dist\
if exist "server\dist" echo   [OK] server\dist\
if exist "shared\dist" echo   [OK] shared\dist\

echo.
echo Next steps:
echo   Production: set NODE_ENV=production ^&^& node server/dist/index.js
echo   Development: npm run dev

endlocal
