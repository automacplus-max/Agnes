# Octopus portátil para Windows x64

En [Actions](https://github.com/automacplus-max/Octopus/actions/workflows/windows-build.yml), abre la compilación correcta de main y descarga OCTOPUS-Portable. Extrae el ZIP a una carpeta con permisos de escritura en tu pendrive. Ejecuta octopus.exe. Requiere WebView2 de Microsoft y un equipo de confianza.

## Primer uso

Crea una contraseña de 12 caracteres como mínimo. No hay recuperación sin ella. Si usaste 0.2 en este equipo, puedes importar su almacenamiento anterior al crear el espacio. La copia anterior no se elimina. También puedes importar una exportación JSON desde Configuración.

Los proyectos, conversaciones, recuerdos y preferencias se guardan en Octopus.vault mediante AES-GCM de 256 bits y PBKDF2-SHA256 con 600 000 iteraciones. Octopus.lock evita que dos instancias escriban a la vez. No abras el mismo espacio desde carpetas sincronizadas simultáneamente.

## Asistente

En Configuración introduce una clave de API de OpenAI y pulsa Aplicar. Se requiere saldo de API. La clave dura hasta el bloqueo o cierre. El modelo se puede cambiar. Enter envía y Mayús + Enter crea una línea. Nota guarda el texto sin enviarlo. Nueva conserva la conversación en el selector.

Cada consulta incluye hasta 24 mensajes de esa conversación. La casilla de Memoria añade hasta 20 000 caracteres de los títulos y descripciones que hayas escrito en Memoria. No compartas datos de terceros sin autorización. Los archivos de texto importados quedan en Archivos y no se adjuntan automáticamente. Verifica cualquier respuesta sobre trámites en fuentes oficiales.

## Seguridad y copias

Espera a que aparezca Guardado, cierra Octopus y expulsa la unidad desde Windows. Para respaldar tu espacio copia Octopus.vault con la aplicación cerrada. Para restaurar, coloca una copia junto al ejecutable en una carpeta nueva. La exportación JSON es texto sin cifrar y contiene el historial.

Bloquear recarga la aplicación. Tras diez minutos sin interacción o si se pierde el acceso al archivo, la app intenta bloquearse automáticamente. El texto sin guardar puede perderse. Una extracción brusca puede interrumpir Windows antes del bloqueo. Windows y WebView2 pueden dejar rastros locales.

Para actualizar, cierra la aplicación y sustituye únicamente octopus.exe. Las ediciones portátiles no instalan actualizaciones. No uses claves de firma generadas como artefactos. Los instaladores por etiqueta requieren un nuevo par de claves externo, variable TAURI_SIGNING_PUBLIC_KEY y secretos TAURI_SIGNING_PRIVATE_KEY y TAURI_SIGNING_PRIVATE_KEY_PASSWORD.

## Desarrollo

Con Node 20, Rust y los requisitos de Tauri 2 para Windows, ejecuta npm install, node test.mjs y npm run tauri build -- --no-bundle. El frontend se genera en build/ desde index.html y app.js. La carpeta dist histórica no participa.
