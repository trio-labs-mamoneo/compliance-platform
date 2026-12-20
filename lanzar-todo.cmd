@echo off
rem Levanta la aplicación completa en Docker: PostgreSQL, Keycloak, los 3 microservicios y la web.
rem Solo necesita Docker Desktop arrancado. La primera vez tarda varios minutos (descarga y compila).
cd /d "%~dp0"
docker compose -f infra/docker-compose.yml --profile app up -d --build
if errorlevel 1 (
  echo.
  echo No se ha podido levantar la aplicacion. Revisa el error de arriba.
  pause
  exit /b 1
)
echo.
echo Aplicacion en http://localhost:5173  (usuarios en el README, contrasena: demo)
echo Para pararla: docker compose -f infra/docker-compose.yml --profile app down
start "" http://localhost:5173
pause
