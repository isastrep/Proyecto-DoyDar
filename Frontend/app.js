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

        const mostrarDiapositiva = (indice) => {
            diapositivaActual = (indice + diapositivas.length) % diapositivas.length;
            diapositivas.forEach((diapositiva, posicion) => {
                diapositiva.hidden = posicion !== diapositivaActual;
            });
            contador.textContent = `${diapositivaActual + 1} / ${diapositivas.length}`;
        };

        controles.hidden = false;
        botones.forEach((boton) => {
            boton.addEventListener("click", () => {
                mostrarDiapositiva(diapositivaActual + Number(boton.dataset.direccion));
            });
        });

        if (!reducirMovimiento.matches) {
            window.setInterval(() => {
                const estaEnfocado = carrusel.matches(":hover") || controles.matches(":hover") ||
                    carrusel.contains(document.activeElement) || controles.contains(document.activeElement);
                if (!document.hidden && !estaEnfocado) {
                    mostrarDiapositiva(diapositivaActual + 1);
                }
            }, 5000);
        }
    }
}

const formularioInicioSesion = document.querySelector("#formulario-inicio-sesion");
const formularioCrearCuenta = document.querySelector("#formulario-crear-cuenta");
const CLAVE_CUENTAS = "doydar-demo-accounts-v1";
const ITERACIONES_HASH = 210000;
const FORMATO_HEX_32_BYTES = /^[0-9a-f]{64}$/;

function mostrarEstado(elemento, texto, tipo) {
    elemento.dataset.estado = tipo;
    elemento.textContent = texto;
}

const NOMBRE_BD_ANUNCIOS = "doydar-demo-anuncios";
const ALMACEN_ANUNCIOS = "anuncios";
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

function abrirBaseDatosAnuncios() {
    return new Promise((resolve, reject) => {
        let solicitud;
        try {
            solicitud = window.indexedDB.open(NOMBRE_BD_ANUNCIOS, 1);
        } catch (error) {
            reject(new Error("Este navegador no permite guardar anuncios."));
            return;
        }

        solicitud.onupgradeneeded = () => {
            const baseDatos = solicitud.result;
            if (!baseDatos.objectStoreNames.contains(ALMACEN_ANUNCIOS)) {
                baseDatos.createObjectStore(ALMACEN_ANUNCIOS, { keyPath: "id" });
            }
        };
        solicitud.onsuccess = () => resolve(solicitud.result);
        solicitud.onerror = () => reject(new Error("No se pudo abrir el almacenamiento de anuncios."));
    });
}

function operarEnAnuncios(modo, crearSolicitud, mensajeError) {
    return abrirBaseDatosAnuncios().then((baseDatos) => new Promise((resolve, reject) => {
        let transaccion;
        let solicitud;
        let resultado;
        let finalizado = false;

        const finalizar = (error) => {
            if (finalizado) {
                return;
            }
            finalizado = true;
            baseDatos.close();
            if (error) {
                reject(new Error(mensajeError));
            } else {
                resolve(resultado);
            }
        };

        try {
            transaccion = baseDatos.transaction(ALMACEN_ANUNCIOS, modo);
            solicitud = crearSolicitud(transaccion.objectStore(ALMACEN_ANUNCIOS));
            solicitud.onsuccess = () => {
                resultado = solicitud.result;
            };
            solicitud.onerror = () => finalizar(solicitud.error);
            transaccion.oncomplete = () => finalizar();
            transaccion.onabort = () => finalizar(transaccion.error);
        } catch (error) {
            finalizar(error);
        }
    }));
}

function leerAnunciosGuardados() {
    return operarEnAnuncios(
        "readonly",
        (almacen) => almacen.getAll(),
        "No se pudieron cargar los anuncios guardados en este navegador."
    );
}

function leerAnuncioGuardado(id) {
    return operarEnAnuncios(
        "readonly",
        (almacen) => almacen.get(id),
        "No se pudo cargar este anuncio."
    );
}

function guardarAnuncio(anuncio) {
    return operarEnAnuncios(
        "readwrite",
        (almacen) => almacen.add(anuncio),
        "No se pudo guardar el anuncio. Comprueba el espacio disponible e inténtalo de nuevo."
    );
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
        anuncio.fotos.every((foto) => foto instanceof Blob) &&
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
    foto.src = crearUrlFoto(anuncio.fotos[0]);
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
        foto.src = crearUrlFoto(anuncio.fotos[0]);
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
            miniatura.src = crearUrlFoto(fotoAdicional);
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
        if (!alojamiento || fotos.some((foto) => !foto.type.startsWith("image/"))) {
            mostrarEstado(estado, "Selecciona una opción de alojamiento y fotos válidas.", "error");
            return;
        }

        botonPublicar.disabled = true;
        mostrarEstado(estado, "Guardando y publicando el anuncio…", "cargando");

        const anuncio = {
            id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
            titulo,
            nombre,
            edad: Number(formularioAnuncio.elements.edad.value),
            ubicacion,
            descripcion: formularioAnuncio.elements.descripcion.value.trim(),
            fotos,
            ofrezco: categoriasOfrecidas,
            busco: categoriasBuscadas,
            alojamiento: alojamiento.value,
            fechaCreacion: Date.now()
        };

        try {
            await guardarAnuncio(anuncio);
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

function bytesAHex(bytes) {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexABytes(hex) {
    if (!FORMATO_HEX_32_BYTES.test(hex)) {
        throw new Error("Los datos guardados de esta cuenta no son válidos.");
    }

    return Uint8Array.from(hex.match(/.{2}/g), (byte) => parseInt(byte, 16));
}

async function derivarVerificador(contrasena, salt) {
    if (!crypto.subtle) {
        throw new Error("Este navegador no permite proteger las contraseñas de forma local.");
    }

    const material = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(contrasena),
        "PBKDF2",
        false,
        ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", salt, iterations: ITERACIONES_HASH, hash: "SHA-256" },
        material,
        256
    );

    return bytesAHex(new Uint8Array(bits));
}

function leerCuentas() {
    let contenido;
    try {
        contenido = localStorage.getItem(CLAVE_CUENTAS);
    } catch (error) {
        throw new Error("El navegador no permite acceder al almacenamiento local.");
    }

    if (contenido === null) {
        return {};
    }

    let cuentas;
    try {
        cuentas = JSON.parse(contenido);
    } catch (error) {
        throw new Error("No se pudieron leer las cuentas guardadas en este navegador.");
    }

    if (!cuentas || typeof cuentas !== "object" || Array.isArray(cuentas)) {
        throw new Error("Los datos de las cuentas guardadas no tienen un formato válido.");
    }

    const cuentasSeguras = Object.create(null);
    Object.keys(cuentas).forEach((usuario) => {
        cuentasSeguras[usuario] = cuentas[usuario];
    });
    return cuentasSeguras;
}

function guardarCuentas(cuentas) {
    try {
        localStorage.setItem(CLAVE_CUENTAS, JSON.stringify(cuentas));
    } catch (error) {
        throw new Error("No se pudo guardar la cuenta en el almacenamiento de este navegador.");
    }
}

function verificarCoincidencia(a, b) {
    if (a.length !== b.length) {
        return false;
    }

    let diferencia = 0;
    for (let indice = 0; indice < a.length; indice += 1) {
        diferencia |= a.charCodeAt(indice) ^ b.charCodeAt(indice);
    }
    return diferencia === 0;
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
            const cuentas = leerCuentas();
            if (!Object.prototype.hasOwnProperty.call(cuentas, usuario)) {
                mostrarEstado(estado, "Usuario o contraseña incorrecto", "error");
                return;
            }

            const cuenta = cuentas[usuario];
            if (!cuenta || typeof cuenta.salt !== "string" || typeof cuenta.verificador !== "string") {
                throw new Error("Los datos guardados de esta cuenta no son válidos.");
            }

            const verificador = await derivarVerificador(contrasena, hexABytes(cuenta.salt));
            if (!verificarCoincidencia(verificador, cuenta.verificador)) {
                mostrarEstado(estado, "Usuario o contraseña incorrecto", "error");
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
            const cuentas = leerCuentas();
            if (Object.prototype.hasOwnProperty.call(cuentas, usuario)) {
                mostrarEstado(estado, "Ese usuario ya existe.", "error");
                return;
            }

            const salt = crypto.getRandomValues(new Uint8Array(32));
            cuentas[usuario] = {
                salt: bytesAHex(salt),
                verificador: await derivarVerificador(contrasena, salt)
            };
            guardarCuentas(cuentas);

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
