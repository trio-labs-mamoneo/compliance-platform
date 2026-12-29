@echo off
rem Levanta la aplicación completa en Docker: PostgreSQL, Keycloak, los 3 microservicios y la web.
rem Necesita Docker Desktop o Podman (con "podman machine" arrancada). La primera vez tarda varios minutos.
cd /d "%~dp0"
set ENGINE=docker
where docker >nul 2>nul || set ENGINE=podman
echo Usando %ENGINE%...
%ENGINE% compose -f infra/docker-compose.yml --profile app up -d --build
if errorlevel 1 (
  echo.
  echo No se ha podido levantar la aplicacion. Revisa el error de arriba.
  pause
  exit /b 1
)
echo.
echo Aplicacion en http://localhost:5173  (usuarios en el README, contrasena: Aldia-demo-2026)
echo Para pararla: %ENGINE% compose -f infra/docker-compose.yml --profile app down
start "" http://localhost:5173
pause
