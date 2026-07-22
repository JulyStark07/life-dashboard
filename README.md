# Life Dashboard

Centro de mando personal local-first: agenda, tareas Kanban y finanzas multi-cuenta.

## Características

- **Inicio**: widgets del día, patrimonio, cashflow del mes, acciones rápidas
- **Agenda**: vistas día, semana y mes; etiquetas; vínculo con tareas
- **Tareas**: Kanban con drag & drop, prioridades, etiquetas, archivado
- **Finanzas**: cuentas múltiples, transferencias, categorías, presupuestos, movimientos recurrentes
- **Ajustes**: exportar/importar JSON, tema oscuro, moneda EUR

## Almacenamiento

Todos los datos se guardan en el **disco I:**

```
I:\life-dashboard\data\data.db
```

El código fuente puede vivir en `C:\Users\julia\Projects\life-dashboard` durante el desarrollo. Usa el script de sincronización para copiar el proyecto al disco I:.

## Requisitos

- Node.js 18+ (funciona con Node 24)
- npm
- **Sin compiladores nativos**: usa `sql.js` (SQLite en WebAssembly), no requiere Visual Studio Build Tools

## Instalación

Si `TEMP` apunta a `I:\temp` (común cuando todo va al disco I:), `npm install` puede fallar con `EPERM` al descargar Electron. Usa el script de instalación:

```powershell
cd C:\Users\julia\Projects\life-dashboard
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue
npm run install:win
```

O manualmente, antes de `npm install`:

```powershell
$env:TEMP = "$env:LOCALAPPDATA\Temp"
$env:TMP = "$env:LOCALAPPDATA\Temp"
npm install
```

> Los **datos de la app** siguen guardándose en `I:\life-dashboard\data\`. Solo la caché de instalación usa disco C:.

## Desarrollo

```powershell
npm run dev
```

Abre la app Electron con hot-reload de Vite.

## Compilar

```powershell
npm run build
```

## Sincronizar al disco I:

```powershell
npm run sync:i
```

Copia el proyecto a `I:\life-dashboard` (excluye `node_modules` y `dist`).

## Estructura

```
life-dashboard/
├── electron/          # Proceso principal Electron + SQLite
├── src/
│   ├── components/    # Sidebar, StatCard
│   ├── pages/         # Home, Agenda, Tareas, Finanzas, Ajustes
│   ├── types.ts
│   └── utils.ts
└── I:\life-dashboard\data\data.db   # Base de datos local
```

## Licencia

Uso personal.
