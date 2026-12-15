@echo off
title LiveAI - Moteur local
cd /d "%~dp0"
echo Demarrage du moteur LiveAI...
if not exist node_modules (
  echo Installation des composants...
  call npm install
  if errorlevel 1 pause & exit /b 1
)
echo.
echo Verifie que Gemma est deja lance sur http://127.0.0.1:8080
echo Moteur LiveAI sur http://127.0.0.1:8787
call npm start
pause
