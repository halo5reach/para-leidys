# 🎂 Sorpresa para Leidys

Una experiencia interactiva en 3D. Ella no solo la mira, también participa:

1. **Portada**: "para Leidys" y el botón *Toca para abrir*.
2. **Viaje por el espacio**: frases que aparecen mientras la cámara avanza entre estrellas y pétalos. Todo se mueve con el dedo o al inclinar el celular.
3. **Ella arma su flor**: la flor está incompleta y le pide sus fotos. Cada foto que elige **vuela y se convierte en un pétalo**. Cuando está completa, la flor florece; ella puede **girarla con el dedo** y **tocar un pétalo** para ver la foto en grande.
4. **Constelación**: la cámara sube al cielo, su nombre se dibuja con estrellas y sus fotos quedan flotando. Puede deslizar el dedo para mirar alrededor.
5. **Pastel 3D**: "pide un deseo y sopla". Puede **soplar de verdad al micrófono** o tocar el pastel para apagar las velas.
6. **Final**: fuegos artificiales, confeti, "Feliz cumpleaños" en cajita musical y una carta. Botones *Ver mi flor* y *Repetir*.

## Personalizar
Todo está en **`config.js`**: color y flor favoritos, cuántas fotos se piden, velas, textos y carta.
Para probar sin editar: `index.html?color=azul&flor=girasol`

## Fotos (ella las sube desde su celular)
- Funcionan las fotos de iPhone (HEIC), de Android, las capturas de pantalla, etc.
- Se corrige la rotación y se reduce el tamaño para que el celular no se quede sin memoria.
- **Nunca se suben a internet**: se quedan en su celular. Si recarga la página, aparecen solas.
- Si abre el enlace desde Instagram o Facebook, se le muestra un aviso para abrirlo en Chrome o Safari (ahí es donde más fallan las fotos).

## Música (opcional)
Pon un mp3 en `musica/` y en `config.js` escribe `musica: "musica/cancion.mp3"`. Si no pones ninguno, suena una cajita musical generada por la página.

## Publicar en GitHub Pages
1. Crea un repositorio en github.com (por ejemplo `para-leidys`).
2. *Add file → Upload files* y arrastra **todo el contenido de esta carpeta**. Luego *Commit*.
3. *Settings → Pages → Branch: `main` / `(root)` → Save*.
4. En 1 o 2 minutos estará en `https://TU-USUARIO.github.io/para-leidys/`.

GitHub Pages usa **https**, y eso hace falta para el micrófono y el giroscopio. Abriendo el archivo con doble clic no funcionan.
