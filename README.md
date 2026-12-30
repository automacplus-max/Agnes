# Agnes · 0.7.0

Agnes es una interfaz de conversación en español con un editor enriquecido, imágenes adjuntas, formularios y listas interactivas. El repositorio conserva el nombre Octopus para mantener los enlaces existentes.

## Uso

- Pulsa Enter para enviar y Mayús + Enter para añadir una línea. Para iniciar una lista, escribe `1. `, `a. ` o `- `. Sal de la lista con Mayús + Enter sobre un elemento vacío.
- Selecciona texto para darle formato. Adjunta imágenes con el clip, Ctrl + V o arrastrándolas al editor.
- Escribe «Formulario: Nombre, Fecha, Prioridad» o «Lista de tareas: Revisar, Firmar, Archivar». Estos controles funcionan localmente.
- Desde cada mensaje puedes copiar, descargar, reintentar o continuar la conversación en un chat nuevo.

El historial vive en la pestaña. Descarga lo que necesites antes de recargar o cerrar. Esta versión no abre los archivos cifrados de Octopus 0.3 ni utiliza su pantalla de contraseña.

## Motor de conversación

La versión 0.7.0 incorpora detección de Gemini Nano en Chrome. Su disponibilidad depende del dispositivo y del navegador. El modelo requiere una descarga inicial en equipos compatibles. El flujo de pruebas comprueba la integración con respuestas simuladas. No garantiza que el modelo esté disponible en cada equipo.

## Publicación en GitHub Pages

1. En [Settings → Pages](https://github.com/automacplus-max/Octopus/settings/pages), selecciona **GitHub Actions** en **Build and deployment → Source**.
2. En [Actions → Agnes Web](https://github.com/automacplus-max/Octopus/actions/workflows/pages.yml), ejecuta **Run workflow** sobre `main`.
3. Comprueba la dirección publicada en el trabajo `deploy`. Cada cambio posterior en `main` inicia una nueva compilación.

Pages publica una web estática. No incluyas datos de clientes, contraseñas ni claves de API en el repositorio o en los archivos publicados.

## Desarrollo

Con Node.js 22, ejecuta `npm install` y `npm run dev`. Los archivos de la interfaz son `index.html`, `agnes.css`, `app.js` y los recursos de `public/`. Vite genera `build/`. El directorio histórico `dist/` no participa.

Para reproducir las comprobaciones web con Chrome instalado:

```sh
node test.mjs
npm run build -- --base=/Octopus/
node portable.mjs
npm install --no-save playwright-core
node browser-test.mjs
```

El proyecto de Windows reside en `src-tauri/`. Su compilación requiere Rust y los requisitos de Tauri 2. La disponibilidad del modelo en Chrome no implica disponibilidad en WebView2.

[Historial de cambios](CHANGELOG.md) · [Compilaciones de Windows](https://github.com/automacplus-max/Octopus/actions/workflows/windows-build.yml)
