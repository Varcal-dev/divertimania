# Página web DivertiMania

- `index.html`: la página que ven los clientes.
- `admin.html`: el panel para cambiar textos y fotos.

## Probarla en tu computador
En esta carpeta: `python -m http.server 8000` y abre http://localhost:8000 (panel: /admin.html).
Sin configurar nada funciona en **modo de prueba**: los cambios solo se ven en tu navegador y NO pasan solos a la versión publicada.

## Publicarla (una sola vez, lo hace quien administra la parte técnica)
1. Crea un proyecto en https://supabase.com.
2. SQL Editor: pega `supabase/setup.sql` y ejecútalo.
3. Authentication > Users > Add user: correo y contraseña del administrador (marca "Auto confirm").
4. SQL Editor: ejecuta la última línea de `setup.sql` (sin los `--`) con ese correo.
5. Authentication: desactiva el registro de usuarios nuevos ("Allow new users to sign up").
6. Copia la URL del proyecto y la clave pública (anon / publishable) en `js/config.js`.
7. Sube la carpeta a un hosting estático (Netlify, Cloudflare Pages o Hostinger).
   El plan gratuito de Vercel (Hobby) no permite uso comercial.
8. Entra a `tudominio.com/admin.html`, revisa los datos, sube las fotos y **Guardar cambios**.

## Uso diario (administrador)
Entrar a `/admin.html`, abrir una sección, editar, **Guardar cambios**.

## A tener en cuenta
- El título que aparece en Google y al compartir el enlace está en `index.html`, no en el panel.
- Las fotos reemplazadas no se borran del almacenamiento; se pueden borrar desde Supabase > Storage.
- Supabase gratuito pausa los proyectos tras una semana sin actividad. Si pasa, hay que reactivarlo
  desde Supabase; mientras tanto un visitante nuevo vería el contenido inicial.
- Publica solo fotos propias y, si salen menores, con autorización de sus padres o acudientes.
