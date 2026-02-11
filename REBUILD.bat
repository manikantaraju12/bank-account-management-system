@echo off
echo Rebuilding application with latest changes...
docker-compose down
docker-compose up --build -d
echo.
echo Waiting for services to start...
timeout /t 15 /nobreak >nul
echo.
echo Testing root endpoint...
curl http://localhost:8080/
echo.
echo.
echo Testing health endpoint...
curl http://localhost:8080/health
echo.
echo.
echo Done! Open http://localhost:8080/ in your browser
pause
