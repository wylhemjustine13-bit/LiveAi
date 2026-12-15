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
set "LLAMA_SERVER_EXE=%USERPROFILE%\Downloads\llama-b13269-bin-win-cpu-x64\llama-server.exe"
if not exist "%LLAMA_SERVER_EXE%" echo Attention : llama-server.exe sera a configurer si LiveAI ne le trouve pas.
echo Le modele GGUF sera choisi depuis le bouton Moteur IA dans Diffusion.
echo Moteur LiveAI sur http://127.0.0.1:8787
call npm start
pause
