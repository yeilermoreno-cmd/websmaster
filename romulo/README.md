# Rómulo Ejes y Trailers — sitio rediseñado

Rediseño de una sola página para **Rómulo Ejes y Trailers** (Medellín), pensado
como reemplazo moderno de `romuloejesytrailers.com`.

## Archivos

```
romulo/
├── index.html              # todo el contenido y el marcado
├── assets/css/style.css    # estilos (sin frameworks)
├── assets/js/app.js        # interacción (sin librerías externas)
└── assets/img/*.webp       # ilustraciones propias (ver abajo)
```

No hay dependencias ni proceso de build. Se sube por FTP tal cual, o se sirve
desde cualquier hosting estático.

## Qué incluye

- Hero con fondo animado en `<canvas>` (carretera en perspectiva) y titular animado.
- Barra superior con dirección, horario y teléfono siempre visibles.
- Nav pegajosa con barra de progreso de lectura y sección activa resaltada.
- 6 tarjetas de servicio con íconos SVG dibujados a mano.
- Sección dedicada al eje homocinético con diagrama SVG animado y tabla de síntomas.
- Catálogo de trailers filtrable por uso, con precios y capacidades.
- **Calculadora de alquiler**: trailer + días + extras → total con IVA y botón que
  abre WhatsApp con el mensaje ya redactado.
- Proceso de trabajo, razones de compra, mapa estilizado, FAQ y formulario que
  también sale por WhatsApp.
- Datos estructurados `schema.org/AutoRepair` para el SEO local.
- Botón flotante de WhatsApp.

## Accesibilidad y rendimiento

- Sin JavaScript el contenido sigue siendo legible (`<noscript>` neutraliza las
  animaciones de entrada).
- Respeta `prefers-reduced-motion`: apaga el canvas y todas las transiciones.
- El canvas del hero se pausa cuando sale de pantalla o la pestaña se oculta.
- Sin desbordamiento horizontal en móvil (verificado a 390 px).
- Enlaces `tel:`, `mailto:` y `wa.me` reales en todos los puntos de contacto.

## ⚠️ Datos por confirmar con el cliente

El sitio original no se pudo consultar directamente desde este entorno (bloqueo
de red), así que el contenido se reconstruyó a partir de fuentes públicas
(directorios de empresas y resultados de búsqueda). **Antes de publicar,
verificar con el cliente:**

| Dato | Valor usado |
|---|---|
| Dirección | Cra. 45 # 37-54/62 · San Diego, Medellín |
| Teléfono fijo | (604) 444 09 38 |
| WhatsApp / celular | 315 860 5403 |
| Celular alterno | 324 593 7918 |
| Correo | romuloejes@hotmail.com |
| Horario | L–V 8:00–17:00 · Sáb 8:00–13:30 |
| Estacas 1 eje | $80.000 + IVA / día · $70.000 desde 2 días · 800 kg |
| Estacas 2 ejes | $100.000 + IVA / día · $90.000 desde 2 días · 1.200 kg |
| Vehículos especiales | $140.000 + IVA / día · $130.000 desde 2 días · 1.200 kg |
| Cabinado | $200.000 + IVA / día · 1.000 kg |
| Carpa larga | +$20.000 |

Las coordenadas del `schema.org` (`6.2334, -75.5678`) son aproximadas al sector
San Diego: conviene reemplazarlas por las exactas del local.

## Dónde cambiar cosas

- **Precios del alquiler**: en `index.html` viven en dos lugares que deben
  coincidir — los atributos `data-day` / `data-multi` de cada `<article class="tr">`
  y los de los `<button class="seg__btn">` de la calculadora.
- **Número de WhatsApp**: la constante `WA` al inicio de `assets/js/app.js`, más
  los `href="https://wa.me/..."` del HTML.
- **Colores**: las variables `--acc` y `--acc-2` en `:root` dentro de `style.css`.
- **IVA**: la constante `IVA` en `app.js`.

## Imágenes

Las seis imágenes de `assets/img/` son **ilustraciones generadas para este
proyecto** — no son fotos ni material de banco, así que no hay ningún tema de
licencias. Están pensadas como sustitutas provisionales: en cuanto el cliente
entregue fotos reales de su flota y su taller, se reemplazan conservando el
mismo nombre de archivo y no hay que tocar nada más.

| Archivo | Dónde aparece | Tamaño | Peso |
|---|---|---|---|
| `hero.webp` | fondo del hero | 1920×990 | 30 KB |
| `estacas-1-eje.webp` | tarjeta de flota | 1200×624 | 14 KB |
| `estacas-2-ejes.webp` | tarjeta de flota | 1200×624 | 14 KB |
| `plataforma.webp` | tarjeta de flota | 1200×624 | 16 KB |
| `cabinado.webp` | tarjeta de flota | 1200×624 | 14 KB |
| `taller.webp` | banda en «Por qué Rómulo» | 1400×783 | 19 KB |

Las seis suman ~116 KB. Al reemplazarlas por fotos reales, respetar las mismas
proporciones (las tarjetas usan `aspect-ratio: 1200/624` y la banda del taller
`1400/783`) y comprimir a WebP para no perder velocidad de carga.

Si hay que regenerarlas, el script que las produce quedó fuera del repositorio:
son escenas SVG renderizadas con Chromium. Pídelas de nuevo si las necesitas.

## Pendiente para producción

- Reemplazar las ilustraciones por fotografías reales de la flota y del taller.
- Añadir una imagen `assets/img/og.jpg` (1200×630) para redes sociales.
- Conectar el formulario a un backend si se quiere además recibir los mensajes
  por correo (hoy sale directo a WhatsApp).
