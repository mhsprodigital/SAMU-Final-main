@echo off
title Sistema de Escala SAMU - GDF
cd /d "C:\Users\Usuario\OneDrive\Documentos Pessoais\SAMU-Final-main\SAMU-Final-main"
echo ==========================================
echo    INICIANDO SISTEMA DE ESCALA SAMU
echo ==========================================
echo.
echo 1. Abrindo o navegador em http://localhost:5173...
start http://localhost:5173
echo 2. Iniciando Servidor e Interface (Vite + Node)...
echo.
npm run dev
pause
