# mi-portfolio

Portfolio estático y bilingüe (español / inglés) de Noah Gallardo Cuevas. No tiene build: se sirve tal cual desde Cloudflare.

**Todo el contenido vive en `content/`.** Los HTML son plantillas mínimas y no hay que tocarlos para añadir o cambiar nada.

## Verlo en local

```bash
python3 -m http.server 8080      # o: devenv shell && server
```

Abre http://localhost:8080/. No abras los HTML con doble clic (`file://`): el sitio carga los JSON con `fetch`.

Antes de subir cambios, valida el contenido:

```bash
python3 scripts/check.py
```

Detecta JSON mal formado, traducciones que faltan, imágenes inexistentes y artículos sin su `.md`.

## Qué editar para cada cosa

| Quiero… | Edito |
| --- | --- |
| Cambiar nombre, foto, descripción, texto de presentación, redes, textos de la interfaz | `content/site.json` |
| Añadir / quitar un proyecto | `content/projects.json` |
| Añadir un artículo | `python3 scripts/new-post.py …` (ver abajo) |
| Cambiar colores, tamaños | `css/variables.css` |

Formato de textos: cualquier texto puede ser **plano** (`"Hola"`, igual en los dos idiomas) o **bilingüe** (`{ "es": "Hola", "en": "Hello" }`).

### Presentación (`content/site.json`)

- `name`, `handle`, `avatar`: nombre, usuario y foto (ruta que empieza por `/`).
- `tagline`: frase bajo el nombre.
- `intro`: párrafos de la home, una lista por idioma. Añade o quita elementos de la lista.
- `links`: botones de redes. `icon` es el nombre de un SVG de `assets/icon/` (`codeberg`, `github`, `linkedin`, `twitter`, `email`). Para un icono nuevo, copia `miicono.svg` (con `fill="currentColor"` o `stroke="currentColor"`) a `assets/icon/` y usa `"icon": "miicono"`.
- `nav`: orden del menú. `pages`: etiquetas, subtítulos y rutas de cada página.
- `footer`: texto del pie (`{year}` y `{name}` se sustituyen solos).
- `ui`: textos sueltos de la interfaz (botones, 404…).

### Proyectos (`content/projects.json`)

Añade un objeto a la lista (el orden es el del archivo):

```json
{
  "title": { "es": "Mi proyecto", "en": "My project" },
  "desc": { "es": "Descripción corta", "en": "Short description" },
  "image": "/assets/img/projects/mi-proyecto.webp",
  "url": "https://codeberg.org/noahgcuevas/mi-proyecto",
  "tags": ["r", { "es": "políticas públicas", "en": "public policy" }]
}
```

| Campo | Significado |
| --- | --- |
| `title`, `desc` | Texto plano o `{ "es", "en" }` |
| `image` | Ruta desde la raíz. Con `null` se usa un degradado |
| `url` | `http…` abre pestaña nueva; `/…` abre en la misma; `""` deja la tarjeta sin enlace |
| `tags` | Lista de textos o `{ "es", "en" }` |

### Artículos

**Artículo propio, escrito en Markdown:**

```bash
python3 scripts/new-post.py mi-articulo "Título en español" "Title in English"
```

Crea `content/posts/mi-articulo.es.md` y `.en.md` y lo registra en `content/posts.json`. Escribe el texto en esos `.md`. Si solo escribes uno de los idiomas, el otro muestra el mismo con un aviso. El artículo se ve en `/es/post.html?p=mi-articulo`.

Markdown admitido: `# títulos`, `**negrita**`, `*cursiva*`, `` `código` ``, bloques con ```` ``` ````, `[enlaces](url)`, `![imágenes](/assets/img/x.webp)`, listas (`-` / `1.`), citas `>` y `---`.

**Enlace a un texto publicado en otro sitio:** añade a mano a `content/posts.json`:

```json
{
  "title": { "es": "Mi texto", "en": "My text" },
  "date": "2026-11-26",
  "url": "https://enlace-al-texto"
}
```

Campos opcionales en cualquier entrada: `"summary": { "es": …, "en": … }` (resumen bajo el título) e `"image": "/assets/img/x.webp"` (miniatura). Las entradas se ordenan por `date` (`AAAA-MM-DD`), la más reciente primero. Con la lista vacía (`[]`) se muestra «Aún no hay publicaciones».

### Imágenes

Copia el archivo a `assets/img/` (WebP recomendado) y referéncialo con ruta absoluta: `/assets/img/nombre.webp`.

## Despliegue (Cloudflare)

El sitio se publica como Worker con archivos estáticos, sin build. La configuración está en `wrangler.jsonc` (el `name` debe coincidir con el nombre del proyecto en Cloudflare) y `.assetsignore` lista lo que **no** se publica (README, scripts…).

**Conectado a GitHub (despliegue automático en cada push a `main`)**

En Cloudflare → *Workers & Pages* → *Create* → *Import a repository* → `noahgcuevas/mi-portfolio`:

- *Project name*: `mi-portfolio`
- *Build command*: vacío
- *Deploy command*: `npx wrangler deploy`
- *Preview builds*: desactivado

**A mano (sin conectar el repo)**

```bash
npx wrangler login    # una vez
npx wrangler deploy
```

**Probar en local como en Cloudflare** (URLs sin `.html`, 404 y cabeceras incluidas): `npx wrangler dev`.

**Dominio propio:** en el proyecto → *Settings* → *Domains & Routes*.

Cloudflare quita el `.html` de las URLs (`/es/blog.html` pasa a `/es/blog`); el sitio funciona igual con ambas.

### Seguridad

`_headers` aplica una política CSP estricta: solo se ejecuta JS del propio sitio (`script-src 'self'`) y no puede incrustarse en otras webs. Por eso **no pongas scripts ni `style="…"` en línea en los HTML**: la CSP los bloquearía. Si algún día quieres cargar algo de otro dominio (otra fuente, analítica…), hay que añadirlo a esa política.

## Estructura

```
content/
  site.json          Presentación, redes, menú, textos de interfaz
  projects.json      Proyectos
  posts.json         Lista de artículos
  posts/*.md         Texto de cada artículo (slug.es.md / slug.en.md)
es/, en/             Páginas por idioma (plantillas mínimas)
js/app.js            Pinta nav, páginas y pie a partir de content/
js/markdown.js       Renderizador de Markdown de los artículos
js/theme.js          Tema claro/oscuro
js/redirect.js       Redirección de la raíz según idioma
css/                 fonts, reset, variables (colores, tamaños), layout, components
assets/img, icon/    Imágenes e iconos
scripts/             check.py (validar), new-post.py (crear artículo)
index.html           Raíz: redirige según idioma
_headers             Cabeceras de seguridad (CSP…) de Cloudflare
wrangler.jsonc       Configuración de despliegue en Cloudflare
.assetsignore        Archivos que no se publican
404.html             Página de error
```

## Notas técnicas

- **Idioma:** `index.html` usa `localStorage.lang`, luego `navigator.language`, por defecto `es`. El botón `EN`/`ES` va a la misma página en el otro idioma usando las rutas de `pages` en `site.json`, así que las páginas pueden llamarse distinto en cada idioma (`proyectos.html` / `projects.html`).
- **Fuentes:** alojadas en `assets/fonts/` (Fraunces para títulos, Manrope para texto, JetBrains Mono para código; licencia OFL), sin pedir nada a Google. Se declaran en `css/fonts.css` y se asignan en `css/variables.css`. Para cambiarlas, sustituye el `.woff2` y ajusta esos dos archivos.
- **Tema:** `js/theme.js` usa `localStorage.theme` o `prefers-color-scheme`.
- **Botones:** idioma, tema, menú y redes comparten los tamaños de `--control`, `--control-lg` e `--icon-size` en `css/variables.css`.
- **Nueva página:** copia `es/blog.html`, cambia `data-page`, y añade su entrada en `pages`/`nav` de `site.json` y un renderizador en `js/app.js`.
