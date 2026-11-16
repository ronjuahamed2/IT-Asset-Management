@echo off
setlocal
cd /d "%~dp0\..\.."

echo =====================================================
echo  Mainetti IT Asset Portal - 1-Click GitHub Update
echo =====================================================

if not exist ".env" (
  echo ERROR: .env file is missing!
  echo Restore your .env file with DATABASE_URL before updating.
  pause
  exit /b 1
)

echo [1/6] Stopping PM2 app and clearing stale .next build cache...
call pm2 stop mainetti-itam >nul 2>&1
if exist ".next" rmdir /s /q ".next"

echo [2/6] Pulling latest code from GitHub (main)...
git pull origin main
if errorlevel 1 (
  echo ERROR: git pull failed. Please check Git status or internet connection.
  pause
  exit /b 1
)

echo [3/6] Installing any new dependencies...
call npm install
if errorlevel 1 (
  echo ERROR: npm install failed.
  pause
  exit /b 1
)

echo [4/6] Updating Prisma Client and pushing MS SQL schema changes...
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

echo [5/6] Rebuilding Next.js production bundle...
call npm run build
if errorlevel 1 (
  echo ERROR: npm run build failed. Fix the error above and re-run this script.
  pause
  exit /b 1
)

echo [6/6] Starting fresh PM2 process...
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
