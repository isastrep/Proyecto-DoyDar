# DoyDar

Prototipo estático de la interfaz de DoyDar. Abre `index.html` en un navegador para recorrer la página.

## Cuentas de demostración

Desde la pantalla de acceso se puede crear una cuenta e iniciar sesión con el mismo usuario y contraseña. Las cuentas se guardan en el almacenamiento local del navegador y solo están disponibles en ese navegador y perfil. La contraseña no se guarda en texto plano: se almacena un verificador derivado con PBKDF2.

Este flujo es solo una demostración local, no una autenticación segura para producción. No hay servidor ni base de datos, y el almacenamiento local puede ser modificado por quien use el navegador.

## Anuncios de demostración

Los anuncios publicados desde el Tablero, incluidas sus fotos, se guardan en IndexedDB del navegador y se muestran en el Tablero y en Explora. Los datos permanecen en ese navegador y dispositivo; no se sincronizan con otros dispositivos ni con un servidor. Se pueden borrar desde los datos del navegador.
