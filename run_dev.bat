@echo off
echo ===================================================
echo  Starting GrowEasy CSV Importer Stack (Dev Mode)  
echo ===================================================
echo.
echo Starting Express Backend...
start "GrowEasy Backend" cmd /k "cd backend && npm run dev"
echo Starting Next.js Frontend...
start "GrowEasy Frontend" cmd /k "cd frontend && npm run dev"
echo.
echo ===================================================
echo  Backend: http://localhost:5000
echo  Frontend: http://localhost:3000
echo ===================================================
pause
