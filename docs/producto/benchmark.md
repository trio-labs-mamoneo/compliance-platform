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
4. **Trazabilidad** (hecho el 29/12/2026): estado, fecha, justificante y quién lo anotó, en `obligation_instance`. Falta poder asignar un responsable.
5. **Exportar a Google/Outlook** (hecho el 29/12/2026): fichero `.ics` con avisos 15 y 3 días antes. Se descarga en vez de publicar una URL, para no dejar los datos de la empresa en un enlace sin contraseña.
6. **Precio**: la referencia española de software para gestorías está entre 15 y 99 €/mes; las tarifas de prueba (19, 39 y 69 €/mes por empresa) encajan en esa franja.


# Segunda ronda: aplicaciones por sector (29/12/2026)

| Producto | Sector | Qué hace bien | Qué tomamos |
|---|---|---|---|
| [Dokify](https://nalandaglobal.com/wp-content/uploads/DOKIFY-WP_Innovacion-Tecnologica-para-la-Optimizacion-de-la-Coordinacion-Empresarial.pdf), [EcoGestor CAE](https://www.eurofins.com/es-es/servicios-medioambientales/ecogestor/cae/) y [CTAIMACAE](https://www.capterra.es/software/1032508/ctaimacae) | Construcción (CAE) | Vigilan la caducidad de la documentación de contratas | Fechas de caducidad guardadas y regla de CAE en reformas |
| [Andy](https://apps.apple.com/us/app/andy-appcc/id6447616563) y [Amparo](https://apps.apple.com/us/app/id1614620314) | Hostelería (APPCC) | Registros diarios y enseñarlos en una inspección | Carpeta de inspección, para todos los sectores |
| [Ecesis](https://www.ecesis.net/Compliance-Calendar-Software/regulatory-compliance-calendar-software.aspx) | Cumplimiento general | Historial de quién hizo qué y responsables | Justificante y autor de cada anotación |
| [Expiration Reminder](https://expirationreminder.com/solutions/permit-tracking-software) | Permisos y licencias | Avisos por email, SMS y WhatsApp | Avisos dentro del `.ics`; por email, pendiente |

No hemos encontrado ninguna que junte plazos, caducidades y carpeta de inspección para una pyme de cualquier sector.

## Ideas que quedan para después
- **Avisos por email** (15 días, 3 días y el mismo día): es lo que más se repite en la competencia.
- **Registros diarios** de hostelería (temperaturas y limpieza): hay aplicaciones dedicadas; conviene validarlo antes con clientes.
- **Subir el justificante** en PDF, con document-service. Hoy se anota su número o dónde está.

## Normativa que vigilar
No está en los sector packs porque aún no tiene fecha firme o depende de un cálculo que hay que confirmar. Avisar de un plazo equivocado es peor que no avisar.
- **Factura electrónica entre empresas** ([RD 238/2026](https://sede.agenciatributaria.gob.es/Sede/iva/novedades-iva/novedades-normativa-2026/real-decreto-238-2026-25-marzo.html)): por nuestro cálculo, octubre de 2027 si se facturan más de 8 M€ y octubre de 2028 para el resto.
- **Verifactu**: Hacienda ha [anunciado un aplazamiento a octubre de 2028](https://www.holded.com/es/blog/aplazamiento-verifactu), pero en el BOE sigue 2027.
- **Registro de jornada digital**: [sin aprobar](https://tempika.com/blog/registro-horario-digital-obligatorio-2026-que-cambia) a diciembre de 2026.
