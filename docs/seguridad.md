# Seguridad

Qué puede intentar un atacante, qué lo para y qué queda por hacer. Comprobado el 29/12/2026 atacando la aplicación en marcha (servicios, Keycloak, Postgres y nginx reales).

## La regla
Una empresa solo ve y toca lo suyo; la administración de Aldía ve a todas, pero no escribe en su nombre. Eso lo decide **siempre el backend** con el token firmado. El frontend solo oculta botones: cambiarlo desde la consola no da ningún permiso.

## Ataques y controles
| Ataque | Qué lo para | Dónde |
|---|---|---|
| Ver o cambiar otra empresa cambiando el id | El tenant sale del token; lo ajeno devuelve 404 | `CurrentTenant` y los filtros por `tenant_id` |
| Entrar en `/admin` como cliente | Regla por ruta y `@PreAuthorize`; devuelve 403 | `PlatformSecurityAutoConfiguration` |
| Empleado que edita | Solo `tenant-admin` escribe; devuelve 403 | Controladores |
| Token falso, manipulado o de otra aplicación | Firma, emisor y audiencia `compliance-api`; devuelve 401 | `application.yml` y mapper de Keycloak |
| Cambiarse el `tenant_id` desde la cuenta de Keycloak | El atributo es del grupo, no del usuario | Realm |
| Fuerza bruta en el login | 5 fallos bloquean la cuenta, con espera creciente de hasta 15 min; contraseñas de 12 caracteres | Realm |
| Robar el token | Vive en memoria (ni `localStorage` ni cookies legibles), dura 5 min y el de renovación es de un solo uso | `keycloak.ts` y realm |
| Inyectar código en la página | React escapa el texto y la CSP bloquea scripts añadidos y envíos a otros dominios | `frontend/nginx.conf` |
| Inyección SQL | Consultas con parámetros | Repositorios |
| Saturar la API | 10 peticiones/s por IP (ráfagas de 60), cuerpo de 256 KB, rangos de 5 años y 300 obligaciones propias como máximo | nginx, DTOs y dominio |
| Curiosear | Swagger apagado, puertos solo en `127.0.0.1`, contenedores sin root y sin cuentas de demo en la versión real | compose, Dockerfiles y CI |

## El token y la consola
El usuario siempre puede ver **su propio** token en su navegador; ninguna web puede evitarlo. No es un fallo: solo sirve para lo que ya puede hacer y caduca a los 5 minutos. Para que el token ni siquiera llegue al navegador haría falta un BFF (el gateway guarda la sesión y da una cookie `HttpOnly`); es un cambio de arquitectura y necesita un ADR.

## Cómo se comprueba
- `CompanyApiSecurityTest` y `ObligationApiSecurityTest`: cada caso es un ataque que tiene que seguir fallando. Corren con `mvn verify`.
- El CI falla si la versión real lleva las cuentas de la demo o si hay dependencias del frontend con vulnerabilidades altas.

## Antes de publicar
Lo que hay en `infra/` es para desarrollo. En un servidor:
1. HTTPS en la web y en Keycloak, con la cabecera `Strict-Transport-Security`.
2. Keycloak con `start` (no `start-dev`), `sslRequired: external`, sin los usuarios de demo y sin exponer su consola de administración.
3. Contraseñas propias para todo: `POSTGRES_PASSWORD`, `KEYCLOAK_ADMIN_PASSWORD` y las de las bases de datos de cada servicio (`infra/postgres/init.sql`).
4. `KEYCLOAK_ORIGIN` con el dominio real, y solo ese dominio en las redirecciones y orígenes del cliente `compliance-web`.
5. Solo nginx abierto a internet. Si hay un balanceador delante, configura `real_ip`: sin eso, el límite por IP cuenta a todos los clientes como uno.
6. Límite por IP también en el login. El bloqueo de Keycloak es por cuenta: no frena a quien prueba una contraseña en muchas cuentas.
7. Copias de seguridad cifradas y cifrado en reposo.

## Pendiente
- **Doble factor** para `platform-admin`: es la cuenta que ve a todas las empresas. Es lo primero.
- **Row Level Security** en Postgres, como segunda barrera si a una consulta se le olvida el filtro.
- **Registro de accesos** de la administración a los datos de cada cliente.
- **Resumen de cartera** en una sola llamada: hoy se hace una por empresa y, con más de 60 clientes, saltaría el límite de peticiones.
- Quien conozca un email puede bloquear esa cuenta unos minutos a base de fallos. Es el precio de frenar la fuerza bruta.
