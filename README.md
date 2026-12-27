# Mi biblioteca
Sitio estático (GitHub Pages) con sincronización en Supabase.

## 1. Base de datos
1. Crea un proyecto gratis en supabase.com.
2. SQL Editor: pega `db/supabase.sql` y ejecútalo.
3. Authentication > Users > Add user: tu correo y contraseña (marca auto confirm).
4. Copia la URL del proyecto y la clave anon/publishable en `src/config/nube-config.js`.

## 2. GitHub
1. Crea un repositorio público `mi-biblioteca`, sin README.
2. En esta carpeta:

       git init
       git add .
       git commit -m "Mi biblioteca"
       git branch -M main
       git remote add origin https://github.com/TU_USUARIO/mi-biblioteca.git
       git push -u origin main

3. Settings > Pages > Deploy from a branch > main / (root).

## 3. Celular
Primero abre el sitio en el PC y toca "Conectar nube" (sube tus datos).
Luego abre `https://TU_USUARIO.github.io/mi-biblioteca/` en el celu, conecta y usa "Agregar a pantalla de inicio".
