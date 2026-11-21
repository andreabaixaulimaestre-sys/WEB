/* ===== REWOVEN - usuarios.js (usuarios y pedidos simulados con localStorage) ===== */
const CLAVE_USUARIOS = "rewoven-usuarios";
const CLAVE_ACTUAL   = "usuarioActual";
const CLAVE_PEDIDOS  = "rewoven-pedidos";

/* ---------- Utilidades ---------- */
function leer(clave, porDefecto) {
    try {
        const v = JSON.parse(localStorage.getItem(clave));
        return v === null ? porDefecto : v;
    } catch (e) { return porDefecto; }
}
function escribir(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) {}
}
function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function formatoPrecio(n) {
    return "NT$ " + Number(n).toLocaleString("en-US");
}
/* Mensaje que sobrevive a una redirección */
function guardarMensaje(texto) { try { sessionStorage.setItem("mensaje", texto); } catch (e) {} }
function tomarMensaje() {
    try {
        const m = sessionStorage.getItem("mensaje");
        sessionStorage.removeItem("mensaje");
        return m;
    } catch (e) { return null; }
}

/* ---------- Usuarios ---------- */
function usuarioActual() {
    const nombre = localStorage.getItem(CLAVE_ACTUAL);
    if (!nombre) return null;
    return leer(CLAVE_USUARIOS, []).find(u => u.usuario === nombre) || null;
}

function requiereLogin() {
    const u = usuarioActual();
    if (!u) {
        window.location.href = "iniciarSesion.html";
        return null;
    }
    return u;
}

function registrarUsuario(datos) {
    const lista = leer(CLAVE_USUARIOS, []);
    if (lista.some(u => u.usuario.toLowerCase() === datos.usuario.toLowerCase()))
        return "That username is already taken.";
    if (lista.some(u => u.email.toLowerCase() === datos.email.toLowerCase()))
        return "That email is already registered.";
    lista.push(datos);
    escribir(CLAVE_USUARIOS, lista);
    return null; // sin error
}

function iniciarSesion(usuario, clave) {
    const u = leer(CLAVE_USUARIOS, []).find(x => x.usuario === usuario && x.clave === clave);
    if (!u) return false;
    localStorage.setItem(CLAVE_ACTUAL, u.usuario);
    return true;
}

function cerrarSesion() {
    localStorage.removeItem(CLAVE_ACTUAL);
}

function actualizarUsuario(cambios) {
    const actual = localStorage.getItem(CLAVE_ACTUAL);
    const lista = leer(CLAVE_USUARIOS, []);
    const i = lista.findIndex(u => u.usuario === actual);
    if (i < 0) return;
    lista[i] = Object.assign(lista[i], cambios);
    escribir(CLAVE_USUARIOS, lista);
}

/* ---------- Pedidos ---------- */
function crearPedido(carritoActual, envio) {
    const pedidos = leer(CLAVE_PEDIDOS, []);
    const id = pedidos.reduce((m, p) => Math.max(m, p.id), 0) + 1;
    const lineas = carritoActual.map(p => ({
        codigo: p.codigo, nombre: p.nombre, cantidad: p.cantidad, precio: p.precio
    }));
    const total = lineas.reduce((t, l) => t + l.precio * l.cantidad, 0);
    pedidos.push({
        id, usuario: localStorage.getItem(CLAVE_ACTUAL),
        fecha: new Date().toLocaleString("en-GB"),
        estado: "pending", lineas, total,
        direccion: envio.direccion, ciudad: envio.ciudad, cp: envio.cp,
        telefono: envio.telefono, metodoPago: envio.metodoPago
    });
    escribir(CLAVE_PEDIDOS, pedidos);
    return id;
}

function pedidosDeUsuario() {
    const actual = localStorage.getItem(CLAVE_ACTUAL);
    return leer(CLAVE_PEDIDOS, []).filter(p => p.usuario === actual).reverse();
}

function modificarPedido(id, funcion) {
    const pedidos = leer(CLAVE_PEDIDOS, []);
    const p = pedidos.find(x => x.id === id);
    if (p && p.estado === "pending") funcion(p);
    escribir(CLAVE_PEDIDOS, pedidos);
}

function cancelarPedido(id) {
    modificarPedido(id, p => { p.estado = "cancelled"; });
}

function cancelarLinea(id, codigo) {
    modificarPedido(id, p => {
        p.lineas = p.lineas.filter(l => l.codigo !== codigo);
        p.total = p.lineas.reduce((t, l) => t + l.precio * l.cantidad, 0);
        if (p.lineas.length === 0) p.estado = "cancelled";
    });
}

function cambiarDireccion(id, direccion, cp, ciudad) {
    modificarPedido(id, p => { p.direccion = direccion; p.cp = cp; p.ciudad = ciudad; });
}