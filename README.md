# Brownie's Assistant

Diario de salud para mi perra, Brownie, que se llena conversando: escribes en español lo que pasó y un agente con IA lo registra.

## El problema
Anotar las idas al baño, comidas, medicinas, peso, exámenes y visitas al veterinario en formularios es lento y se termina olvidando. Aquí basta con contarlo.

## Qué hace el agente
- Registra, corrige, busca y elimina entradas, y actualiza el plan de alimentos.
- Pregunta cuando falta un dato esencial.
- No diagnostica ni cambia dosis; ante señales de alarma sugiere llamar a la veterinaria.

## Cómo funciona
```mermaid
flowchart LR
  U[Mensaje en español] --> F["/api/chat (Vercel)"]
  F -->|reglas y herramientas| G[Gemini]
  G -->|llamada a herramienta| F
  F -->|validación| S[(Supabase con RLS)]
  S --> W[Página web]
```

## Cuidados
- La clave de Gemini vive solo en el servidor.
- Solo los correos autorizados leen y escriben (Row Level Security).
- Los datos que propone el modelo se validan antes de guardarse.
- Para borrar, el servidor comprueba que se haya preguntado por ese registro y que la respuesta sea un sí.

## Evaluación
`npm test` prueba la lógica con Gemini y Supabase simulados.
`GEMINI_API_KEY=... npm run eval` usa Gemini real (con base de datos simulada) sobre las frases de `eval/cases.json` y mide herramienta, tipo, fecha, hora y campos.

## Limitaciones
- El límite de 30 mensajes cada 10 minutos vive en memoria de cada instancia; no es un límite global.
- La confirmación de borrado se basa en el historial que envía la página; protege contra errores del modelo, no contra un usuario autorizado que altere la petición.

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
Crea una clave en aistudio.google.com/apikey. Ojo: en el plan gratis Google puede usar lo que envíes para mejorar sus productos; el diario incluye datos de salud de la mascota. Para evitarlo, activa facturación (el costo del chat es de centavos al mes) y fija un límite de gasto.

### 4. Vercel
1. Sube este proyecto a un repo **privado** de GitHub.
2. En vercel.com → Add New Project → importa el repo (Framework: *Other*).
3. **Environment Variables**: `GEMINI_API_KEY`, `GEMINI_MODEL` (por defecto `gemini-3.5-flash-lite`), `SUPABASE_URL`, `SUPABASE_ANON_KEY`.
4. Deploy. Copia la URL y vuelve al paso 1.5.

## Probar en local
`npm install && npm test` (prueba la función del chat con Gemini y Supabase simulados).

## Estructura
- `public/index.html`: toda la interfaz. `public/shim.js`: conecta la interfaz con Supabase y `/api/chat`.
- `api/chat.js`: valida al usuario, llama a Gemini y guarda registros con la herramienta `save_entry`. `api/_rules.js`: instrucciones del asistente.
- `supabase/schema.sql`: tablas, reglas de acceso y tiempo real.
