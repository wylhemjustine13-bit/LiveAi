@echo off
title LiveAI - Installation LiteRT-LM
echo.
echo ==========================================
echo       LIVEAI - INSTALLATION LITERT-LM
echo ==========================================
echo.
where python >nul 2>nul
if errorlevel 1 (
  echo Python est introuvable. Installe Python 3.11 ou plus recent, puis recommence.
  pause
  exit /b 1
)
python -m pip install --upgrade pip
if errorlevel 1 (
  echo Mise a jour de pip impossible.
  pause
  exit /b 1
)
python -m pip install --upgrade litert-lm
if errorlevel 1 (
  echo Installation de LiteRT-LM echouee.
  pause
  exit /b 1
)
echo.
echo Verification de LiteRT-LM...
litert-lm --help
if errorlevel 1 (
  echo La commande litert-lm n'est pas accessible dans ce CMD.
  echo Ferme cette fenetre, ouvre un nouveau CMD et relance ce fichier.
  pause
  exit /b 1
)
echo.
echo LiteRT-LM est installe.
echo Tu peux maintenant lancer Demarrer-LiveAI.bat puis choisir un fichier .litertlm dans le tableau de bord.
pause
