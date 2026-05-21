/**
 * ============================================================
 *  app.js — Módulo 3: JavaScript Fundamentals en acción
 *  Proyecto: StockPro – Gestión de Inventario
 * ============================================================
 *
 *  Este archivo integra TODOS los conceptos del Módulo 3:
 *   TASK 1 → Estructura, comentarios y enlace de archivos
 *   TASK 2 → Captura e interacción con el usuario (DOM + validación)
 *   TASK 3 → Manipulación dinámica del DOM (createElement, appendChild…)
 *   TASK 4 → Persistencia con Local Storage
 *   TASK 5 → Fetch API – operaciones CRUD (GET, POST, PUT, DELETE)
 *   TASK 6 → Validaciones cruzadas y pruebas finales
 *
 *  Nomenclatura: camelCase para variables y funciones.
 *  Estilo ES6+:  let / const, arrow functions, template literals,
 *                async/await, destructuring.
 * ============================================================
 */

"use strict";

/* ────────────────────────────────────────────────────────────
   TASK 1 · Constantes y estructuras de datos globales
   ──────────────────────────────────────────────────────────── */

/** URL base del servidor JSON Server (local) */
const API_BASE_URL = "http://localhost:3000/productos";

/** Clave usada para guardar los productos en Local Storage */
const STORAGE_KEY = "stockpro_api_productos";

/**
 * Array global que actúa como estado en memoria de la aplicación.
 * @type {Array<Object>}
 */
let productosEnMemoria = [];

/**
 * Set de IDs sincronizados con la API (estructura Set de ES6).
 * Permite detectar duplicados rápidamente.
 * @type {Set<string>}
 */
const idsSincronizados = new Set();

/**
 * Map para llevar un registro de errores por producto (clave: id, valor: mensaje).
 * @type {Map<string, string>}
 */
const mapaErrores = new Map();


/* ────────────────────────────────────────────────────────────
   TASK 2 · Captura e interacción con el usuario
   ──────────────────────────────────────────────────────────── */

/**
 * Valida los campos de un objeto producto antes de enviarlo.
 * Muestra mensajes de error en el DOM o limpia los errores previos.
 *
 * @param {Object} datos - Objeto con { nombre, precio, stock, categoria }
 * @returns {boolean} true si los datos son válidos, false si hay errores
 */
const validarProducto = (datos) => {
  const errores = [];

  // El nombre no puede estar vacío ni tener menos de 2 caracteres
  if (!datos.nombre || datos.nombre.trim().length < 2) {
    errores.push("El nombre debe tener al menos 2 caracteres.");
  }

  // El precio debe ser un número positivo
  if (isNaN(datos.precio) || datos.precio < 0) {
    errores.push("El precio debe ser un número mayor o igual a 0.");
  }

  // El stock debe ser un entero no negativo
  if (!Number.isInteger(datos.stock) || datos.stock < 0) {
    errores.push("El stock debe ser un número entero mayor o igual a 0.");
  }

  // Mostrar errores en el DOM si existen
  mostrarMensajeDom(
    errores.length ? errores.join(" ") : null,
    errores.length ? "error" : "success"
  );

  return errores.length === 0;
};

/**
 * Muestra un mensaje dinámico de éxito o error en el panel de la API.
 * Cumple TASK 2: mensajes dinámicos en el DOM.
 *
 * @param {string|null} mensaje - Texto a mostrar. null limpia el mensaje.
 * @param {"success"|"error"|"info"} tipo - Tipo de alerta visual.
 */
const mostrarMensajeDom = (mensaje, tipo = "info") => {
  const contenedor = document.getElementById("apiMessage");
  if (!contenedor) return;

  if (!mensaje) {
    contenedor.textContent = "";
    contenedor.className = "api-message";
    return;
  }

  contenedor.textContent = mensaje;
  contenedor.className = `api-message api-message--${tipo}`;

  // Auto-limpiar después de 4 segundos
  setTimeout(() => mostrarMensajeDom(null), 4000);
};


/* ────────────────────────────────────────────────────────────
   TASK 3 · Manipulación dinámica del DOM
   ──────────────────────────────────────────────────────────── */

/**
 * Crea y agrega un elemento <li> a la lista de sincronización del DOM.
 * Usa createElement y appendChild (TASK 3).
 *
 * @param {Object} producto - Producto a renderizar en la lista
 */
const agregarItemListaDom = (producto) => {
  const lista = document.getElementById("apiProductList");
  if (!lista) return;

  // Crear elemento <li> dinámicamente
  const item = document.createElement("li");
  item.id = `api-item-${producto.id}`;
  item.className = "api-list-item";

  // Crear el texto del producto
  const texto = document.createElement("span");
  texto.textContent = `[${producto.id}] ${producto.nombre} — $${producto.precio.toLocaleString("es-CO")} · Stock: ${producto.stock}`;

  // Crear botón Eliminar (TASK 3)
  const btnEliminar = document.createElement("button");
  btnEliminar.textContent = "Eliminar API";
  btnEliminar.className = "api-btn-del";
  btnEliminar.dataset.id = producto.id;

  // Crear botón Actualizar
  const btnActualizar = document.createElement("button");
  btnActualizar.textContent = "Actualizar API";
  btnActualizar.className = "api-btn-put";
  btnActualizar.dataset.id = producto.id;

  // Ensamblar el elemento con appendChild
  item.appendChild(texto);
  item.appendChild(btnActualizar);
  item.appendChild(btnEliminar);

  // Agregar al DOM
  lista.appendChild(item);

  // Registrar el ID en el Set de sincronizados
  idsSincronizados.add(String(producto.id));

  // Eventos de los botones inline
  btnEliminar.addEventListener("click", () => eliminarDeApi(producto.id));
  btnActualizar.addEventListener("click", () => actualizarEnApi(producto.id));
};

/**
 * Elimina un elemento <li> del DOM por ID de producto.
 * Usa removeChild (TASK 3).
 *
 * @param {string|number} id - ID del producto a remover del DOM
 */
const quitarItemListaDom = (id) => {
  const lista = document.getElementById("apiProductList");
  const item = document.getElementById(`api-item-${id}`);
  if (lista && item) {
    lista.removeChild(item);   // removeChild explícito (TASK 3)
    idsSincronizados.delete(String(id));
  }
};

/**
 * Renderiza toda la lista de productos de la API en el DOM.
 * Limpia primero el contenido previo y construye desde cero.
 *
 * @param {Array<Object>} productos - Lista de productos obtenidos de la API
 */
const renderizarListaApi = (productos) => {
  const lista = document.getElementById("apiProductList");
  if (!lista) return;

  // Limpiar la lista antes de re-renderizar
  lista.innerHTML = "";
  idsSincronizados.clear();

  if (!productos.length) {
    const vacio = document.createElement("li");
    vacio.className = "api-list-empty";
    vacio.textContent = "No hay productos en el servidor. Sincroniza para enviar datos.";
    lista.appendChild(vacio);
    return;
  }

  // Agregar cada producto al DOM
  productos.forEach(agregarItemListaDom);
};


/* ────────────────────────────────────────────────────────────
   TASK 4 · Persistencia con Local Storage
   ──────────────────────────────────────────────────────────── */

/**
 * Guarda el estado actual de la memoria en Local Storage.
 * Cumple TASK 4: localStorage.setItem con JSON.stringify.
 */
const guardarEnStorage = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(productosEnMemoria));
  console.log(
    "%c[Storage] Guardado en LocalStorage:",
    "color:#f5c518;font-weight:bold",
    productosEnMemoria.length,
    "productos"
  );
};

/**
 * Recupera los productos guardados en Local Storage.
 * Cumple TASK 4: localStorage.getItem con JSON.parse.
 *
 * @returns {Array<Object>} Array de productos (vacío si no hay datos)
 */
const cargarDeStorage = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    console.log("%c[Storage] No hay datos previos en LocalStorage", "color:#7a7a8a");
    return [];
  }
  const datos = JSON.parse(raw);
  console.log(
    `%c[Storage] Recuperados ${datos.length} productos de LocalStorage`,
    "color:#f5c518;font-weight:bold"
  );
  return datos;
};

/**
 * Limpia los datos de sincronización del Local Storage.
 */
const limpiarStorage = () => {
  localStorage.removeItem(STORAGE_KEY);
  productosEnMemoria = [];
  console.log("%c[Storage] LocalStorage limpiado", "color:#e05252");
};


/* ────────────────────────────────────────────────────────────
   TASK 5 · Fetch API – Operaciones CRUD
   ──────────────────────────────────────────────────────────── */

/**
 * GET – Obtiene todos los productos del servidor.
 * Usa async/await y try…catch (TASK 5).
 *
 * @returns {Promise<Array<Object>>} Lista de productos del servidor
 */
const obtenerProductosDeApi = async () => {
  try {
    console.log("%c[API] GET →", "color:#4fc3f7", API_BASE_URL);
    const respuesta = await fetch(API_BASE_URL);

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status}: ${respuesta.statusText}`);
    }

    const productos = await respuesta.json();
    console.log("%c[API] GET ✓ Recibidos:", "color:#81c784", productos.length, "productos", productos);

    return productos;
  } catch (error) {
    // Manejo de errores: mostrar en DOM y consola
    const mensaje = `GET fallido: ${error.message}. ¿Está corriendo json-server?`;
    console.error("%c[API] GET ✗", "color:#e05252", error.message);
    mostrarMensajeDom(mensaje, "error");
    mapaErrores.set("GET", error.message);
    return [];
  }
};

/**
 * POST – Envía un nuevo producto al servidor.
 * Usa async/await y try…catch (TASK 5).
 *
 * @param {Object} producto - Producto a crear (sin ID, el servidor lo asigna)
 * @returns {Promise<Object|null>} Producto creado con ID asignado por el servidor
 */
const crearProductoEnApi = async (producto) => {
  // Validar antes de enviar (TASK 2 + TASK 5)
  if (!validarProducto(producto)) return null;

  try {
    console.log("%c[API] POST →", "color:#4fc3f7", API_BASE_URL, producto);

    const respuesta = await fetch(API_BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(producto),
    });

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status}: ${respuesta.statusText}`);
    }

    const creado = await respuesta.json();
    console.log("%c[API] POST ✓ Creado:", "color:#81c784", creado);

    // Actualizar estado en memoria y guardar en LocalStorage (TASK 4)
    productosEnMemoria.push(creado);
    guardarEnStorage();

    // Agregar al DOM dinámicamente (TASK 3)
    agregarItemListaDom(creado);

    mostrarMensajeDom(`✓ "${creado.nombre}" enviado al servidor con ID ${creado.id}`, "success");
    return creado;
  } catch (error) {
    console.error("%c[API] POST ✗", "color:#e05252", error.message);
    mostrarMensajeDom(`POST fallido: ${error.message}`, "error");
    mapaErrores.set("POST", error.message);
    return null;
  }
};

/**
 * PUT – Actualiza un producto existente en el servidor.
 * Usa async/await y try…catch (TASK 5).
 *
 * @param {string|number} id - ID del producto a actualizar
 * @returns {Promise<Object|null>} Producto actualizado
 */
const actualizarEnApi = async (id) => {
  // Buscar el producto en el estado local
  const producto = productosEnMemoria.find((p) => String(p.id) === String(id));
  if (!producto) {
    mostrarMensajeDom(`No se encontró el producto con ID ${id} en memoria`, "error");
    return null;
  }

  // Simular una modificación de stock para demostrar PUT
  const productoActualizado = {
    ...producto,
    stock: producto.stock + 1,
    _ultimaSync: new Date().toISOString(),
  };

  try {
    console.log("%c[API] PUT →", "color:#4fc3f7", `${API_BASE_URL}/${id}`, productoActualizado);

    const respuesta = await fetch(`${API_BASE_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(productoActualizado),
    });

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status}: ${respuesta.statusText}`);
    }

    const actualizado = await respuesta.json();
    console.log("%c[API] PUT ✓ Actualizado:", "color:#81c784", actualizado);

    // Actualizar el estado en memoria y persistir (TASK 4)
    const index = productosEnMemoria.findIndex((p) => String(p.id) === String(id));
    if (index !== -1) productosEnMemoria[index] = actualizado;
    guardarEnStorage();

    mostrarMensajeDom(`✓ "${actualizado.nombre}" actualizado en servidor (stock: ${actualizado.stock})`, "success");
    return actualizado;
  } catch (error) {
    console.error("%c[API] PUT ✗", "color:#e05252", error.message);
    mostrarMensajeDom(`PUT fallido: ${error.message}`, "error");
    mapaErrores.set("PUT", error.message);
    return null;
  }
};

/**
 * DELETE – Elimina un producto del servidor por ID.
 * Usa async/await y try…catch (TASK 5).
 *
 * @param {string|number} id - ID del producto a eliminar
 * @returns {Promise<boolean>} true si la eliminación fue exitosa
 */
const eliminarDeApi = async (id) => {
  try {
    console.log("%c[API] DELETE →", "color:#4fc3f7", `${API_BASE_URL}/${id}`);

    const respuesta = await fetch(`${API_BASE_URL}/${id}`, {
      method: "DELETE",
    });

    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status}: ${respuesta.statusText}`);
    }

    console.log("%c[API] DELETE ✓ Eliminado ID:", "color:#81c784", id);

    // Quitar del estado en memoria y persistir (TASK 4)
    productosEnMemoria = productosEnMemoria.filter((p) => String(p.id) !== String(id));
    guardarEnStorage();

    // Quitar del DOM (TASK 3 – removeChild)
    quitarItemListaDom(id);

    mostrarMensajeDom(`✓ Producto ID ${id} eliminado del servidor`, "success");
    return true;
  } catch (error) {
    console.error("%c[API] DELETE ✗", "color:#e05252", error.message);
    mostrarMensajeDom(`DELETE fallido: ${error.message}`, "error");
    mapaErrores.set("DELETE", error.message);
    return false;
  }
};


/* ────────────────────────────────────────────────────────────
   TASK 5 · Sincronización masiva (POST de todos los productos)
   ──────────────────────────────────────────────────────────── */

/**
 * Sincroniza todos los productos del inventario local con el servidor.
 * Primero hace GET para obtener el estado actual, luego POST de los
 * que aún no están en el servidor.
 *
 * Muestra el progreso en el DOM (TASK 2 + TASK 5).
 */
const sincronizarConApi = async () => {
  const btnSync = document.getElementById("btnSyncApi");
  if (btnSync) {
    btnSync.disabled = true;
    btnSync.textContent = "Sincronizando…";
  }

  mostrarMensajeDom("Conectando con el servidor…", "info");

  try {
    // 1. GET – obtener productos actuales del servidor
    const productosServidor = await obtenerProductosDeApi();

    // Usar un Set para identificar nombres ya en el servidor
    const nombresEnServidor = new Set(productosServidor.map((p) => p.nombre));

    // 2. Obtener los productos del inventario principal (LocalStorage)
    const rawPrincipal = localStorage.getItem("stockpro_productos");
    const inventarioLocal = rawPrincipal ? JSON.parse(rawPrincipal) : [];

    if (!inventarioLocal.length) {
      mostrarMensajeDom("No hay productos en el inventario local para sincronizar.", "info");
      renderizarListaApi(productosServidor);
      return;
    }

    // 3. POST – enviar solo los productos que no están en el servidor
    const aNuevo = inventarioLocal.filter((p) => !nombresEnServidor.has(p.nombre));
    let enviados = 0;

    for (const producto of aNuevo) {
      // Preparar el objeto limpio para POST
      const payload = {
        nombre: producto.nombre,
        precio: producto.precio,
        stock: producto.stock,
        categoria: producto.categoria,
        fecha: producto.fecha,
      };
      const resultado = await crearProductoEnApi(payload);
      if (resultado) enviados++;
    }

    // 4. GET final para reflejar el estado actualizado
    const productosFinales = await obtenerProductosDeApi();
    productosEnMemoria = productosFinales;
    guardarEnStorage();

    // 5. Renderizar la lista actualizada en el DOM (TASK 3)
    renderizarListaApi(productosFinales);

    const mensaje = enviados > 0
      ? `✓ Sincronización completa: ${enviados} producto(s) enviados al servidor.`
      : `✓ Todo ya estaba sincronizado. ${productosFinales.length} productos en servidor.`;
    mostrarMensajeDom(mensaje, "success");

  } catch (error) {
    console.error("%c[Sync] Error general:", "color:#e05252", error);
    mostrarMensajeDom(`Error de sincronización: ${error.message}`, "error");
  } finally {
    if (btnSync) {
      btnSync.disabled = false;
      btnSync.textContent = " Sincronizar con API";
    }
  }
};


/* ────────────────────────────────────────────────────────────
   TASK 5 · Cargar productos del servidor (GET)
   ──────────────────────────────────────────────────────────── */

/**
 * Ejecuta un GET a la API y renderiza los resultados en el panel.
 * Botón "Cargar del servidor".
 */
const cargarDesdeApi = async () => {
  mostrarMensajeDom("Obteniendo datos del servidor…", "info");
  const productos = await obtenerProductosDeApi();

  if (productos.length) {
    productosEnMemoria = productos;
    guardarEnStorage();
    renderizarListaApi(productos);
    mostrarMensajeDom(`✓ ${productos.length} productos cargados del servidor`, "success");
  } else {
    renderizarListaApi([]);
  }
};


/* ────────────────────────────────────────────────────────────
   TASK 6 · Inicialización y enlace de eventos
   ──────────────────────────────────────────────────────────── */

/**
 * Inicializa el módulo de Fetch API:
 * 1. Recupera datos previos de Local Storage
 * 2. Inyecta el panel HTML de la API en el DOM
 * 3. Enlaza todos los eventos de los botones del panel
 *
 * Cumple TASK 1 (archivos enlazados) y TASK 6 (validaciones finales).
 */
const inicializarModuloApi = () => {
  // Recuperar estado previo de Local Storage (TASK 4)
  const guardados = cargarDeStorage();
  if (guardados.length) {
    productosEnMemoria = guardados;
  }

  // Inyectar el panel de la API en el DOM si no existe aún
  const contenedor = document.querySelector(".wrapper");
  if (!contenedor || document.getElementById("apiPanel")) return;

  const panel = document.createElement("section");
  panel.id = "apiPanel";
  panel.innerHTML = `
    <div class="api-panel">
      <div class="api-panel-header">
        <h2 class="api-panel-title"> Fetch API · JSON Server</h2>
        <div class="api-panel-badges">
          <span class="api-badge get">GET</span>
          <span class="api-badge post">POST</span>
          <span class="api-badge put">PUT</span>
          <span class="api-badge del">DELETE</span>
        </div>
      </div>

      <p class="api-panel-desc">
        Sincroniza el inventario con <code>json-server</code> corriendo en
        <code>http://localhost:3000/productos</code>. Ejecuta
        <kbd>npx json-server db.json</kbd> antes de sincronizar.
      </p>

      <div class="api-actions">
        <button id="btnSyncApi" class="api-btn api-btn--primary">
           Sincronizar con API
        </button>
        <button id="btnGetApi" class="api-btn api-btn--secondary">
           Cargar del servidor
        </button>
        <button id="btnClearStorage" class="api-btn api-btn--danger">
          🗑 Limpiar caché
        </button>
      </div>

      <p id="apiMessage" class="api-message"></p>

      <div class="api-list-wrap">
        <h3 class="api-list-title">Productos en el servidor</h3>
        <ul id="apiProductList" class="api-product-list">
          <li class="api-list-empty">
            Presiona "Cargar del servidor" o "Sincronizar" para ver los datos.
          </li>
        </ul>
      </div>
    </div>
  `;

  contenedor.appendChild(panel);

  // Enlazar eventos (TASK 1 – archivos correctamente enlazados)
  document.getElementById("btnSyncApi").addEventListener("click", sincronizarConApi);
  document.getElementById("btnGetApi").addEventListener("click", cargarDesdeApi);
  document.getElementById("btnClearStorage").addEventListener("click", () => {
    limpiarStorage();
    renderizarListaApi([]);
    mostrarMensajeDom("Caché local limpiado. Los datos del servidor siguen intactos.", "info");
  });

  console.log(
    "%c[App.js] Módulo Fetch API inicializado correctamente ✓",
    "color:#81c784;font-weight:bold"
  );
  console.log(
    "%c[App.js] Estructuras de datos activas: Array (productosEnMemoria), Set (idsSincronizados), Map (mapaErrores)",
    "color:#7a7a8a"
  );
};

/* ────────────────────────────────────────────────────────────
   TASK 6 · Punto de entrada principal
   ──────────────────────────────────────────────────────────── */

/**
 * Espera a que el DOM esté completamente cargado antes de inicializar.
 * Esto garantiza que todos los elementos existan antes de manipularlos.
 */
document.addEventListener("DOMContentLoaded", inicializarModuloApi);
