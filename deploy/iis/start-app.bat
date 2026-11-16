@echo off
setlocal
cd /d "%~dp0\..\.."

echo =====================================================
echo  Mainetti IT Asset Portal - First-Time Production Setup
echo =====================================================

echo [1/4] Installing Node dependencies...
call npm install
if errorlevel 1 (
  echo ERROR: npm install failed.
  pause
  exit /b 1
)

echo [2/4] Building Next.js production bundle...
call npm run build
if errorlevel 1 (
  echo ERROR: npm run build failed.
  pause
  exit /b 1
)

echo [3/4] Starting application via PM2 on 127.0.0.1:3000...
call pm2 delete mainetti-itam >nul 2>&1
call pm2 start deploy\iis\ecosystem.config.cjs
if errorlevel 1 (
  echo ERROR: PM2 start failed. Ensure PM2 is installed globally: npm install -g pm2
  pause
  exit /b 1
)

echo [4/4] Saving PM2 process list...
call pm2 save

echo.
echo SUCCESS! Next.js is running on http://127.0.0.1:3000
echo Make sure IIS Site points to a folder containing deploy\iis\web.config
echo and ARR "Enable proxy" is turned ON in IIS Manager.
pause
