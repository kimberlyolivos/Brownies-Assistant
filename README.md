# 🐾 Brownie's Assistant

**Un diario de salud para mascotas que se llena conversando.** Escribes en español lo que pasó y un agente de IA lo convierte en registros ordenados. Nació para cuidar a Brownie, mi perra.

`Gemini (function calling)` · `Vercel Functions` · `Supabase (Auth, RLS, Realtime)` · `HTML + JavaScript`

## El problema
Anotar en formularios las idas al baño, comidas, medicinas, peso, exámenes y visitas al veterinario es lento y se termina olvidando.

## La solución
Basta con contarlo:

> «Ayer la pesé: 17 kilos» → registro de peso con la fecha de ayer.
>
> «Le di 0.5 ml de Proteliv a las 9:00» → dosis registrada a esa hora.

## Qué hace el agente
- Registra, corrige, busca y elimina entradas del diario.
- Actualiza el plan de alimentación de la nutricionista.
- Pregunta cuando falta un dato esencial.
- No diagnostica ni cambia dosis; ante señales de alarma sugiere llamar a la veterinaria.

| Herramienta | Función |
|---|---|
| `save_entry` | Crea un registro |
| `update_entry` | Corrige un registro existente |
| `delete_entry` | Elimina, previa confirmación |
| `search_entries` | Busca en todo el historial |
| `update_food_plan` | Crea una nueva versión del plan de alimentos |

## Arquitectura
```mermaid
flowchart LR
  U[Mensaje en español] --> F["/api/chat (Vercel)"]
  F -->|reglas y herramientas| G[Gemini]
  G -->|llamada a herramienta| F
  F -->|validación| S[(Supabase con RLS)]
  S --> W[Página web]
```

## Decisiones de diseño
- **La clave de Gemini vive solo en el servidor.**
- **Acceso restringido:** solo los correos autorizados leen y escriben (Row Level Security).
- **El modelo propone, el servidor valida** los datos antes de guardarlos.
- **Borrado protegido:** el servidor comprueba que se haya preguntado por ese registro y que la respuesta sea un sí.

## Calidad y evaluación
- `npm test`: prueba la lógica con Gemini y Supabase simulados.
- `GEMINI_API_KEY=... npm run eval`: usa Gemini real (con base de datos simulada) sobre 30 frases de `eval/cases.json` y mide herramienta, tipo, fecha, hora y campos.

## Limitaciones
- El límite de 30 mensajes cada 10 minutos vive en memoria de cada instancia; no es global.
- La confirmación de borrado se basa en el historial que envía la página: protege contra errores del modelo, no contra un usuario autorizado que altere la petición.

## Estructura
| Ruta | Contenido |
|---|---|
| `public/index.html` | Interfaz completa |
| `public/shim.js` | Conexión con Supabase y `/api/chat` |
| `api/chat.js` | Autenticación, agente y herramientas |
| `api/_rules.js` | Instrucciones del asistente |
| `supabase/schema.sql` | Tablas, reglas de acceso y tiempo real |
| `test/`, `eval/` | Pruebas y evaluación |

## Puesta en marcha (≈20 min)

### 1. Supabase
1. Crea un proyecto en supabase.com (plan gratis).
2. **SQL Editor** → pega `supabase/schema.sql` → Run.
3. En el mismo editor corre: `insert into public.members (email) values ('tu-correo@gmail.com');` (uno por cada persona que podrá entrar).
4. (Opcional) Pega y corre `brownie-seed.sql` (tus datos actuales; este archivo NO va a GitHub).
5. **Authentication → URL Configuration**: más adelante, cuando tengas la URL de Vercel, ponla en *Site URL* y en *Redirect URLs*.
6. **Project Settings → API**: copia *Project URL* y la clave *anon public*.

### 2. Configuración
Edita `public/config.js` con la URL y la anon key de Supabase (son públicas por diseño; la seguridad la dan las reglas RLS).

### 3. Gemini
Crea una clave en aistudio.google.com/apikey. El proyecto usa el plan gratuito, que es limitado y permite a Google usar lo enviado para mejorar sus productos. También se puede activar facturación y fijar un límite de gasto.

### 4. Vercel
1. Haz un fork o sube tu copia a GitHub (nunca incluyas claves ni datos reales).
2. En vercel.com → Add New Project → importa el repo (Framework: *Other*).
3. **Environment Variables**: `GEMINI_API_KEY`, `GEMINI_MODEL` (por defecto `gemini-3.5-flash-lite`), `SUPABASE_URL`, `SUPABASE_ANON_KEY`.
4. Deploy. Copia la URL y vuelve al paso 1.5.

## Probar en local
Requiere Node 20 o superior.

```bash
npm install
npm test
```
