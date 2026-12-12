@echo off
chcp 65001 >nul
title Recup - telechargeur video
cd /d "%~dp0"

echo.
echo   Recup - preparation...
echo.

REM --- Trouver Python ---
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY (
  python --version >nul 2>nul && set "PY=python"
)
if not defined PY (
  echo   [!] Python n'est pas installe sur ce PC.
  echo       La page de telechargement va s'ouvrir.
  echo       IMPORTANT : coche la case "Add python.exe to PATH" pendant l'installation,
  echo       puis relance ce fichier.
  start https://www.python.org/downloads/
  pause
  exit /b
)

REM --- Environnement isole (premiere fois seulement) ---
if not exist ".venv\Scripts\python.exe" (
  echo   Premiere installation : creation de l'environnement...
  %PY% -m venv .venv
  if errorlevel 1 (
    echo   [!] Impossible de creer l'environnement Python.
    pause
    exit /b
  )
)

REM --- Installation / mise a jour (yt-dlp evolue souvent avec YouTube) ---
echo   Verification des mises a jour (quelques secondes)...
".venv\Scripts\python.exe" -m pip install --upgrade pip -q --disable-pip-version-check
".venv\Scripts\python.exe" -m pip install -U -r requirements.txt -q --disable-pip-version-check
if errorlevel 1 (
  echo   [!] L'installation a echoue. Verifie ta connexion internet puis relance.
  pause
  exit /b
)

REM --- Lancement ---
".venv\Scripts\python.exe" app.py
pause
