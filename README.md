# Aldía · compliance-platform

Motor de obligaciones para pymes y autónomos en España. A partir del perfil de una empresa calcula qué tiene que presentar, cuándo vence y qué documentos caducan, sin necesidad de gestoría para saberlo. Es una plataforma multisector que se especializa con **sector packs** (YAML): hoy hay talleres de automoción, reformas y construcción, hostelería y clínicas, además de las obligaciones comunes. Cada cliente entra con su login y solo ve su empresa; el equipo de Aldía gestiona a todos los clientes desde la zona de administración.

- Por qué esta idea y este stack: [`docs/decisiones/consejo-ideas.md`](docs/decisiones/consejo-ideas.md)
- Arquitectura (hexagonal + microservicios): [`docs/arquitectura.md`](docs/arquitectura.md)
- Base de datos: 4 modelos probados y el motivo de la elección en [`docs/base-de-datos/modelos.md`](docs/base-de-datos/modelos.md)
- Guía para quien desarrolle (personas o Claude Code): [`CLAUDE.md`](CLAUDE.md)

## Estructura
```
libs/platform-common         shared kernel (TenantId, errores ProblemDetail)
libs/platform-security       Spring Security + Keycloak (JWT → roles y tenant), autoconfigurado
services/gateway             Spring Cloud Gateway MVC: entrada única, CORS, rutas
services/company-service     empresas y su perfil (JPA, JSONB)
services/compliance-service  motor: reglas versionadas, evaluación, calendario (JDBC, daterange, JSONB)
sector-packs/                COMMON-ES, TALLER-AUTOMOCION, REFORMAS-CONSTRUCCION, HOSTELERIA, SANIDAD-CLINICAS
frontend/                    React + Vite + TypeScript (funciona con datos de ejemplo sin backend)
infra/                       docker-compose (Postgres + Keycloak), realm, init de bases de datos
```

## Lanzar en local

### Opción 1 · Solo la web, con datos de ejemplo (1 minuto)
Necesitas **Node.js 22**. En Windows, doble clic en `lanzar-demo.cmd`. O a mano:
```bash
cd frontend && npm install && npm run dev
```
Se abre en http://localhost:5173.

### Opción 2 · La aplicación completa (backend, Keycloak y base de datos)
Necesitas **Docker Desktop** o **Podman** arrancado. En Windows, doble clic en `lanzar-todo.cmd` (usa Docker y, si no lo encuentra, Podman). O a mano:
```bash
docker compose -f infra/docker-compose.yml --profile app up -d --build
```
Con Podman es el mismo comando cambiando `docker` por `podman` (`podman machine start` antes, en Windows). La primera vez tarda varios minutos, porque descarga las imágenes y compila los servicios. Después:
- App: http://localhost:5173 (el login lo hace Keycloak).
- Keycloak: http://localhost:8180 (admin/admin).
- Si ya la tenías de antes del 29/12/2026, Keycloak no recarga solo su configuración. Bórralo todo una vez con `docker compose -f infra/docker-compose.yml --profile app down -v` (**se pierden los datos locales**) y vuelve a levantarla.
- Para pararla: `docker compose -f infra/docker-compose.yml --profile app down`.

### Usuarios
Contraseña: `demo` en la opción 1 y `Aldia-demo-2026` en la opción 2 (Keycloak ya exige contraseñas de 12 caracteres).

| Usuario | Rol | Qué ve |
|---|---|---|
| `lucia@tallerruiz.test` | Administradora de su empresa | Su empresa; puede editar los datos |
| `pablo@tallerruiz.test` | Empleado | Su empresa, en solo lectura |
| `admin@aldia.test` | Administración de Aldía | Todos los clientes y los sectores |

### Desarrollo (Java 21 y Maven)
```bash
docker compose -f infra/docker-compose.yml up -d          # solo Postgres + Keycloak
mvn -q install -DskipTests
mvn -pl services/company-service spring-boot:run -Dspring-boot.run.profiles=demo
mvn -pl services/compliance-service spring-boot:run
mvn -pl services/gateway spring-boot:run
cd frontend && echo VITE_USE_MOCKS=false > .env && npm run dev
```
Cada servicio en su propia terminal. Swagger está apagado por defecto: arranca el servicio con `SWAGGER_ENABLED=true` y ábrelo en `http://localhost:808{1,2}/swagger-ui.html`.

## Seguridad
Qué está protegido, cómo se comprueba y qué hacer antes de publicar: [`docs/seguridad.md`](docs/seguridad.md).

## Añadir un sector
1. Copia `sector-packs/hosteleria.yaml` y cambia el código, los atributos y las reglas.
2. Reinicia compliance-service o haz `POST /api/admin/sector-packs` con el YAML (rol `platform-admin`).
3. En la empresa, pon `sectorPack` con el código nuevo. No hace falta tocar código ni hacer migraciones.
