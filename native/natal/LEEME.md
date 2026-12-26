# Polaris Natal Synth 2.1

Convierte fecha, hora local y ciudad de nacimiento en una pieza de música electrónica, una carta animada, un video y una portada. Incluye un estudio con los ocho planetas afinados por su órbita.

## Usar
- **Web:** abre `dist/NatalSynth-2.1.html`. Es un solo archivo y compone sin internet.
- **iPhone (iOS 16.4 o posterior):** proyecto en `ios/`. Se compila y firma con GitHub Actions.
- **Manual:** `manual/pdf/`, en español e inglés.
- **Android:** sigue en la 1.1. Esta versión no incluye APK.

## Estructura
| Ruta | Qué es |
|---|---|
| `src/engine.js` | Carta a música, síntesis, WAV y MIDI |
| `src/orbital.js` | Periodos, afinación, síntesis planetaria, MPE, Scala, presets y el motor 1.0 |
| `src/studio.js` | Estudio: mezcla en vivo, canales, secuencia, modulación y órbitas |
| `src/disc.js` | Vinilo, carta, portada y video |
| `src/guide.js` | Manual dentro de la app. El PDF toma sus textos de aquí |
| `src/app.js` | Interfaz, reproductor, ciudades, regalo y compra |
| `fonts/fonts.json` | Única declaración de tipografía |
| `site/` | Versión para polarissoundlab.com/natal/ (sin enlaces y con noindex) |
| `ios/` | App nativa: archivos, compartir, video con audio y StoreKit |

No edites `dist/`, `site/index.html` ni `ios/NatalSynth/www/`: los genera `build_web.py`.

## Compilar
```
python3 build_web.py          # web y contenido del iPhone
python3 manual/hacer.py       # los dos PDF
```
Al subir a `main`, GitHub Actions prueba la app en un simulador y, si pasa, la firma y la manda a TestFlight. Las claves viven en los secretos del repositorio, nunca en los archivos.

## Probar
```
pip install playwright mido numpy pyswisseph soundfile
python3 tests/run.py          # carta, música, dúo, regalo, compra y pantallas
python3 tests/orbital.py      # afinación medida en el audio, mezcla, MPE, Scala y presets
node tests/verificar.mjs      # tabla planetaria
```

## Afinación
`f = 2^n / T`, con T en segundos (periodo sidéreo de NASA JPL) y n el entero que deja la frecuencia entre 130 y 260 Hz. «Polaris original» conserva la tabla redondeada de tu documento. Las frecuencias son iguales para todos; el nacimiento decide fase, panorama y secuencia.

## Llevarlo a VST3/AU más adelante
`orbital.js` no toca la pantalla: `bankJob` arma los datos y `bankSteps` calcula las muestras. Al pasar a C++, porta `tuning`, `quantize`, `bankEvents` y `bankSteps`, y usa los casos de `tests/orbital.py` como referencia. La interfaz se puede reutilizar en un WebView.

## Cambiar la tipografía
1. Copia los archivos (.woff2, .woff, .otf o .ttf) a `fonts/`. Necesitas licencia de uso web y de app.
2. Edita `fonts/fonts.json`: `family` y los archivos de cada peso (300, 400, 500, 700 y 900).
3. Ejecuta `build_web.py` y `manual/hacer.py`. Cambian interfaz, disco, portada, video y manual.

El ZIP de Gotham recibido no traía licencia, así que no se usó. No subas una fuente comercial a un repositorio público.

## Límites conocidos
- El enlace de regalo conserva motor y mezcla, no los ajustes finos del estudio. Para eso está el preset.
- Natal 1.0 solo existe en Órbita clásica, Deep Techno y Ambient, sin dúo.
- El MIDI lleva notas, no los timbres.
