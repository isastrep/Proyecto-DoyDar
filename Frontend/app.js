"use strict";

const navegacionPrincipal = Array.from(document.querySelectorAll("nav")).find((nav) =>
    !nav.classList.contains("navegacion") &&
    !nav.classList.contains("navegacion-explora-perfil") &&
    Array.from(nav.children).some((opcion) => opcion.matches("a.activo"))
);

if (navegacionPrincipal) {
    const opcionesNavegacion = Array.from(navegacionPrincipal.children).filter((opcion) =>
        opcion.matches("a")
    );
    const indiceActual = opcionesNavegacion.findIndex((opcion) => opcion.classList.contains("activo"));

    if (indiceActual !== -1) {
        const claveOpcionAnterior = "doydar-opcion-navegacion";
        const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let indiceAnterior = indiceActual;

        try {
            const opcionGuardada = window.sessionStorage.getItem(claveOpcionAnterior);
            if (opcionGuardada !== null) {
                const indiceGuardado = Number(opcionGuardada);
                if (Number.isInteger(indiceGuardado) &&
                    indiceGuardado >= 0 &&
                    indiceGuardado < opcionesNavegacion.length) {
                    indiceAnterior = indiceGuardado;
                }
            }
            window.sessionStorage.setItem(claveOpcionAnterior, String(indiceActual));
        } catch (error) {
            console.error("No se pudo recordar la opción anterior de la navegación.", error);
        }

        if (reducirMovimiento) {
            indiceAnterior = indiceActual;
        }

        navegacionPrincipal.style.setProperty("--switch-desde", `${indiceAnterior * 100}%`);
        navegacionPrincipal.style.setProperty("--switch-hasta", `${indiceActual * 100}%`);
        navegacionPrincipal.classList.add("navegacion-switch");
    }
}

const carrusel = document.querySelector(".carrusel-testimonios");

if (carrusel) {
    const diapositivas = Array.from(carrusel.querySelectorAll("article"));
    const controles = document.querySelector(".controles-testimonios");
    const contador = document.querySelector(".contador-testimonios");
    const botones = controles ? controles.querySelectorAll("[data-direccion]") : [];

    if (diapositivas.length > 1 && controles && contador) {
        let diapositivaActual = 0;
        const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");

        const mostrarDiapiva = (indice) => {
            diapositivaActual = (indice + diapositivas.length) % diapositivas.length;
            diapositivas.forEach((diapositiva, posicion) => {
                diapositiva.hidden = posicion !== diapositivaActual;
            });
            contador.textContent = `${diapositivaActual + 1} / ${diapositivas.length}`;
        };

        controles.hidden = false;
        botones.forEach((boton) => {
            boton.addEventListener("click", () => {
                mostrarDiapiva(diapositivaActual + Number(boton.dataset.direccion));
            });
        });

        if (!reducirMovimiento.matches) {
            window.setInterval(() => {
                const estaEnfocado = carrusel.matches(":hover") || controles.matches(":hover") ||
                    carrusel.contains(document.activeElement) || controles.contains(document.activeElement);
                if (!document.hidden && !estaEnfocado) {
                    mostrarDiapiva(diapositivaActual + 1);
                }
            }, 5000);
        }
    }
}

/* ==========================================================================
   INICIO DEL BLOQUE MODIFICADO (CONEXIÓN CON BACKEND API: MONGODB + AZURE)
   Todo lo anterior a este bloque se ha mantenido exactamente como estaba.
   ========================================================================== */

const formularioInicioSesion = document.querySelector("#formulario-inicio-sesion");
const formularioCrearCuenta = document.querySelector("#formulario-crear-cuenta");

function mostrarEstado(elemento, texto, tipo) {
    elemento.dataset.estado = tipo;
    elemento.textContent = texto;
}

const ETIQUETAS_CATEGORIAS = {
    compania: "Compañía",
    hogar: "Ayuda en el hogar",
    recados: "Compras y recados",
    aprendizaje: "Clases y aprendizaje",
    tecnologia: "Ayuda tecnológica",
    bricolaje: "Jardinería y bricolaje",
    ocio: "Ocio y aficiones",
    otros: "Otros intercambios"
};
const ETIQUETAS_ALOJAMIENTO = {
    si: "Sí",
    no: "No",
    talvez: "Tal vez"
};
const urlsFotosTemporales = new Set();

window.addEventListener("pagehide", (evento) => {
    if (evento.persisted) {
        return;
    }
    urlsFotosTemporales.forEach((url) => URL.revokeObjectURL(url));
    urlsFotosTemporales.clear();
});

async function leerAnunciosGuardados() {
    const respuesta = await fetch("/api/anuncios");
    const datos = await respuesta.json().catch(() => null);
    if (!respuesta.ok) {
        throw new Error((datos && datos.error) || "No se pudieron cargar los anuncios.");
    }
    return datos;
}

async function leerAnuncioGuardado(id) {
    const respuesta = await fetch(`/api/anuncios/${encodeURIComponent(id)}`);
    const datos = await respuesta.json().catch(() => null);
    if (!respuesta.ok) {
        throw new Error((datos && datos.error) || "No se pudo cargar este anuncio.");
    }
    return datos;
}

async function guardarAnuncio(formData) {
    const respuesta = await fetch("/api/anuncios", {
        method: "POST",
        body: formData
    });
    const datos = await respuesta.json().catch(() => null);
    if (!respuesta.ok) {
        throw new Error((datos && datos.error) || "No se pudo publicar el anuncio.");
    }
    return datos;
}

function anuncioValido(anuncio) {
    const categoriasValidas = Object.keys(ETIQUETAS_CATEGORIAS);
    return Boolean(
        anuncio &&
        typeof anuncio.id === "string" &&
        typeof anuncio.titulo === "string" &&
        typeof anuncio.nombre === "string" &&
        Number.isInteger(anuncio.edad) &&
        typeof anuncio.ubicacion === "string" &&
        typeof anuncio.descripcion === "string" &&
        Array.isArray(anuncio.ofrezco) &&
        anuncio.ofrezco.length > 0 &&
        anuncio.ofrezco.every((categoria) => categoriasValidas.includes(categoria)) &&
        Array.isArray(anuncio.busco) &&
        anuncio.busco.length > 0 &&
        anuncio.busco.every((categoria) => categoriasValidas.includes(categoria)) &&
        Object.prototype.hasOwnProperty.call(ETIQUETAS_ALOJAMIENTO, anuncio.alojamiento) &&
        Array.isArray(anuncio.fotos) &&
        anuncio.fotos.length > 0 &&
        anuncio.fotos.every((foto) => typeof foto === "string" && foto.length > 0) &&
        Number.isFinite(anuncio.fechaCreacion)
    );
}

function crearUrlFoto(foto) {
    const url = URL.createObjectURL(foto);
    urlsFotosTemporales.add(url);
    return url;
}

function crearTarjetaAnuncio(anuncio) {
    const tarjeta = document.createElement("a");
    tarjeta.className = "tarjeta-persona";
    tarjeta.href = `explora-perfil.html?anuncio=${encodeURIComponent(anuncio.id)}`;
    tarjeta.dataset.anuncioId = anuncio.id;

    const contenedorFoto = document.createElement("div");
    contenedorFoto.className = "foto-persona";

    const foto = document.createElement("img");
    foto.src = anuncio.fotos[0];
    foto.alt = `Foto de ${anuncio.nombre}`;
    foto.loading = "lazy";
    contenedorFoto.append(foto);

    const ubicacion = document.createElement("p");
    ubicacion.className = "ubicacion";
    const iconoUbicacion = document.createElement("img");
    iconoUbicacion.src = "imagenes/simbolo/ubicacion.avif";
    iconoUbicacion.alt = "";
    iconoUbicacion.setAttribute("aria-hidden", "true");
    const textoUbicacion = document.createTextNode(anuncio.ubicacion);
    ubicacion.append(iconoUbicacion, textoUbicacion);
    contenedorFoto.append(ubicacion);

    const nombre = document.createElement("h4");
    nombre.textContent = `${anuncio.nombre}, ${anuncio.edad} años`;
    tarjeta.append(contenedorFoto, nombre);
    return tarjeta;
}

function mostrarAnunciosEnListados() {
    const listados = Array.from(document.querySelectorAll("[data-anuncios-creados]"));
    if (listados.length === 0) {
        return;
    }

    leerAnunciosGuardados().then((anuncios) => {
        const anunciosValidos = anuncios.filter((anuncio) => {
            if (!anuncioValido(anuncio)) {
                console.error("Se omitió un anuncio guardado con datos no válidos.");
                return false;
            }
            return true;
        });
        anunciosValidos.sort((a, b) => b.fechaCreacion - a.fechaCreacion);

        const tarjetas = document.createDocumentFragment();
        anunciosValidos.forEach((anuncio) => tarjetas.append(crearTarjetaAnuncio(anuncio)));
        listados.forEach((listado) => listado.prepend(tarjetas.cloneNode(true)));
    }).catch((error) => {
        console.error(error);
        const estado = document.querySelector(
            document.body.classList.contains("pagina-tablero")
                ? "#estado-anuncios-tablero"
                : "#estado-anuncios-explora"
        );
        if (estado) {
            mostrarEstado(estado, error.message, "error");
            estado.hidden = false;
        }
    });
}

function mostrarCategorias(contenedor, categorias) {
    contenedor.replaceChildren();
    categorias.forEach((categoria) => {
        const etiqueta = document.createElement("span");
        etiqueta.textContent = ETIQUETAS_CATEGORIAS[categoria];
        contenedor.append(etiqueta);
    });
}

function mostrarAnuncioEnPerfil() {
    const idAnuncio = new URLSearchParams(window.location.search).get("anuncio");
    if (!idAnuncio) {
        return;
    }

    const estado = document.querySelector("#estado-perfil-anuncio");
    const detalle = document.querySelector("#detalle-perfil-anuncio");

    leerAnuncioGuardado(idAnuncio).then((anuncio) => {
        if (!anuncioValido(anuncio)) {
            throw new Error("No se encontró el anuncio solicitado.");
        }

        const foto = document.querySelector("#foto-perfil-anuncio");
        foto.src = anuncio.fotos[0];
        foto.alt = `Foto de ${anuncio.nombre}`;
        document.querySelector("#ubicacion-perfil-anuncio").textContent = anuncio.ubicacion;
        document.querySelector("#nombre-perfil-anuncio").textContent =
            `${anuncio.nombre}, ${anuncio.edad} años`;

        const titulo = document.querySelector("#titulo-perfil-anuncio");
        titulo.textContent = anuncio.titulo;
        titulo.hidden = false;

        document.querySelector("#descripcion-perfil-anuncio").textContent =
            anuncio.descripcion || "Este anuncio no incluye una descripción.";
        mostrarCategorias(document.querySelector("#ofrezco-perfil-anuncio"), anuncio.ofrezco);
        mostrarCategorias(document.querySelector("#busco-perfil-anuncio"), anuncio.busco);

        const etiquetaAlojamiento = document.querySelector("#etiqueta-alojamiento-perfil-anuncio");
        etiquetaAlojamiento.hidden = false;
        const alojamiento = document.querySelector("#alojamiento-perfil-anuncio");
        const valorAlojamiento = document.createElement("span");
        valorAlojamiento.textContent = ETIQUETAS_ALOJAMIENTO[anuncio.alojamiento];
        alojamiento.replaceChildren(valorAlojamiento);
        alojamiento.hidden = false;

        const galeria = document.querySelector("#galeria-fotos-anuncio");
        const fotosAdicionales = anuncio.fotos.slice(1);
        fotosAdicionales.forEach((fotoAdicional, indice) => {
            const miniatura = document.createElement("img");
            miniatura.src = fotoAdicional;
            miniatura.alt = `Foto ${indice + 2} de ${anuncio.nombre}`;
            galeria.append(miniatura);
        });
        galeria.hidden = fotosAdicionales.length === 0;
    }).catch((error) => {
        console.error(error);
        detalle.hidden = true;
        mostrarEstado(estado, error.message, "error");
        estado.hidden = false;
    });
}

mostrarAnunciosEnListados();
mostrarAnuncioEnPerfil();

const formularioAnuncio = document.querySelector("#publicar-anuncio");

if (formularioAnuncio) {
    const estado = document.querySelector("#estado-publicar-anuncio");
    const selectorFotos = document.querySelector("#fotos-anuncio");
    const previsualizacion = document.querySelector("#previsualizacion-fotos");
    const botonPublicar = formularioAnuncio.querySelector('button[type="submit"]');
    const urlsPrevisualizacionFotos = [];

    [
        ["ofrezco", "#boton-ofrezco"],
        ["busco", "#boton-busco"]
    ].forEach(([nombreCampo, selectorBoton]) => {
        const boton = document.querySelector(selectorBoton);
        formularioAnuncio.querySelectorAll(`input[name="${nombreCampo}"]`).forEach((opcion) => {
            opcion.addEventListener("change", () => {
                const seleccionadas = formularioAnuncio.querySelectorAll(
                    `input[name="${nombreCampo}"]:checked`
                ).length;
                boton.textContent = seleccionadas === 0
                    ? "Categorías"
                    : `${seleccionadas} ${seleccionadas === 1
                        ? "categoría seleccionada"
                        : "categorías seleccionadas"}`;
            });
        });
    });

    selectorFotos.addEventListener("change", () => {
        urlsPrevisualizacionFotos.forEach((url) => {
            URL.revokeObjectURL(url);
            urlsFotosTemporales.delete(url);
        });
        urlsPrevisualizacionFotos.length = 0;
        previsualizacion.replaceChildren();
        Array.from(selectorFotos.files).forEach((foto) => {
            const miniatura = document.createElement("img");
            miniatura.src = crearUrlFoto(foto);
            urlsPrevisualizacionFotos.push(miniatura.src);
            miniatura.alt = `Vista previa: ${foto.name}`;
            previsualizacion.append(miniatura);
        });
    });

    formularioAnuncio.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        if (!formularioAnuncio.reportValidity()) {
            return;
        }

        const titulo = formularioAnuncio.elements.titulo.value.trim();
        const nombre = formularioAnuncio.elements.nombre.value.trim();
        const ubicacion = formularioAnuncio.elements.ubicacion.value.trim();
        const categoriasOfrecidas = Array.from(
            formularioAnuncio.querySelectorAll('input[name="ofrezco"]:checked'),
            (opcion) => opcion.value
        );
        const categoriasBuscadas = Array.from(
            formularioAnuncio.querySelectorAll('input[name="busco"]:checked'),
            (opcion) => opcion.value
        );
        const alojamiento = formularioAnuncio.querySelector('input[name="alojamiento"]:checked');
        const fotos = Array.from(selectorFotos.files);

        if (!titulo || !nombre || !ubicacion) {
            mostrarEstado(estado, "Completa el título, tu nombre y la ubicación.", "error");
            return;
        }
        if (categoriasOfrecidas.length === 0) {
            mostrarEstado(estado, "Selecciona al menos una categoría en «Ofrezco».", "error");
            document.querySelector("#boton-ofrezco").focus();
            return;
        }
        if (categoriasBuscadas.length === 0) {
            mostrarEstado(estado, "Selecciona al menos una categoría en «Busco».", "error");
            document.querySelector("#boton-busco").focus();
            return;
        }
        if (!alojamiento || fotos.length === 0 || fotos.some((foto) => !foto.type.startsWith("image/"))) {
            mostrarEstado(estado, "Selecciona una opción de alojamiento y fotos válidas.", "error");
            return;
        }

        botonPublicar.disabled = true;
        mostrarEstado(estado, "Guardando y publicando el anuncio…", "cargando");

        const formData = new FormData();
        formData.append("titulo", titulo);
        formData.append("nombre", nombre);
        formData.append("edad", String(Number(formularioAnuncio.elements.edad.value)));
        formData.append("ubicacion", ubicacion);
        formData.append("descripcion", formularioAnuncio.elements.descripcion.value.trim());
        formData.append("alojamiento", alojamiento.value);
        categoriasOfrecidas.forEach((categoria) => formData.append("ofrezco", categoria));
        categoriasBuscadas.forEach((categoria) => formData.append("busco", categoria));
        fotos.forEach((foto) => formData.append("fotos", foto));

        try {
            await guardarAnuncio(formData);
            mostrarEstado(estado, "Anuncio publicado. Ya aparece en tu tablero y en Explora.", "exito");
            window.setTimeout(() => window.location.assign("tablero.html"), 700);
        } catch (error) {
            console.error(error);
            mostrarEstado(estado, error.message, "error");
            botonPublicar.disabled = false;
        }
    });
}

function normalizarUsuario(usuario) {
    return usuario.trim().toLowerCase();
}

if (formularioInicioSesion) {
    const estado = document.querySelector("#estado-inicio-sesion");
    const continuarExplora = document.querySelector("#continuar-explora");

    formularioInicioSesion.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        continuarExplora.hidden = true;

        if (!formularioInicioSesion.reportValidity()) {
            return;
        }

        const usuario = normalizarUsuario(formularioInicioSesion.elements.usuario.value);
        const contrasena = formularioInicioSesion.elements.contrasena.value;

        try {
            const respuesta = await fetch("/api/usuarios/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ usuario, contrasena })
            });
            const datos = await respuesta.json().catch(() => null);

            if (!respuesta.ok) {
                mostrarEstado(estado, (datos && datos.error) || "Usuario o contraseña incorrecto", "error");
                return;
            }

            mostrarEstado(estado, "Inicio de sesión correcto.", "exito");
            continuarExplora.hidden = false;
        } catch (error) {
            mostrarEstado(
                estado,
                error instanceof Error ? error.message : "No se pudo iniciar sesión.",
                "error"
            );
        }
    });
}

if (formularioCrearCuenta) {
    const estado = document.querySelector("#estado-crear-cuenta");
    const enlaceInicioSesion = document.querySelector("#enlace-inicio-sesion");

    formularioCrearCuenta.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        if (!formularioCrearCuenta.reportValidity()) {
            return;
        }

        const usuario = normalizarUsuario(formularioCrearCuenta.elements.usuario.value);
        const contrasena = formularioCrearCuenta.elements.contrasena.value;
        const confirmacion = formularioCrearCuenta.elements["confirmar-contrasena"].value;

        if (contrasena !== confirmacion) {
            mostrarEstado(estado, "Las contraseñas no coinciden.", "error");
            return;
        }

        try {
            const respuesta = await fetch("/api/usuarios/registro", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ usuario, contrasena })
            });
            const datos = await respuesta.json().catch(() => null);

            if (!respuesta.ok) {
                mostrarEstado(estado, (datos && datos.error) || "No se pudo crear la cuenta.", "error");
                return;
            }

            mostrarEstado(estado, "Cuenta creada. Vamos al formulario de registro.", "exito");
            enlaceInicioSesion.hidden = false;
            window.setTimeout(() => {
                window.location.assign("registro.html");
            }, 1200);
        } catch (error) {
            mostrarEstado(
                estado,
                error instanceof Error ? error.message : "No se pudo crear la cuenta.",
                "error"
            );
        }
    });
}

/* ==========================================================================
   FIN DEL BLOQUE MODIFICADO
   ========================================================================== */