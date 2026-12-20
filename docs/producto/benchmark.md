# Benchmark: aplicaciones parecidas (20/12/2026)

Qué hacen otras herramientas de plazos y cumplimiento, y qué tomamos para Aldía.

| Producto | Para quién | Qué hace bien | Precio público | Qué tomamos |
|---|---|---|---|---|
| [CopilotGestoria](https://copilotgestoria.com/precios) | Gestorías en España | Calendario AEAT por cliente, fechas movidas a día hábil, avisos 7 días antes, panel de cartera con semáforo, portal del cliente | Gratis (5 clientes), 15, 49 y 99 €/mes | Semáforo de cartera y avisos escalonados. Ellos venden a la gestoría; nosotros a la empresa |
| [Harbor Compliance](https://www.harborcompliance.com/license-manager-software) | Empresas en EE. UU. | Gestor de licencias: plazos, responsable por licencia, documentos y notas, base de requisitos por jurisdicción | Desde 99 $ por módulo (Capterra) | Responsable y notas por obligación; documentos junto a cada licencia (fase 2) |
| [Cumpleo](https://cumpleo.com/) | Pymes, autónomos y asesorías en España | Auditoría inicial gratis, documentación jurídica, versión para asesorías con toda su cartera | No publicado | Auditoría inicial gratis como captación; canal gestoría (ADR 0002) |
| [TaxDome](https://taxdome.com/pricing) | Despachos (EE. UU. y otros) | Portal del cliente, app móvil, marca blanca, estados de trabajo propios, automatizaciones | Desde unos 800 $/usuario/año; "menos de 1 $ por cliente al mes" | Marca blanca por tenant (branding en tenant-service) y estados propios |

## Decisiones para el producto

1. **Avisos escalonados** (fase 2): 15 días, 3 días y día del plazo, por email.
2. **El cliente añade lo suyo** (hecho): botón "Añadir al calendario" con qué, cuándo, si se repite y notas. Se guarda como regla propia del tenant y la calcula el mismo motor.
3. **Cartera con ingresos** (hecho, valores de prueba): tarifa, estado de pago y total mensual en la administración.
4. **Responsable por obligación y trazabilidad** (pendiente): quién la preparó, quién la aprobó y cuándo se presentó, con `obligation_instance`.
5. **Exportar a Google/Outlook** (pendiente): feed ICS por empresa.
6. **Precio**: la referencia española de software para gestorías está entre 15 y 99 €/mes; las tarifas de prueba (19, 39 y 69 €/mes por empresa) encajan en esa franja.
