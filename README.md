# DQMJ3 Synthesis Atlas

Web en español e inglés para explorar las recetas de **Dragon Quest Monsters Joker 3 Professional**. El objetivo es elegir un monstruo y seguir su árbol de síntesis hasta saber qué ingredientes conseguir, cuáles se pueden reclutar y qué recetas alternativas existen. El selector de la cabecera guarda el idioma en el navegador. Los nombres de monstruos y lugares siguen la guía para facilitar su búsqueda en el juego.

## Abrir y editar

Abre [dist/index.html](dist/index.html) en Chrome o Edge. Es una web estática sin dependencias de instalación ni paso de compilación. Desde esta carpeta puedes comprobar la sintaxis con Node.js.

```powershell
node --check dist/app.js
node --check dist/data.js
node --check dist/locales.js
```

| Archivo | Contenido |
| --- | --- |
| [dist/index.html](dist/index.html) | Estructura de la página, buscador y contenedor del árbol. |
| [dist/app.js](dist/app.js) | Búsqueda, filtro por familia, navegación por hash, recetas, ramas y métodos de obtención. |
| [dist/data.js](dist/data.js) | Datos extraídos de Google Sheets en `window.ATLAS_DATA`. |
| [dist/locales.js](dist/locales.js) | Textos de la interfaz y traducciones de las notas de obtención. |
| [dist/portraits/](dist/portraits/) | Retratos PNG y WebP identificados por el `id` del monstruo. |
| [dist/styles.css](dist/styles.css) | Diseño, colores por familia y adaptación a móvil. |
| [dist/icon.svg](dist/icon.svg) | Icono del atlas. |
| [.openai/hosting.json](.openai/hosting.json) | Identidad del proyecto en Sites y directorio estático de publicación. |

En este proyecto `dist/` contiene los archivos editables. El HTML carga `data.js`, `locales.js` y `app.js` en ese orden.

## Seguir tu colección

Marca los monstruos que ya tienes desde el bestiario, la ficha o un ingrediente del árbol. Cada marca corresponde a una especie y se refleja en todas sus apariciones. El bestiario muestra el progreso y el navegador guarda las marcas.

## Exportar una síntesis

En la ficha de un monstruo con receta, pulsa **Exportar JSON**. El archivo contiene el monstruo objetivo y la receta que estás viendo, con la alternativa elegida en cada posición y las recetas de las ramas abiertas. Los campos `recipe`, `alternative` y las posiciones de `pairs` empiezan en 1. Las rutas de los retratos son relativas a `dist/`.

## Fuente y modelo

El atlas incluye las **726 fichas y 662 recetas** de la pestaña **Synthesis List** (`gid=0`). La pestaña **Introduction** explica la notación y **Useful information** contiene las recompensas por minimedallas. Para actualizar los datos, vuelve a leer la hoja y verifica las recetas modificadas. [Hoja original de Google Sheets](https://docs.google.com/spreadsheets/d/1k0of6tzFyWNZJu2j9y4jkW6B-HXpEsSKYTFQu9DIK5g/edit?gid=0#gid=0)

Busca **Brass** o **Brash** para abrir la misma ficha de evento. El método de reclutamiento corresponde a la colaboración con *The Adventure of Dai* en la versión 1.2. [Ficha de Brass y requisitos de reclutamiento](https://kryk55.com/dqmj3p/monster/monster_k_burasu.html)

Los **726 monstruos** tienen retrato disponible sin conexión en la ficha, el bestiario y el árbol. La guía ilustrada aporta 131 PNG. La recopilación de StrangeServer y Yggdrasil, indexada por DQMJ3P-Online, aporta 595 WebP. Las ilustraciones pertenecen a ARMOR PROJECT, BIRD STUDIO y SQUARE ENIX. [Guía ilustrada de Dragon Quest Fan](https://www.dragonquest-fan.com/forum/index.php?subjectID=14659) · [Créditos de DQMJ3P-Online](https://github.com/Lurpigi/DQMJ3P-Online#license-and-copyright)

- Los encabezados en A agrupan las familias. B y C contienen el nombre y el rango. D–G contienen los ingredientes, H el hábitat e I las notas. Una fila con D–G y sin nombre ni rango añade una receta al monstruo anterior.
- Cada monstruo tiene `id`, `name`, `family`, `rank`, `row` y `recipes`. Puede tener `habitat`, `notes`, `status` y `medals`. El número de fila permite abrir directamente la ficha en la hoja original.
- Cada receta contiene dos o cuatro posiciones. Cada posición es una lista de alternativas que en la hoja se separan con `/`. En una receta de cuatro, se sintetizan primero las posiciones 1 y 2 y, por separado, 3 y 4. Después se combinan los dos resultados.
- Algunas posiciones piden un monstruo de una familia. El atlas permite filtrar el bestiario por esa familia. La `X` de la hoja indica que no consta una receta o un hábitat, según la columna.
- El color de la celda del nombre indica disponibilidad especial. Rojo significa no disponible según la guía, verde intercambio, cian receta única y amarillo un método de obtención especial. Un monstruo con receta única también puede tener un hábitat u otra forma de obtención.
- `aliases` enlaza variantes ortográficas del ingrediente con su ficha. La búsqueda admite variantes sin acentos y reconoce `Δ` como `DELTA`. Un ingrediente cuyo nombre no se resuelve queda visible con el aviso «Sin ficha vinculada en la hoja».
- El árbol corta los ciclos por rama. Un mismo monstruo puede aparecer en ramas distintas y cada aparición se puede desplegar. **Expandir ramas** abre los niveles en tandas para mantener manejables los árboles grandes.

## Comprobaciones para el siguiente cambio

1. Al abrir la página sin hash se selecciona **Slime**. Abre **Gem Slime** para comprobar que la primera pareja es **Gold Slime + Golden Pearl Slime** y la segunda, **Gold Angel Slime + Gem Jamboree**. También aparece la recompensa por **100 minimedallas**.
2. Abre **Gold Slime** y comprueba que salen **Metal Slime** y **Gold Golem**. Prueba **Expandir ramas** y **Contraer** y comprueba que las referencias circulares quedan señaladas.
3. Busca **Bad Egg** y cambia entre sus tres recetas. Busca **Ramia** y cambia el segundo ingrediente a **Starkers**.
4. Abre **Pearl Slime**, pulsa **Ver la familia** y comprueba que el bestiario se filtra por **Material**.
5. Prueba el buscador y la expansión en móvil, con un ancho de 390 px. Si enlazas a un monstruo concreto, utiliza su hash, por ejemplo `#gem-slime`.
6. Cambia el idioma con una rama abierta y comprueba que conserva la rama y la receta seleccionada. Confirma que Gem Slime y sus cuatro ingredientes muestran sus retratos.

Estos recorridos se probaron en Chromium con Playwright en escritorio y móvil durante la creación del atlas.

## Estado de publicación

La aplicación funciona en local. Se registró un Site privado y se guardó su identificador en `.openai/hosting.json`. La publicación quedó pendiente porque el entorno de Codex en Windows no pudo conectarse por HTTPS al repositorio de Sites. Para retomar la publicación, usa el mismo proyecto con la habilidad de Sites desde un entorno con acceso a su repositorio.

## Para continuar en otro chat de Codex

Abre esta carpeta como proyecto en el IDE y pega este mensaje en un chat nuevo.

> Lee README.md y revisa dist/index.html, dist/app.js y dist/data.js. Este proyecto es un atlas de síntesis de DQMJ3 Professional. Abre Gem Slime y usa su árbol como caso de referencia. Haz el cambio que te pida y comprueba el resultado también en móvil.

