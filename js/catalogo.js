

/* ===== REWOVEN - catalogo.js (usa jQuery) ===== */
const POR_PAGINA = 8;
const ETIQUETAS_ESTADO = { new: "Like new", good: "Good", used: "Used" };
const NOMBRES_CAT = { women: "Women", men: "Men", kids: "Kids", sale: "Sales", favs: "Favourites" };
const CLAVE_FAVS = "rewoven-favoritos";

const params = new URLSearchParams(window.location.search);
const texto  = (params.get("q") || "").trim();
const cond   = params.get("cond") || "";
const pagina = Math.max(1, parseInt(params.get("page")) || 1);
const cat    = document.body.dataset.cat || params.get("cat") || "";

function leerFavs() {
  try { const f = JSON.parse(localStorage.getItem(CLAVE_FAVS)); return Array.isArray(f) ? f : []; }
  catch (e) { return []; }
}
function guardarFavs(f) {
  try { localStorage.setItem(CLAVE_FAVS, JSON.stringify(f)); } catch (e) {}
}

$("#inputBusqueda").val(texto);
$("#selectEstado").val(cond);
$("#catHidden").val(cat);

$(".sub-menu a").each(function () {
  if (($(this).data("cat") || "") === cat) $(this).addClass("activo");
});

$.getJSON("./data/productos.json")
  .done(function (todos) {
    const t = texto.toLowerCase();
    const favs = leerFavs();
    const filtrados = todos.filter(p =>
      (cat === "favs" ? favs.includes(p.codigo) : (!cat || p.categoria === cat)) &&
      (!cond || p.estado === cond) &&
      (!t    || (p.nombre + " " + p.descripcion + " " + p.material).toLowerCase().includes(t))
    );
    pintarTitulo(filtrados.length);
    pintarProductos(filtrados);
    pintarPaginacion(filtrados.length);
  })
  .fail(function () {
    $("#listaProductos").html('<p class="text-center">Products could not be loaded. Open the site with Live Server.</p>');
  });

function pintarTitulo(total) {
  const partes = [];
  if (cat) partes.push(NOMBRES_CAT[cat] || cat);
  if (texto) partes.push('"' + texto + '"');
  $("#tituloResultados").text(
    (partes.length ? partes.join(" · ") + " — " : "All products — ") +
    total + " result" + (total === 1 ? "" : "s"));
}

function pintarProductos(lista) {
  const inicio = (pagina - 1) * POR_PAGINA;
  const visibles = lista.slice(inicio, inicio + POR_PAGINA);

  if (visibles.length === 0) {
    const msg = (cat === "favs" && !texto)
      ? "You have no favourites yet. Press the heart on any product to save it here."
      : "No products match your search.";
    $("#listaProductos").html('<p class="text-center">' + msg + '</p>');
    return;
  }

  const favs = leerFavs();

  const html = visibles.map(p => {
    const esFav = favs.includes(p.codigo);
    const img = `<img src="${p.imagen}" alt="${p.nombre}" class="card-img-top" style="height:350px; object-fit:cover;">`;
    const imgLink = p.pagina ? `<a href="${p.pagina}">${img}</a>` : img;
    const nombre  = p.pagina ? `<a href="${p.pagina}" class="producto-link">${p.nombre}</a>` : p.nombre;
    const stock   = p.existencias < 1 ? "Sold out"
                  : p.existencias <= 3 ? "Only " + p.existencias + " left"
                  : "In stock: " + p.existencias;
    return `
    <div class="col-12 col-md-6 col-lg-3 tarjeta">
      <div class="card h-100 border-0 shadow-sm producto-card">
        <div class="position-relative">
          ${imgLink}
          <button type="button" class="btn-fav ${esFav ? "activo" : ""}" data-fav="${p.codigo}" aria-label="Save to favourites">${esFav ? "♥" : "♡"}</button>
        </div>
        <div class="card-body text-center">
          <span class="badge badge-estado ${p.estado === 'new' ? 'nuevo' : p.estado === 'used' ? 'usado' : ''} mb-2">
            ${ETIQUETAS_ESTADO[p.estado] || p.estado}
          </span>
          <h5>${nombre}</h5>
          <p class="mb-1">${p.descripcion}</p>
          <p class="text-muted small mb-1">${p.material} · ${p.origen}</p>
          <p class="impacto-mini">Saves ~${Number(p.agua).toLocaleString("en-US")} L water · ~${p.co2} kg CO₂</p>
          <p class="small mb-1">${stock}</p>
          <p>${p.precioAnterior ? `<s class="text-muted">NT$ ${p.precioAnterior.toLocaleString("en-US")}</s> ` : ""}<strong>NT$ ${p.precio.toLocaleString("en-US")}</strong></p>
          <button class="btn btn-dark" data-codigo="${p.codigo}" ${p.existencias < 1 ? "disabled" : ""}>
            ${p.existencias < 1 ? "Sold out" : "Add to cart"}
          </button>
        </div>
      </div>
    </div>`;
  }).join("");

  const $lista = $("#listaProductos").html(html);

  // jQuery: las tarjetas aparecen una a una
  $lista.find(".tarjeta").hide().each(function (i) {
    $(this).delay(i * 90).fadeIn(350);
  });

  $lista.find("button[data-codigo]").on("click", function () {
    const p = lista.find(x => x.codigo === $(this).data("codigo"));
    agregarAlCarrito(p.codigo, p.nombre, p.descripcion, p.imagen, p.precio, p.existencias);
  });

  // Favoritos
  $lista.find(".btn-fav").on("click", function () {
    const cod = $(this).data("fav");
    let f = leerFavs();
    const yaEra = f.includes(cod);
    f = yaEra ? f.filter(x => x !== cod) : f.concat(cod);
    guardarFavs(f);
    $(this).toggleClass("activo", !yaEra).text(yaEra ? "♡" : "♥");
    if (cat === "favs" && yaEra) $(this).closest(".tarjeta").fadeOut(250);
  });

  // jQuery: búsqueda en vivo sobre las tarjetas visibles
  $("#inputBusqueda").off("keyup").on("keyup", function () {
    const v = $(this).val().toLowerCase();
    $lista.find(".tarjeta").each(function () {
      $(this).toggle($(this).text().toLowerCase().indexOf(v) > -1);
    });
  });
}

function pintarPaginacion(total) {
  const totalPaginas = Math.ceil(total / POR_PAGINA);
  const $ul = $("#paginacion");
  if (totalPaginas <= 1) { $ul.empty(); return; }

  let html = "";
  for (let i = 1; i <= totalPaginas; i++) {
    const u = new URLSearchParams(params);
    u.set("page", i);
    html += `<li class="page-item ${i === pagina ? "active" : ""}">
               <a class="page-link" href="?${u.toString()}">${i}</a></li>`;
  }
  $ul.html(html);
}