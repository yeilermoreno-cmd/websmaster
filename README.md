# Websmaster

Sitio web de **Websmaster**, estudio de diseño y desarrollo web en **Llanogrande, Rionegro** (Antioquia, Colombia). Páginas web **desde $1.000.000 COP**.

El fondo no es un video ni una imagen: es una escena 3D calculada en el navegador, fotograma a fotograma, con un motor de *raymarching* escrito a mano en GLSL. **Sin librerías, sin frameworks, sin dependencias.**

---

## Cómo verlo

Es un sitio estático. Basta con abrirlo desde cualquier servidor:

```bash
npx http-server -p 8080 .
# o
python3 -m http.server 8080
```

Y entrar a <http://localhost:8080>.

> Abrir `index.html` con doble clic también funciona, pero es preferible un servidor local para que todo se comporte igual que en producción.

---

## Estructura

```
index.html                     Marcado y contenido (español, schema.org)
assets/css/style.css           Sistema visual completo
assets/js/scene.js             Motor 3D: WebGL + raymarching + PBR
assets/js/app.js               Interfaz: cotizador, cursor, tilt, formulario
.github/workflows/pages.yml    Publicación automática en GitHub Pages
```

---

## Publicación

Cada cambio que llega a `main` se publica solo en GitHub Pages:

<https://yeilermoreno-cmd.github.io/websmaster/>

No hay paso de compilación: el sitio se sube tal cual está en el repositorio. Para desplegar a mano en cualquier momento, entra a la pestaña **Actions**, elige *Publicar en GitHub Pages* y pulsa **Run workflow**.

### Activación, una sola vez

Antes del primer despliegue hay que activar Pages a mano en **Settings → Pages → Build and deployment → Source**, eligiendo **GitHub Actions**. El token automático de Actions no tiene permiso para activarlo por su cuenta: si falta este paso, el flujo falla con `Create Pages site failed: Resource not accessible by integration`. Hecho una vez, no hay que volver a tocarlo.

### Con dominio propio

Cuando tengas el dominio, crea un archivo `CNAME` en la raíz con el dominio dentro (por ejemplo `websmaster.co`) y apunta el DNS a GitHub Pages. Las etiquetas `canonical` y Open Graph de `index.html` ya apuntan a `https://websmaster.co/`; mientras el sitio viva en la URL de Pages, esas etiquetas señalan al dominio definitivo, que es lo que conviene para SEO.

---

## El motor 3D (`assets/js/scene.js`)

Todo el render vive en un solo *fragment shader* sobre un triángulo de pantalla completa:

- **Raymarching** sobre funciones de distancia con signo (SDF). La escultura es la letra W de la marca, construida con cuatro cápsulas fundidas por unión suave.
- **PBR**: microfacetas GGX, geometría de Smith y Fresnel de Schlick.
- **Sombras suaves** por marcha de sombra y **oclusión ambiental** aproximada.
- **Reflejos de segundo rebote**: cada superficie vuelve a trazar un rayo contra la escena.
- **Niebla atmosférica**, tonemapping ACES, corrección gamma, viñeta y ruido de dithering.

### Rendimiento

El motor se cuida solo:

- **Escala adaptativa.** Mide los fps reales y ajusta la resolución interna entre el 40 % y el 92 % para sostener ~60 fps. Los equipos potentes ven más nitidez; los modestos no se atascan.
- **Ramas por uniform.** Apagar sombras o reflejos desde el panel de la sección *El motor* omite el trabajo de verdad, no solo su efecto visual.
- **Encuadre por relación de aspecto.** En vertical la cámara retrocede para que la escultura entre completa; en pantallas anchas se corre a la derecha y deja libre la columna del titular.
- **Pausa al ocultar la pestaña** y respeto por `prefers-reduced-motion`.

### Si no hay WebGL

El sitio detecta la ausencia de contexto y cae a un fondo de degradados CSS. Nada se rompe y todo el contenido sigue accesible.

---

## Robustez

El contenido nunca depende de que el 3D funcione:

- Sin JavaScript, un bloque `<noscript>` desactiva animaciones y precargador: el sitio queda plano pero completo y navegable.
- Las animaciones de entrada usan `IntersectionObserver` **más** un barrido por scroll de respaldo, para que ningún texto quede invisible si el observador se retrasa.
- Un temporizador de seguridad retira el precargador a los 8 segundos pase lo que pase.
- El texto es HTML real: indexable por Google y legible por lectores de pantalla.

---

## Antes de publicar

Los datos de contacto ya son los reales y viven juntos al inicio de `assets/js/app.js`:

```js
var CONFIG = {
  phone:    '+57 310 870 6807',      // como se muestra en pantalla
  whatsapp: '573108706807',          // solo dígitos, con indicativo de país
  email:    'websmaster@gmail.com',
  city:     'Llanogrande, Rionegro'
};
```

Si algún día cambian, actualízalos también en el bloque `application/ld+json` de `index.html` (campos `telephone` y `email`) y en el texto de las tarjetas de contacto, que existe como respaldo para quien navegue sin JavaScript.

Revisa además:

1. **Dominio.** El `<link rel="canonical">` y las etiquetas Open Graph en `index.html` apuntan a `https://websmaster.co/`.
2. **Formulario.** Hoy abre el cliente de correo del visitante con los datos ya escritos (`mailto:`), sin servidor. Si prefieres recibirlos en una bandeja o un CRM, conecta el `submit` de `#form` a un servicio de formularios o a un endpoint propio.
3. **Precios.** Los planes están en `index.html` (sección `#precios`) y las reglas del cotizador en `app.js` (`PAGE_COST` y los atributos `data-base` / `data-add`).
4. **Mapa.** Es una ilustración estilizada de la zona, no cartografía real. Si quieres un mapa navegable, cambia el `<figure class="map">` por el embebido de tu proveedor.

---

## Compatibilidad

Chrome, Edge, Firefox y Safari actuales, en escritorio y móvil. El motor usa WebGL 1.0, soportado de forma prácticamente universal.

---

Websmaster · Llanogrande, Rionegro · Antioquia, Colombia
