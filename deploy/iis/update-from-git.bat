@echo off
setlocal
cd /d "%~dp0\..\.."

echo =====================================================
echo  Mainetti IT Asset Portal - GitHub + MS SQL Safe Update
echo =====================================================

echo [1/5] Pulling latest code from GitHub (main)...
git pull origin main
if errorlevel 1 (
  echo ERROR: git pull failed. Please check Git status or internet connection.
  pause
  exit /b 1
)

echo [2/5] Installing any new dependencies...
call npm install
if errorlevel 1 (
  echo ERROR: npm install failed.
  pause
  exit /b 1
)

echo [3/5] Updating Prisma Client and pushing MS SQL schema changes...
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

echo [4/5] Rebuilding Next.js production bundle...
call npm run build
if errorlevel 1 (
  echo ERROR: npm run build failed. Existing PM2 process was NOT restarted.
  pause
  exit /b 1
)

echo [5/5] Restarting PM2 process...
call pm2 restart mainetti-itam --update-env
if errorlevel 1 (
  echo PM2 process not found, starting fresh...
  call pm2 start deploy\iis\ecosystem.config.cjs
)
call pm2 save

echo.
echo UPDATE COMPLETE! MS SQL Portal restarted cleanly on http://127.0.0.1:3000
pause
