

/* ===== REWOVEN - componentes.js ===== */

class Cabecera extends HTMLElement {
  constructor() {
    super();
    this.innerHTML = `
      <nav class="navbar navbar-expand-lg navbar-light fixed-top">
        <div class="container">
          <a class="navbar-brand text-uppercase logo" href="index.html">REWOVEN</a>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="menu">
            <ul class="navbar-nav ms-auto">
              <li class="nav-item"><a class="nav-link" href="index.html">Home</a></li>
              <li class="nav-item"><a class="nav-link" href="nosotros.html">About us</a></li>
              <li class="nav-item dropdown">
                <a class="nav-link dropdown-toggle" href="#" data-bs-toggle="dropdown">Products</a>
                <ul class="dropdown-menu">
                  <li><a class="dropdown-item" href="productos.html">All products</a></li>
                  <li><hr class="dropdown-divider"></li>
                  <li><a class="dropdown-item" href="ropaMujer.html">Women</a></li>
                  <li><a class="dropdown-item" href="ropaHombre.html">Men</a></li>
                  <li><a class="dropdown-item" href="ropaNino.html">Kids</a></li>
                  <li><hr class="dropdown-divider"></li>
                  <li><a class="dropdown-item" href="rebajas.html">Sales</a></li>
                </ul>
              </li>
              <li class="nav-item"><a class="nav-link" href="contacto.html">Contact</a></li>
              <li class="nav-item dropdown">
                <a class="nav-link dropdown-toggle" href="#" data-bs-toggle="dropdown">User</a>
                <ul class="dropdown-menu">
                  <li><a class="dropdown-item" href="iniciarSesion.html">Log in</a></li>
                  <li><a class="dropdown-item" href="registrarse.html">Sign up</a></li>
                  <li><hr class="dropdown-divider"></li>
                  <li><a class="dropdown-item" href="usuario.html">My account</a></li>
                  <li><a class="dropdown-item" href="misPedidos.html">My orders</a></li>
                  <li><button type="button" class="dropdown-item" id="btnLogout">Log out</button></li>
                </ul>
              </li>
              <li class="nav-item dropdown">
                <a class="nav-link dropdown-toggle" href="#" data-bs-toggle="dropdown">Cart</a>
                <ul class="dropdown-menu">
                  <li><a class="dropdown-item" href="verCarrito.html">View cart</a></li>
                  <li><a class="dropdown-item" href="finalizarCompra.html">Checkout</a></li>
                </ul>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    `;

    this.querySelector("#btnLogout").addEventListener("click", () => {
      try { localStorage.removeItem("usuarioActual"); } catch (e) {}
      window.location.href = "iniciarSesion.html";
    });
  }
}
window.customElements.define('mi-cabecera', Cabecera);

class Pie extends HTMLElement {
  constructor() {
    super();
    this.innerHTML = `
      <footer class="text-center py-4 mt-auto">
        <p class="mb-2">&copy; 2026 REWOVEN · Give clothes a second life</p>
        <div>
          <a href="https://www.instagram.com" class="me-3" target="_blank" rel="noopener">Instagram</a>
          <a href="https://www.facebook.com" class="me-3" target="_blank" rel="noopener">Facebook</a>
          <a href="https://www.twitter.com" target="_blank" rel="noopener">Twitter</a>
        </div>
        <p class="mt-3 mb-0" style="font-size: 0.75rem; opacity: 0.8;">
          Supporting SDG 11 · 12 · 13 — Sustainable cities, Responsible consumption, Climate action
        </p>
      </footer>
    `;
  }
}
window.customElements.define('mi-pie', Pie);

/* ===== Extras con jQuery ===== */
if (window.jQuery) {
  $(function () {

    // 1) Botón "volver arriba"
    const $top = $('<button id="btnTop" aria-label="Back to top">&#8593;</button>').appendTo("body").hide();
    $(window).on("scroll", function () {
      if ($(window).scrollTop() > 300) $top.fadeIn(200); else $top.fadeOut(200);
    });
    $top.on("click", function () { $("html, body").animate({ scrollTop: 0 }, 400); });

    // 2) Datos de impacto desde el JSON
    $.getJSON("./data/productos.json").done(function (lista) {

      // 2a) Ficha de producto: busca el producto por el nombre de la página
      const archivo = window.location.pathname.split("/").pop();
      const prod = lista.find(p => p.pagina === archivo);
      if (prod && $("#btnAdd").length) {
        const caja = $(`
          <div class="impacto-caja">
            <h6>Your impact</h6>
            <p class="mb-1">Choosing this pre-loved piece instead of a new one saves approximately:</p>
            <p class="mb-1"><strong>${Number(prod.agua).toLocaleString("en-US")} L</strong> of water</p>
            <p class="mb-1"><strong>${prod.co2} kg</strong> of CO₂ emissions</p>
            <p class="impacto-fuente mb-0">Estimates based on public life-cycle data (WWF, Levi's LCA). SDG 12 &amp; 13.</p>
          </div>`).hide();
        $("#btnAdd").closest("div").before(caja);
        caja.slideDown(400);
      }

      // 2b) Contadores animados (home): elementos con data-stat
      const totales = {
        piezas: lista.length,
        agua:   lista.reduce((t, p) => t + p.agua, 0),
        co2:    lista.reduce((t, p) => t + p.co2, 0)
      };
      $("[data-stat]").each(function () {
        const $el = $(this);
        const meta = totales[$el.data("stat")] || 0;
        $({ n: 0 }).animate({ n: meta }, {
          duration: 1800,
          step: function (v) { $el.text(Math.round(v).toLocaleString("en-US")); },
          complete: function () { $el.text(meta.toLocaleString("en-US")); }
        });
      });
    });
  });
}