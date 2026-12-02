# JJD Motos 360° · demo local

Abre `index.html` para explorar el sitio estático, el catálogo, el 3D y la consulta de mantenimiento. Google Maps, las fotos de Grupo UMA, las redes y WhatsApp requieren conexión. La agenda requiere el servidor local.

## Agenda

Desde la raíz del proyecto, en PowerShell con Node.js 24

```powershell
$env:JJD_CAPTCHA = 'local-demo'
node sitio/server.mjs
```

Abre `http://127.0.0.1:8787/`. Usa exclusivamente credenciales de prueba. La agenda calcula cupos simulados para los próximos 14 días en hora de Bogotá. Los cupos, cuentas y reservas vienen del servidor. La base SQLite queda en `sitio/.local/`, excluida de Git y de los archivos servidos. Ctrl+C detiene el servidor. El sitio se mantiene en la interfaz local 127.0.0.1. El reto aritmético expira y se consume en el primer intento. Sirve para probar el flujo sin conexión y es fácil de automatizar.

Para usar Cloudflare Turnstile, configura `JJD_CAPTCHA=turnstile`, `JJD_TURNSTILE_SITE_KEY`, `JJD_TURNSTILE_SECRET` y `JJD_TURNSTILE_HOST` en el entorno del servidor. Usa un widget y hostname que admitan tu origen de prueba. El navegador recibe la clave pública. La clave privada permanece en el servidor, que valida token, acción y hostname. El fallo del proveedor bloquea la operación. Sin un modo válido y sus variables, el servidor mantiene cerrada la agenda. La integración requiere conexión y credenciales propias. [Documentación de Turnstile](https://developers.cloudflare.com/turnstile/get-started/)

`node --test sitio/agenda.test.mjs` ejecuta pruebas del enrutador con SQLite temporal en memoria y una respuesta simulada de Turnstile. También verifica session cookies, rechazo de origen cruzado, acceso anónimo, CAPTCHA de un uso y colisión de cupos.

## Contenido y fuentes

- `config.js` contiene banner, contactos, mapas, redes, catálogo de repuestos y galería. Los tres recortes de `assets/` conservan la marca JJD Motos 360°, el escudo del avatar JJS de WhatsApp y el rótulo JJS/Grupo UMA/Bajaj como referencias separadas.
- `catalogo.js` contiene las motocicletas del [catálogo de Grupo UMA Colombia](https://grupouma.com/colombia/motos/) y las referencias complementarias Dominar 400 Volcano y Dominar 250. Las fotos enlazadas se acreditan a Grupo UMA. Si una imagen remota falla, queda el enlace a la ficha. El visor usa geometría ilustrativa ajustada por modelo. Los programas enlazan al manual y la edición leída. Las tablas cotejadas se muestran por kilometraje. Cuando falte verificar la variante o tabla, el sitio indica la limitación.
- Sede Dos usa la ficha publicada en [Waze](https://www.waze.com/es-419/live-map/directions/co/bogota/bogota/jjd-motos-centro-de-servicio-autorizado-bajaj?to=place.ChIJ8f_ZEAOZP44R005O61R6Utw) y su identificador como alternativa en Maps. Atención Digital usa una búsqueda por la dirección de referencia en Catalina II y el número de la captura de WhatsApp. El pin de negocio de Catalina II está pendiente de confirmación.
- Los repuestos y la mano de obra quedan por cotizar. WhatsApp abre una consulta editable. Las reservas de prueba solo afectan la base local.

## Migración a WordPress

Usa plantillas para la cabecera, las secciones y el pie. Encola estilos, visor y scripts con `wp_enqueue_script`. Migra los modelos, sus referencias técnicas, fichas, medios y teléfonos a campos editables. Usa usuarios nativos de WordPress y una API de agenda con permisos en cada ruta. Sirve por HTTPS, valida CAPTCHA desde el servidor y conecta cupos y reservas al calendario operativo antes de aceptar citas reales. Conserva una restricción de unicidad para cada cupo y programa recuperación de cuenta y operación de borrado de datos antes de habilitar perfiles públicos.