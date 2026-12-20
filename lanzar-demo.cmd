@echo off
rem Abre la web con datos de ejemplo, sin backend. Solo necesita Node.js 22.
cd /d "%~dp0frontend"
if not exist node_modules call npm install
if not exist .env echo VITE_USE_MOCKS=true> .env
start "" http://localhost:5173
call npm run dev
