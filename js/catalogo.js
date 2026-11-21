

const POR_PAGINA = 8;
const ETIQUETAS_ESTADO = { new: "Like new", good: "Good", used: "Used" };
const NOMBRES_CAT = { women: "Women", men: "Men", kids: "Kids", sale: "Sales" };

const params = new URLSearchParams(window.location.search);
const texto  = (params.get("q") || "").trim();
const cond   = params.get("cond") || "";
const pagina = Math.max(1, parseInt(params.get("page")) || 1);
const cat    = document.body.dataset.cat || params.get("cat") || "";

$("#inputBusqueda").val(texto);
$("#selectEstado").val(cond);
$("#catHidden").val(cat);

$(".sub-menu a").each(function () {
  if (($(this).data("cat") || "") === cat) $(this).addClass("activo");
});

$.getJSON("./data/productos.json")
  .done(function (todos) {
    const t = texto.toLowerCase();
    const filtrados = todos.filter(p =>
      (!cat  || p.categoria === cat) &&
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
    $("#listaProductos").html('<p class="text-center">No products match your search.</p>');
    return;
  }

  const html = visibles.map(p => {
    const img = `<img src="${p.imagen}" alt="${p.nombre}" class="card-img-top" style="height:350px; object-fit:cover;">`;
    const imgLink = p.pagina ? `<a href="${p.pagina}">${img}</a>` : img;
    const nombre  = p.pagina ? `<a href="${p.pagina}" class="producto-link">${p.nombre}</a>` : p.nombre;
    return `
    <div class="col-12 col-md-6 col-lg-3 tarjeta">
      <div class="card h-100 border-0 shadow-sm producto-card">
        ${imgLink}
        <div class="card-body text-center">
          <span class="badge badge-estado ${p.estado === 'new' ? 'nuevo' : p.estado === 'used' ? 'usado' : ''} mb-2">
            ${ETIQUETAS_ESTADO[p.estado] || p.estado}
          </span>
          <h5>${nombre}</h5>
          <p class="mb-1">${p.descripcion}</p>
          <p class="text-muted small mb-1">${p.material} · ${p.origen}</p>
          <p class="impacto-mini">Saves ~${Number(p.agua).toLocaleString("en-US")} L water · ~${p.co2} kg CO₂</p>
          <p>${p.precioAnterior ? `<s class="text-muted">NT$ ${p.precioAnterior.toLocaleString("en-US")}</s> ` : ""}<strong>NT$ ${p.precio.toLocaleString("en-US")}</strong></p>
          <button class="btn btn-dark" data-codigo="${p.codigo}" ${p.existencias < 1 ? "disabled" : ""}>
            ${p.existencias < 1 ? "Sold out" : "Add to cart"}
          </button>
        </div>
      </div>
    </div>`;
  }).join("");

  const $lista = $("#listaProductos").html(html);

  $lista.find(".tarjeta").hide().each(function (i) {
    $(this).delay(i * 90).fadeIn(350);
  });

  $lista.find("button[data-codigo]").on("click", function () {
    const p = lista.find(x => x.codigo === $(this).data("codigo"));
    agregarAlCarrito(p.codigo, p.nombre, p.descripcion, p.imagen, p.precio, p.existencias);
  });

 
  $("#inputBusqueda").on("keyup", function () {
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