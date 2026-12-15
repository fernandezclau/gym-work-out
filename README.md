# Mi Gym

Web app estática (PWA) con un plan de gimnasio para principiantes: 3 días de cuerpo completo, registro de pesos, temporizador de descanso, progresión sugerida y calendario. Funciona sin conexión y se instala en la pantalla de inicio del iPhone.

## Qué incluye

- **Hoy**: el entrenamiento que toca (rota A → B → C), calentamiento, ejercicios con series para apuntar kg y repeticiones, cardio y estiramientos.
- **Cambiar ejercicio**: si una máquina está ocupada, cambia el ejercicio por una alternativa durante el entreno; las series se guardan con el que hagas.
- **Temporizador**: al marcar una serie arranca el descanso y pita al terminar (con el iPhone en silencio no suena).
- **Progresión**: compara con la última vez y dice si subir peso, mantenerlo o bajarlo.
- **Plan**: 3 fases de 4 semanas (Aprender → Construir → Progresar), días del plan y semana tipo.
- **Flexibilidad**: 4 rutinas guiadas (piernas y splits, split frontal, apertura y pancake, espalda y hombros) con cuenta atrás y aviso sonoro, pautas para estirar bien y ficha de cada estiramiento con lo que estira, lo que fortalece y a qué ayuda.
- **Progreso**: calendario (gym y flexibilidad), racha de semanas, medidas corporales con gráfica (peso, grasa, perímetros…), récords personales con aviso al superarlos, gráfica por ejercicio e historial.
- **Guía**: ficha de cada ejercicio con ilustración animada, mapa de los músculos que trabaja, para qué sirve y cómo se hace; cómo elegir el peso y cuándo subirlo; glosario y consejos.

Los datos se guardan solo en el móvil (`localStorage`). Desde *Ajustes* (rueda dentada) se puede exportar o importar una copia.

## Publicarla con GitHub Pages

1. Sube el repositorio a GitHub (`git push`).
2. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En un par de minutos estará en `https://<usuario>.github.io/gym-work-out/`.

## Instalarla en el iPhone

1. Abre la URL en **Safari** (tiene que ser Safari).
2. Pulsa el botón **Compartir** (cuadrado con flecha hacia arriba).
3. Elige **Añadir a pantalla de inicio** y confirma.

Se abrirá a pantalla completa como una app más y funcionará sin conexión.

## Probarla en el ordenador

```bash
python3 -m http.server 8000
```

Y abre <http://localhost:8000>.

## Cambiar el plan

Todo el contenido (ejercicios, fases, series, glosario…) está en [`data.js`](data.js) y las ilustraciones en [`figures.js`](figures.js). Al cambiar cualquier archivo, sube la versión de `CACHE` en [`sw.js`](sw.js) para que el móvil descargue la versión nueva (se aplica al volver a abrir la app).
