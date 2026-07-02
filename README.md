# Mini CRM

Mini CRM es una aplicacion web sencilla para gestionar leads comerciales. Permite crear, listar, editar y eliminar leads, filtrarlos por nombre, email o estado, consultar metricas rapidas y exportar la informacion a un archivo CSV.

La aplicacion incluye un frontend estatico servido por Express y una API REST que guarda los datos en una base SQLite local.

## Tecnologias utilizadas

- Node.js 18 o superior
- Express 4
- SQLite
- sqlite3
- HTML
- CSS
- JavaScript en el navegador

## Instalacion

1. Clona el repositorio o descarga el proyecto.

2. Entra en la carpeta del proyecto:

   ```bash
   cd mini-crm-codex
   ```

3. Instala las dependencias:

   ```bash
   npm install
   ```

4. Inicia la aplicacion:

   ```bash
   npm start
   ```

   Tambien puedes usar el script de desarrollo:

   ```bash
   npm run dev
   ```

5. Abre la aplicacion en el navegador:

   ```text
   http://localhost:3000
   ```

El servidor crea automaticamente la carpeta `data` y la tabla `leads` si no existen. La base de datos se guarda en `data/mini-crm.sqlite`.

## Uso principal

Desde la interfaz web puedes:

- Anadir un lead con nombre, email, fuente y estado.
- Editar los datos de un lead existente.
- Eliminar leads.
- Buscar leads por nombre o email.
- Filtrar por estado: nuevo, contactado o perdido.
- Ver estadisticas de leads por estado.
- Exportar todos los leads en CSV desde el boton `Exportar CSV`.

## API

La API expone los siguientes endpoints:

- `GET /leads`: devuelve todos los leads.
- `POST /leads`: crea un nuevo lead. Requiere `name` y `email`.
- `PUT /leads/:id`: actualiza un lead existente. Requiere `name` y `email`.
- `DELETE /leads/:id`: elimina un lead.
- `GET /leads/export.csv`: descarga los leads en formato CSV.

Ejemplo de cuerpo para crear o actualizar un lead:

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "source": "Web",
  "status": "nuevo"
}
```

## Estructura del proyecto

```text
mini-crm-codex/
├── data/
│   └── mini-crm.sqlite      # Base de datos SQLite local
├── public/
│   ├── index.html           # Interfaz principal
│   ├── app.js               # Logica del frontend y llamadas a la API
│   └── style.css            # Estilos de la aplicacion
├── src/
│   └── server.js            # Servidor Express, API REST y conexion SQLite
├── package.json             # Metadatos, scripts y dependencias
├── package-lock.json        # Versiones bloqueadas de dependencias
└── README.md                # Documentacion del proyecto
```

## Scripts disponibles

- `npm start`: inicia el servidor con `node src/server.js`.
- `npm run dev`: inicia el servidor en el puerto `3000`.

## Variables de entorno

Puedes cambiar el puerto del servidor usando la variable `PORT`:

```bash
PORT=4000 npm start
```

