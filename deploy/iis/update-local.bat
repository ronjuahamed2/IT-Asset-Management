@echo off
setlocal
cd /d "%~dp0\..\.."

echo =====================================================
echo  Mainetti IT Asset Portal - Safe Update (ZIP / Local)
echo =====================================================

if not exist ".env" (
  echo ERROR: .env file is missing!
  echo Restore your .env file with DATABASE_URL before updating.
  pause
  exit /b 1
)

echo [1/4] Installing Node dependencies...
call npm install
if errorlevel 1 (
  echo ERROR: npm install failed.
  pause
  exit /b 1
)

echo [2/4] Updating Prisma Client and syncing MS SQL schema...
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

echo [3/4] Building Next.js production bundle...
call npm run build
if errorlevel 1 (
  echo ERROR: npm run build failed. Existing PM2 process was NOT restarted.
  pause
  exit /b 1
)

echo [4/4] Restarting PM2 process (with updated env)...
call pm2 restart mainetti-itam --update-env
if errorlevel 1 (
  echo PM2 process not found, starting fresh...
  call pm2 start deploy\iis\ecosystem.config.cjs
)
call pm2 save

echo.
echo UPDATE COMPLETE! Portal restarted cleanly on http://127.0.0.1:3000
pause
