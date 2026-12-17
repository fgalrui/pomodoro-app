# 🍅 Pomodoro · Enfoque Total

Aplicación web progresiva (**PWA**) de temporizador Pomodoro construida con **React 19, TypeScript, Vite 6 y Tailwind CSS v4**. Diseñada para ofrecer una experiencia limpia, precisa incluso en segundo plano, accesible y 100 % funcional sin conexión.

---

## Capturas de pantalla

| Modo Claro · Enfoque | Modo Oscuro · Descanso Corto |
| :---: | :---: |
| ![Modo Claro - Enfoque](docs/focus-light.png) | ![Modo Oscuro - Descanso Corto](docs/break-dark.png) |

<details>
<summary>Ver panel de Configuración</summary>

![Panel de Configuración](docs/settings-dark.png)

</details>

---

## Características principales

### Precisión y fiabilidad
- **Temporizador sin deriva y de consumo mínimo**: calculado a partir de marcas de tiempo absolutas (`Date.now()`) con `setTimeout` alineado al cambio exacto de segundo (1 despertar/seg) y resincronización por `visibilitychange`, con contexto React aislado para lograr **0 re-renders por segundo** en el árbol principal.
- **Analíticas semanales / 14 días, racha y copias de seguridad**: gráfico de barras en SVG puro con línea de meta diaria, racha actual y récord, exportación en **CSV** y copia/restauración completa en **JSON**.
- **Persistencia ante recargas**: si recargas o cierras la pestaña durante una sesión, el estado del reloj, el modo y la tarea actual se restauran automáticamente.
- **Métricas diarias reales con cambio de medianoche**: separa el progreso de **hoy** del acumulado **histórico**, guarda el historial por fecha ISO (`YYYY-MM-DD`, con limpieza automática de más de 30 días) y calcula la **Meta Diaria** sobre las sesiones reales del día.
- **Soporte PWA offline**: instalable en escritorio y móvil (macOS, iOS, Android) con Service Worker automático (`vite-plugin-pwa`).
- **Screen Wake Lock API**: opción para mantener la pantalla encendida durante las sesiones activas (en navegadores compatibles).

### Diseño, UX y accesibilidad
- **5 temas de color personalizables**: *Clásico*, *Bosque*, *Océano*, *Atardecer* y *Monocromo* con contraste WCAG AA en modo claro y oscuro.
- **Anillo de progreso circular SVG "vivo"**: halo radial con respiración suave mientras corre el temporizador, punto indicador en la punta del arco, celebración sutil al completar una sesión y barra superior acelerada por GPU (`transform: scaleX`).
- **Indicadores visuales de progreso**: cápsulas de ciclo de 4 pomodoros en la tarjeta principal y mini-barras de progreso en la tarjeta de *Meta Diaria* y en cada tarea.
- **Selector manual de modos** y botón de **Saltar sesión** (*Skip*).
- **Lista de tareas plegable con estimación de Pomodoros**: añade varias tareas, selecciona la tarea activa, ajusta los pomodoros estimados (`x/y`), márcalas como completadas, limpia las finalizadas o pliega la lista para pantallas compactas.
- **Bloqueo de enfoque con confirmación**: mientras estás en modo *Enfoque*, intentar cambiar a descanso o saltar la sesión muestra un modal de confirmación para evitar salidas accidentales.
- **Modo Zen (`Z`) con transición suave y auto-activación opcional**: oculta cabecera, lista de tareas, estadísticas e historial con una transición fluida; puede activarse automáticamente al iniciar cada sesión de enfoque desde Configuración.
- **Audio sintetizado con Web Audio API**: alertas de inicio/fin con control de volumen y botón de prueba, más **sonido ambiente / ruido blanco** integrado sin archivos externos (*Ruido blanco*, *Ruido rosa*, *Ruido marrón*, *Lluvia suave* y *Brisa*) con volumen independiente, previsualización en vivo y opción para reproducirlo solo durante las sesiones de enfoque.
- **Tema claro / oscuro inteligente**: detecta `prefers-color-scheme` al inicio sin parpadeo (FOUC), respeta `prefers-reduced-motion` y usa roles ARIA (`role="switch"`, `role="tablist"`).
- **Favicon dinámico optimizado**: muestra el progreso en la pestaña reutilizando un único `<canvas>` y actualizando solo ante cambios visuales relevantes.

---

## Atajos de teclado

| Tecla | Acción |
| :---: | :--- |
| `Espacio` | Iniciar / Pausar el temporizador |
| `R` | Reiniciar la sesión actual |
| `S` | Saltar a la siguiente sesión |
| `Z` | Activar / Salir del modo Zen |
| `Esc` | Cerrar confirmación, configuración o modo Zen |

*(Los atajos se desactivan automáticamente mientras escribes en un campo de texto).*

---

## Stack técnico

- **React 19** + **TypeScript 5.8** (`strict: true`)
- **Vite 6** + **Tailwind CSS v4** (`@tailwindcss/vite`, sin CDN en tiempo de ejecución)
- **vite-plugin-pwa** (manifest + Service Worker)
- **Web Audio API**, **Notifications API** y **Screen Wake Lock API**

---

## Instalación y uso local

```bash
# Instalar dependencias
npm install

# Ejecutar en modo desarrollo
npm run dev

# Ejecutar tests unitarios (Vitest)
npm test

# Compilar para producción (TypeScript + Vite + PWA)
npm run build

# Previsualizar la build de producción
npm run preview
```

---

## Estructura del proyecto

```text
pomodoro-app/
├── docs/                   # Capturas de pantalla para documentación
├── public/
│   └── icon.svg            # Icono vectorial de la app / PWA
├── src/
│   ├── components/         # ModeSelector, TimerCard, TaskList, StatsGrid, SessionHistory, SettingsPanel, AnalyticsModal, FocusGuardModal, icons
│   ├── context/            # TimerContext (aislamiento de ticks 1Hz)
│   ├── hooks/              # usePomodoroTimer, useAudio, useAmbientSound, useFavicon, useNotification, useWakeLock, usePersistentState
│   ├── utils/              # analytics.ts y tests unitarios (analytics.test.ts)
│   ├── App.tsx
│   ├── constants.ts
│   ├── index.css
│   ├── main.tsx
│   └── types.ts
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```
