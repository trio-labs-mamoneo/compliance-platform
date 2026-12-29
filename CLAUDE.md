# CLAUDE.md — compliance-platform

Contexto para Claude Code. Léelo entero antes de tocar código.

## Qué es
Plataforma SaaS que quita burocracia a pymes y autónomos en España. El núcleo es un **motor de obligaciones**: a partir del perfil de una empresa (forma jurídica, sector, municipio, empleados y atributos del sector) calcula qué obligaciones tiene, cuándo vencen, qué documentos caducan y qué trámites hay que preparar. Es horizontal y se especializa en cada sector con **sector packs**.

- **Multisector, sin un sector protagonista.** Ahora hay 5 packs: común, talleres de automoción, reformas y construcción, hostelería y clínicas sanitarias. Ningún sector es "el principal": la demo, la presentación y los textos tratan a todos por igual. (El consejo propuso empezar por clínicas; el dueño decidió el 17/12/2026 que el enfoque es multisector.)
- La plataforma **avisa y prepara**, pero **no presenta nada sin la aprobación del cliente**. Los trámites con firma los ejecuta un profesional asociado (gestor, graduado social o técnico). Los envíos se aprueban con un botón y nunca se guarda el `.pfx` del cliente.
- Decisión tomada en un consejo de 7 agentes. Resumen en `docs/decisiones/consejo-ideas.md`.
- **Usuario final = una empresa.** El cliente solo ve su empresa: sin selector de empresas. La vista de todos los clientes es exclusiva de la administración de Aldía (rol `platform-admin`).
- **Muchos clientes de muchos sectores con un solo código** (ADR 0002): nada de ramas ni repos por cliente. Lo que cambia por cliente es configuración (sector pack, overrides, plan, flags, branding). Si un cliente necesita lógica distinta: puerto + adaptador activable por tenant, en este mismo repo.

## Stack (decidido, no cambiar sin un ADR)
- Java 21 y Spring Boot 3.5.x + Spring Cloud 2025.0.x (ver `docs/adr/0001-version-spring-boot.md`; migrar a Boot 4 después).
- PostgreSQL 16, con **una base de datos por servicio**. Migraciones con Flyway.
- Keycloak como IdP. Cada servicio es un OAuth2 Resource Server (JWT). El realm `compliance` está en `infra/keycloak/`.
- Spring Cloud Gateway (variante MVC) como puerta de entrada.
- Programador: db-scheduler o Quartz con tabla `obligation_instance`. Nada de Temporal ni Kafka por ahora: hay puertos de salida preparados para cambiarlos después.
- Más adelante: microservicio Python con Playwright, solo para tramitación asistida.

## Arquitectura
Lee `docs/arquitectura.md`. En resumen: hexagonal y microservicios en un monorepo Maven multi-módulo.

```
libs/platform-common        shared kernel: TenantId, errores (ProblemDetail), eventos de dominio
libs/platform-security      autoconfig: Keycloak JWT -> roles + tenant (TenantContext)
services/gateway            enrutado + token relay
services/company-service    tenants, empresas y perfil (attributes JSONB validados por el sector pack)
services/compliance-service catálogo de reglas versionadas, sector packs, evaluación y calendario
services/document-service   (fase 2) certificados, documentos y caducidades
sector-packs/               YAML de reglas por sector (se cargan en compliance-service)
infra/                      docker-compose, realm de Keycloak, init de Postgres
```

Paquetes dentro de cada servicio (`com.compliance.<servicio>`):
```
domain/model          entidades y value objects (records); sin Spring ni JPA
domain/port/in        casos de uso (interfaces)
domain/port/out       repositorios y clientes (interfaces)
application           implementación de los casos de uso (@Service fino, @Transactional)
infrastructure/in/rest      controladores, DTOs y mappers
infrastructure/out/persistence  entidades JPA, repositorios Spring Data y adaptadores
infrastructure/out/client   adaptadores REST hacia otros servicios
infrastructure/config       beans y seguridad
```
Una prueba con **ArchUnit** en cada servicio hace cumplir la regla de dependencias: `domain` no depende de nada; `application` solo depende de `domain`.

## Base de datos (decidida)
Modelo **M3: híbrido relacional + JSONB**. El análisis y el benchmark están en `docs/base-de-datos/`.
- Las reglas tienen versiones con `validity daterange` y `EXCLUDE USING gist` para que no haya solapes.
- `condition` y `schedule` se guardan en JSONB.
- En la empresa, `attributes` va en JSONB con índice GIN. Un atributo de sector nuevo no exige DDL; lo valida el sector pack.
- `tenant_id` en todas las tablas de negocio. Más adelante, Row Level Security.
- compliance-service usa **JdbcClient** (no JPA) por daterange, jsonb y text[]; company-service usa JPA.
- Hay SQL ya probado en `docs/base-de-datos/schema-*.sql`: úsalo como base de `V1__init.sql`.

## Convenciones de código (las pide el dueño)
- Clean code: métodos cortos y sin cadenas de submétodos triviales. Prima la legibilidad.
- Lambdas y streams donde aclaren el código, no por usarlos.
- Comentarios Javadoc en las clases y en los métodos públicos de los puertos y casos de uso, explicando el porqué.
- Records para value objects y DTOs. Sin Lombok en el dominio.
- Cambios mínimos y focalizados: no toques nada fuera del alcance de la tarea y no sobrediseñes.
- Tests: unitarios del dominio con JUnit 5 y AssertJ, e integración con Testcontainers (Postgres).

## Seguridad
- Roles del realm y qué ven en el frontend:
  - `tenant-admin`: administrador de su empresa. Ve y edita todo lo de su empresa.
  - `tenant-user`: empleado. Solo consulta; "Datos de la empresa" aparece en modo lectura.
  - `platform-admin`: equipo de Aldía. Zona `/admin` (Clientes y Sectores) y puede abrir el panel de cualquier cliente.
  - `partner-professional`: profesional asociado (fase 2: cola de expedientes).
- Los controles, las pruebas y lo que falta antes de publicar están en `docs/seguridad.md`.
- `platform-admin` ve a todas las empresas, pero no escribe en su nombre: editar es solo de `tenant-admin`.
- Una empresa por tenant: la segunda alta devuelve `COMPANY_ALREADY_REGISTERED`.
- Usuarios de demo (contraseña `demo` con datos de ejemplo y `Aldia-demo-2026` con Keycloak): `lucia@tallerruiz.test` (tenant-admin), `pablo@tallerruiz.test` (tenant-user), `admin@aldia.test` (platform-admin).
- Endpoints de administración bajo `/admin/**` y con `@PreAuthorize("hasRole('platform-admin')")`, en controladores separados de los del cliente.
- Cada tenant es un **grupo de Keycloak** con el atributo `tenant_id`. El mapper de usuario lo pone en el token y `platform-security` lo expone con `CurrentTenant`.
- El tenant sale siempre del token, nunca de la URL ni del cuerpo.
- Datos de salud (sector clínicas) → RGPD art. 9: cifrado en reposo y sin datos de pacientes en el MVP.

## Estado (29/12/2026)
- **La app completa compila y arranca en local** con `podman compose ... --profile app up -d --build` (WSL): los 3 servicios, Keycloak, Postgres y la web en :5173 con login real.
- `mvn verify` pasa. Los tres roles se han revisado de extremo a extremo con login real, sin Docker (jars, Keycloak 26 y Postgres 16). Las imágenes de Docker no se han vuelto a construir desde los cambios del 29/12.

Antes, en el entorno de origen (sin Maven Central), se verificó:
- El dominio de compliance-service y de company-service compila con `javac` y calcula bien (303 del 4T → 1/2/2027 por caer en sábado; `NOT_COVERED` en municipios sin cubrir).
- Los esquemas SQL y las migraciones V1, V2 y demo se han ejecutado en PostgreSQL 16, incluida la restricción `EXCLUDE` y el upsert de reglas.
- El frontend compila (`npm run build`) y se ha revisado con capturas en escritorio y en móvil.

## Hecho el 29/12/2026
- Seguimiento: `PUT /companies/{id}/obligations/{ruleCode}/tracking` guarda estado, fecha, justificante y caducidad en `obligation_instance` (migración V4). `OVERDUE` se calcula al leer; no se guarda.
- Las obligaciones salen desde hace 90 días, para que lo vencido no desaparezca, pero nunca antes del alta de la empresa.
- Carpeta de inspección (`/inspeccion`) imprimible y exportación `.ics` con avisos.
- Reglas nuevas: acoso, registro salarial, igualdad, canal de denuncias, LGTBI, CAE y hojas de reclamaciones. Las que se han dejado fuera a propósito están en `docs/producto/benchmark.md`.
- Seguridad: ver `docs/seguridad.md`.

## Hecho el 20/12/2026
- Administración: tarifa de prueba por cliente (tabla `tenant`: plan, cuota, estado de pago, cliente desde; migración V2 y demo V1001), ficha del cliente (`/admin/clientes/:id`) y calendario de todos los clientes (`/admin/calendario`). Endpoints `/admin/companies/**` y `/admin/companies/{id}/obligations`.
- Obligaciones propias del cliente: "Añadir al calendario" (qué, cuándo, si se repite, notas) → `POST/DELETE /companies/{id}/obligations/custom`, solo `tenant-admin`. Se guardan como reglas con `tenant_id` (migración V3: `rule.notes`) y no se mueven a día hábil.
- Benchmark de producto en `docs/producto/benchmark.md`.
- Documentos que caducan añadidos libremente por el cliente ("Añadir documento"): `POST /companies/{id}/obligations/custom` con `document: true` → regla propia con autoridad `DOCUMENTO`; salen en "Documentos y caducidades" y en el calendario.
- Rediseño visual y tema de login de Keycloak (ver Frontend).

## Pendiente (en orden)
1. Doble factor para `platform-admin` y el resto de "Antes de publicar" de `docs/seguridad.md`.
2. Tests de integración con Testcontainers: `JdbcRuleCatalog` (importar packs dos veces sin duplicar), `JdbcTrackings` y `CompanyPersistenceAdapter`.
3. Avisos por email (15 días, 3 días y el mismo día): es lo que más ofrece la competencia.
4. Endpoint de resumen por cliente para la cartera (hoy el frontend hace una llamada por empresa y con más de 60 salta el límite de nginx).
5. Endpoint `GET /sector-packs/{code}/attributes` (el frontend lo simula en `api/client.ts`) y validar `company.attributes` contra ese esquema.
6. **tenant-service (backoffice)** para `platform-admin`: alta de tenants (empresa, gestoría o colegio y dedicado), plan, packs activos, feature flags y branding en JSONB; crea el grupo en Keycloak. Mueve aquí la tabla `tenant` de company-service. Panel de gestión de todos los clientes en el frontend (ruta `/admin`, solo para el rol `platform-admin`).
7. Row Level Security por `tenant_id` en las bases de datos de negocio.
8. db-scheduler con un recálculo diario sobre `obligation_instance`.
9. Atributo `is_cuota_positiva` para el modelo 202 y festivos autonómicos y locales.
10. Fase 2: document-service (subir los justificantes y documentos) y microservicio Python de tramitación asistida.
11. Migrar a Spring Boot 4 (ADR 0001).

## Frontend
- React + Vite + TS en `frontend/`. Sin librerías de componentes: el diseño es propio (ver comentario en `src/index.css`).
- Modo demo (`VITE_USE_MOCKS=true`, por defecto): pantalla de login propia con las cuentas de `api/mocks.ts`. Con backend real el login lo pinta Keycloak (con el tema de `infra/keycloak-themes/aldia`).
- La rama `figma-demo` es una copia de `frontend/` preparada para Figma (HashRouter, base relativa y scripts `.figma/make`). Se sincroniza a mano desde `frontend/` cuando cambia la demo.
- Concepto visual (rediseño del 20/12/2026): el calendario de pared de la oficina. Lateral de tinta violeta oscura (`--night`), hojas de taco perforadas para los plazos (tira "Lo próximo" en el panel) y el sello violeta para lo presentado. El violeta es el acento de acción y de lo propio del cliente; ámbar = queda poco, rojo = vencido.
- Tipografía: Bricolage Grotesque (`--display`) para titulares y números grandes; Public Sans con cifras tabulares para el texto.
- El login real lo pinta Keycloak con el tema `infra/keycloak-themes/aldia` (FreeMarker + CSS, mismo diseño que `LoginPage.tsx`). El realm lo activa con `"loginTheme": "aldia"`.
- Todo lo de la demo se carga con `import()` condicionado a `import.meta.env.VITE_USE_MOCKS`: así no viaja en la versión real (el CI lo comprueba). Lo que usan los dos modos va en `api/sectors.ts`.
- Textos en español, en segunda persona y orientados a la acción ("Añadir fechas de caducidad", no "Enviar").

## Cómo arrancar
Ver README ("Lanzar en local"). En resumen:
- `lanzar-demo.cmd` o `cd frontend && npm run dev`: solo la web, con datos de ejemplo.
- `lanzar-todo.cmd` o `docker compose -f infra/docker-compose.yml --profile app up -d --build`: todo en Docker (los servicios se compilan dentro, con `infra/docker/service.Dockerfile`). En Docker los servicios validan el JWT con `jwk-set-uri` interno (keycloak:8080) y el emisor `http://localhost:8180`, gracias a `KC_HOSTNAME`.
- Desarrollo: `docker compose ... up -d` (solo Postgres + Keycloak) y los servicios con Maven.
Keycloak: http://localhost:8180 (admin/admin). Usuarios de prueba: ver la sección Seguridad.
