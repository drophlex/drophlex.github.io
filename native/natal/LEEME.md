# Polaris Natal Synth 1.1

Convierte fecha, hora local y ciudad de nacimiento en una pieza de música electrónica, una carta animada y una portada.

## Usar
- **Web:** abre `dist/NatalSynth-1.1.html`. Es un solo archivo y funciona sin internet.
- **Android 10 o posterior:** instala `dist/NatalSynth-1.1.apk`. Los archivos van a Descargas/Polaris.
- **Ableton Live:** arrastra el MIDI a Arrangement y asigna un instrumento a cada pista. La percusión va en el canal 10 (36 bombo, 38 pulso, 42 hi-hat). El WAV conserva la mezcla y los timbres.

## Estructura
| Ruta | Qué es |
|---|---|
| `src/engine.js` | Astronomía a música, síntesis, WAV y MIDI |
| `src/disc.js` | Vinilo, carta y portada |
| `src/guide.js` | Panel «Qué es real y cómo funciona», en español e inglés |
| `src/app.js` | Interfaz, reproductor, ciudades y exportación |
| `src/index.html`, `src/style.css` | Estructura y diseño |
| `fonts/fonts.json` | Única declaración de tipografía |
| `android/` | Proyecto Android |
| `site/` | Versión para polarissoundlab.com/natal/ (sin enlaces y con noindex) |

No edites `android/assets/index.html` ni `dist/`: los genera `build_web.py`, así que web y Android siempre son iguales.

## Compilar
```
python3 build_web.py     # HTML autónomo, sin dependencias
./build.sh --sdk         # la primera vez: descarga el SDK 35 y compila la APK
./build.sh               # las siguientes
```
Requiere JDK 17 o posterior, Python 3, zip, unzip, curl y openssl.
El script crea `local.p12` y `local.pass`. Guárdalos: Android solo actualiza una app si la firma es la misma. Nunca los subas a un repositorio. Aumenta `versionCode` en cada versión.

## Cambiar la tipografía (por ejemplo, a Gotham con licencia)
1. Copia los archivos (.woff2, .woff, .otf o .ttf) a `fonts/`. Necesitas licencia de uso web y de app.
2. Comprueba el peso real de cada uno: `python3 -c "from fontTools.ttLib import TTFont;import sys;print(TTFont(sys.argv[1])['OS/2'].usWeightClass)" fonts/archivo.otf`
3. Edita `fonts/fonts.json`: cambia `family` y los cinco archivos (300 Light, 400 Book, 500 Medium, 700 Bold, 900 Black). El valor `weight` es el que usa el diseño, aunque el metadato difiera.
4. Ejecuta `./build.sh` (o solo `python3 build_web.py`). Cambian interfaz, disco, portada y crédito.
5. Revisa «Órbita de Mérida» en pantalla y en el PNG.

No publiques los archivos de una fuente comercial en un repositorio abierto.

## Probar
```
pip install playwright mido soundfile numpy pyswisseph
python3 tests/run.py
```
Usa Google Chrome (variable `CHROME` para otra ruta). Compara contra `baseline/index-1.0.html` y deja el informe en `tests/resultados.txt`.

## Cambio de sonido respecto a la 1.0
Urano (pulso percusivo) respondía por error al control «Melodías». Ahora responde a «Percusión». Con esos dos controles iguales, como vienen de inicio, la música es idéntica bit a bit. Todo lo demás se conserva.
