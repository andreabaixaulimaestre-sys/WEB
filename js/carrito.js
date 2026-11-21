/* ===== REWOVEN - carrito.js ===== */
const CLAVE_CARRITO = "rewoven-carrito";
var carrito = null;

function cargarCarrito() {
    if (carrito === null) {
        try { carrito = JSON.parse(localStorage.getItem(CLAVE_CARRITO)); } catch (e) { carrito = null; }
        if (!Array.isArray(carrito)) carrito = [];
    }
}

function guardarCarrito() {
    try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito)); } catch (e) {}
}

/* Pequeño aviso en pantalla (sustituye a alert) */
function avisoCarrito(texto) {
    let div = document.createElement("div");
    div.textContent = texto;
    div.style.cssText = "position:fixed;bottom:24px;right:24px;z-index:2000;background:#3A5A40;color:#F5F0E6;padding:14px 22px;box-shadow:0 4px 14px rgba(0,0,0,.2);font-size:1rem;";
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 2200);
}

/* Lee el catálogo: fuente única de nombre, precio, foto y stock */
function datosProductos() {
    return fetch("./data/productos.json", { cache: "no-store" })
        .then(r => r.json())
        .catch(() => []);
}

/* Actualiza lo que hay en el carrito con los datos actuales del JSON */
function sincronizarCarrito() {
    cargarCarrito();
    return datosProductos().then(lista => {
        carrito.forEach(item => {
            const p = lista.find(x => x.codigo === item.codigo);
            if (!p) return;
            item.nombre = p.nombre;
            item.descripcion = p.descripcion;
            item.imagen = p.imagen;
            item.precio = p.precio;
            item.existencias = p.existencias;
            if (item.cantidad > item.existencias) item.cantidad = item.existencias;
        });
        carrito = carrito.filter(i => i.cantidad > 0);
        guardarCarrito();
    });
}

function agregarAlCarrito(codigo, nombre, descripcion, imagen, precio, existencias) {
    codigo = String(codigo);   // los códigos son texto: "RW001"

    datosProductos().then(lista => {
        cargarCarrito();

        // Si el producto está en el JSON, se usan sus datos (los de la ficha solo son un respaldo)
        const p = lista.find(x => x.codigo === codigo);
        if (p) {
            nombre = p.nombre;
            descripcion = p.descripcion;
            imagen = p.imagen;
            precio = p.precio;
            existencias = p.existencias;
        }
        existencias = parseInt(existencias);
        precio = parseFloat(precio);

        let item = carrito.find(x => x.codigo === codigo);
        if (item) {
            item.existencias = existencias;
            item.imagen = imagen;
            item.precio = precio;
            if (item.cantidad < item.existencias) {
                item.cantidad++;
                avisoCarrito("Quantity updated: " + nombre);
            } else {
                avisoCarrito("No more stock available for " + nombre);
            }
        } else {
            carrito.push({ codigo, nombre, descripcion, imagen, precio, cantidad: 1, existencias });
            avisoCarrito("Added to cart: " + nombre);
        }
        guardarCarrito();
    });
}

function eliminarProducto(codigo) {
    cargarCarrito();
    carrito = carrito.filter(p => p.codigo !== String(codigo));
    guardarCarrito();
    refrescarCarrito();
}

function aumentarCantidad(codigo) {
    sincronizarCarrito().then(() => {
        let item = carrito.find(p => p.codigo === String(codigo));
        if (item) {
            if (item.cantidad < item.existencias) item.cantidad++;
            else avisoCarrito("No more stock available");
        }
        guardarCarrito();
        refrescarCarrito();
    });
}

function disminuirCantidad(codigo) {
    cargarCarrito();
    let item = carrito.find(p => p.codigo === String(codigo));
    if (item) {
        item.cantidad--;
        if (item.cantidad <= 0) carrito = carrito.filter(p => p.codigo !== String(codigo));
    }
    guardarCarrito();
    refrescarCarrito();
}

function totalCarrito() {
    cargarCarrito();
    return carrito.reduce((t, p) => t + p.precio * p.cantidad, 0);
}

/* Sincroniza con el JSON y vuelve a pintar el carrito */
function refrescarCarrito() {
    sincronizarCarrito().then(() => {
        mostrarCarrito();
        let t = document.getElementById("totalCarrito");
        if (t) t.textContent = formatoPrecio(totalCarrito());
    });
}

function mostrarCarrito() {
    cargarCarrito();
    let contenido = document.getElementById("contenidoCarrito");
    if (!contenido) return;

    if (carrito.length === 0) {
        contenido.innerHTML = "<p class='text-center'>Your cart is empty.</p>";
        return;
    }

    let html = `<div class="table-responsive"><table class="table align-middle text-center">
        <thead><tr><th>Image</th><th>Name</th><th>Price</th><th>Quantity</th><th></th></tr></thead><tbody>`;

    carrito.forEach(p => {
        html += `<tr>
            <td><img src="${esc(p.imagen)}" style="width:60px" alt="${esc(p.nombre)}"></td>
            <td>${esc(p.nombre)}</td>
            <td>${formatoPrecio(p.precio)}</td>
            <td>
                <button data-accion="menos" data-codigo="${esc(p.codigo)}" class="btn btn-sm btn-outline-dark">-</button>
                <span class="mx-2">${p.cantidad}</span>
                <button data-accion="mas" data-codigo="${esc(p.codigo)}" class="btn btn-sm btn-outline-dark">+</button>
            </td>
            <td><button data-accion="borrar" data-codigo="${esc(p.codigo)}" class="btn btn-sm btn-dark">Remove</button></td>
        </tr>`;
    });

    html += `</tbody></table></div>`;
    contenido.innerHTML = html;

    contenido.querySelectorAll("button[data-accion]").forEach(b => {
        b.addEventListener("click", () => {
            const c = b.dataset.codigo;
            if (b.dataset.accion === "mas") aumentarCantidad(c);
            else if (b.dataset.accion === "menos") disminuirCantidad(c);
            else eliminarProducto(c);
        });
    });
}

function mostrarCompra() {
    sincronizarCarrito().then(pintarCompra);
}

function pintarCompra() {
    cargarCarrito();
    let contenido = document.getElementById("contenidoCompra");
    if (!contenido) return;

    if (carrito.length === 0) {
        contenido.innerHTML = "<p class='text-center'>Your cart is empty.</p>";
        return;
    }

    let total = 0;
    let html = `<div class="table-responsive"><table class="table align-middle text-center">
        <thead><tr><th>Image</th><th>Name</th><th>Quantity</th><th>Unit price</th><th>Subtotal</th></tr></thead><tbody>`;

    carrito.forEach(p => {
        let subtotal = p.precio * p.cantidad;
        total += subtotal;
        html += `<tr>
            <td><img src="${esc(p.imagen)}" style="width:60px" alt="${esc(p.nombre)}"></td>
            <td>${esc(p.nombre)}</td>
            <td>${p.cantidad}</td>
            <td>${formatoPrecio(p.precio)}</td>
            <td>${formatoPrecio(subtotal)}</td>
        </tr>`;
    });

    html += `</tbody></table></div><h5 class="text-end mt-3">Total: ${formatoPrecio(total)}</h5>`;
    contenido.innerHTML = html;
}

/* Botón "Continue" de finalizarCompra.html */
function enviarCarrito() {
    cargarCarrito();
    if (carrito.length === 0) {
        avisoCarrito("Your cart is empty");
        return;
    }
    window.location.href = "resguardo.html";
}

function eliminarCarrito() {
    carrito = [];
    guardarCarrito();
}