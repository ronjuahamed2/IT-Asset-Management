@echo off
setlocal
cd /d "%~dp0\..\.."

echo =====================================================
echo  Mainetti IT Asset Portal - GitHub Safe Update Script
echo =====================================================

echo [1/4] Pulling latest code from GitHub (main)...
git pull origin main
if errorlevel 1 (
  echo ERROR: git pull failed. Please check Git status or internet connection.
  pause
  exit /b 1
)

echo [2/4] Installing any new dependencies...
call npm install
if errorlevel 1 (
  echo ERROR: npm install failed.
  pause
  exit /b 1
)

REM --- Step 2 (Future MS SQL Mode): Uncomment the two lines below once MS SQL migration is active ---
REM call npx prisma generate
REM call npx prisma db push

echo [3/4] Rebuilding Next.js production bundle...
call npm run build
if errorlevel 1 (
  echo ERROR: npm run build failed. Existing PM2 process was NOT restarted.
  pause
  exit /b 1
)

echo [4/4] Restarting PM2 process...
call pm2 restart mainetti-itam
if errorlevel 1 (
  echo PM2 process not found, starting fresh...
  call pm2 start deploy\iis\ecosystem.config.cjs
)
call pm2 save

echo.
echo UPDATE COMPLETE! Portal restarted cleanly on http://127.0.0.1:3000
pause
