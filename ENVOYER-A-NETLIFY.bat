@echo off
title Azriel Paradise - Envoi des reglages a Netlify
cd /d "%~dp0"
echo.
echo   Dossier : %CD%
echo   Envoi des reglages Supabase a Netlify, patientez (environ 1 minute)...
echo.
call npx -y netlify-cli@27.13.0 env:import variables-netlify.env > "%TEMP%\azriel-import.log" 2>&1
set RESULTAT=%errorlevel%
if "%RESULTAT%"=="0" (
  echo   REUSSI : les reglages sont envoyes a Netlify.
  echo   Revenez dans Claude et dites : "reussi".
) else (
  echo   ECHEC - code %RESULTAT% - message d'erreur, sans vos valeurs secretes :
  echo   ------------------------------------------------------------
  findstr /v /c:"|" /c:"sb_secret_" /c:"postgresql://" "%TEMP%\azriel-import.log"
  echo   ------------------------------------------------------------
  echo   Recopiez ce message dans Claude.
)
del "%TEMP%\azriel-import.log" >nul 2>&1
echo.
pause
