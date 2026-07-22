@echo off
title Life Dashboard
set TEMP=%LOCALAPPDATA%\Temp
set TMP=%LOCALAPPDATA%\Temp
cd /d "C:\Users\julia\Projects\life-dashboard"

echo Iniciando Life Dashboard...
echo Datos en I:\life-dashboard\data\data.db
echo.
echo Cierra esta ventana para detener la app.
echo.

call npm run dev

if errorlevel 1 (
  echo.
  echo Error al iniciar. Pulsa una tecla para cerrar.
  pause >nul
)
