@echo off
setlocal
cd /d "%~dp0\..\.."

echo =====================================================
echo  Mainetti IT Asset Portal - 1-Click Local Update
echo =====================================================

if not exist ".env" (
  echo ERROR: .env file is missing!
  echo Restore your .env file with DATABASE_URL before updating.
  pause
  exit /b 1
)

echo [1/5] Stopping PM2 app and clearing stale .next build cache...
call pm2 stop mainetti-itam >nul 2>&1
if exist ".next" rmdir /s /q ".next"

echo [2/5] Installing Node dependencies...
call npm install
if errorlevel 1 (
  echo ERROR: npm install failed.
  pause
  exit /b 1
)

echo [3/5] Updating Prisma Client and syncing MS SQL schema...
call npx prisma generate
if errorlevel 1 (
  echo ERROR: prisma generate failed.
  pause
  exit /b 1
)

call npx prisma db push
if errorlevel 1 (
  echo ERROR: npx prisma db push failed. Check MS SQL Server connection in .env.
  pause
  exit /b 1
)

echo [4/5] Building clean Next.js production bundle...
call npm run build
if errorlevel 1 (
  echo ERROR: npm run build failed. Fix the error above and re-run this script.
  pause
  exit /b 1
)

echo [5/5] Starting fresh PM2 process...
call pm2 delete mainetti-itam >nul 2>&1
call pm2 start deploy\iis\ecosystem.config.cjs
if errorlevel 1 (
  echo ERROR: PM2 start failed. Ensure PM2 is installed globally: npm install -g pm2
  pause
  exit /b 1
)
call pm2 save

echo.
echo UPDATE COMPLETE! Press Ctrl+Shift+R in your browser to view updates.
pause
