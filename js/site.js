(function () {
  var D, filtro = "Todos", elegidos = [], vista = "";
  try { elegidos = JSON.parse(localStorage.getItem("dm-fiesta")) || []; } catch (e) {}
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return document.querySelectorAll(s); };

  // Todo el contenido se inserta como texto, nunca como HTML.
  function el(tag, props, kids) {
    var n = Object.assign(document.createElement(tag), props || {});
    (kids || []).forEach(function (k) { if (k) n.append(k); });
    return n;
  }
  function fill(nodo, hijos) { if (typeof nodo === "string") nodo = $(nodo); nodo.replaceChildren.apply(nodo, hijos); }
  function get(path) { var p = path.split("."); return D[p[0]][p[1]] || ""; }
  function foto(src, alt) {
    return src ? el("img", { src: src, alt: alt || "", loading: "lazy" }) : el("div", { className: "sin-foto" });
  }
  function lineas(t) { return (t || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean); }
  function slug(t) {
    return (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function llano(t) { return slug(t).replace(/-/g, " "); }
  function enlace(texto, href, externo) {
    return el("a", externo ? { textContent: texto, href: href, target: "_blank", rel: "noopener" } : { textContent: texto, href: href });
  }

  function render() {
    $$("[data-t]").forEach(function (n) { n.textContent = get(n.dataset.t); });
    $$("[data-img]").forEach(function (n) { n.src = get(n.dataset.img); });
    ponerImagen("#portada-img", D.portada.imagen);
    [["#temporada-img", D.temporada.imagen], ["#frase-img", D.frase.imagen]].forEach(function (x) {
      $(x[0]).hidden = !x[1]; if (x[1]) $(x[0]).src = x[1];
    });

    $$("[data-ocasiones]").forEach(function (caja) {
      fill(caja, D.ocasiones.lista.map(function (o) {
        return el("a", { href: "#/fiesta/" + slug(o.nombre) }, [o.imagen && foto(o.imagen), el("span", { textContent: o.nombre })]);
      }));
    });
    fill("#pie-ocasiones", D.ocasiones.lista.map(function (o) { return enlace(o.nombre, "#/fiesta/" + slug(o.nombre)); }));
    var elegido = $("#sel-evento").value;
    fill("#sel-evento", D.ocasiones.lista.map(function (o) { return el("option", { textContent: o.nombre }); })
      .concat(el("option", { textContent: "Otro" })));
    if (elegido) $("#sel-evento").value = elegido;

    $$("[data-bloques]").forEach(function (caja) {
      fill(caja, D[caja.dataset.bloques].lista.map(function (x) {
        return el("div", {}, [el("h3", { textContent: x.titulo }), el("p", { textContent: x.texto })]);
      }));
    });
    fill("#personas", D.equipo.lista.map(function (p) {
      return el("figure", {}, [foto(p.imagen, p.nombre), el("figcaption", {}, [el("h3", { textContent: p.nombre }), el("p", { textContent: p.cargo })])]);
    }));
    fill("#pasos", D.pasos.lista.map(function (p) {
      return el("li", {}, [el("h3", { textContent: p.titulo }), el("p", { textContent: p.texto })]);
    }));
    fill("#lugares", D.cobertura.lista.map(function (l) { return el("li", { textContent: l.nombre }); }));
    fill("#faq", D.preguntas.lista.map(function (q) {
      return el("details", {}, [el("summary", { textContent: q.pregunta }), el("p", { textContent: q.respuesta })]);
    }));
    redes();
    tarjetas();
    ruta(false);
  }

  function ponerImagen(id, src) {
    $(id).src = src || D.negocio.logo;
    $(id).classList.toggle("es-logo", !src);
  }

  // [nombre, texto visible, enlace]
  function canales() {
    var c = [], n = D.negocio;
    var usuario = function (v) { return (v || "").trim().replace(/^.*\.com\//, "").replace(/[@\/]|\?.*$/g, ""); };
    if (numero()) c.push(["WhatsApp", n.whatsapp, "https://wa.me/" + numero()]);
    var ig = usuario(n.instagram), tk = usuario(n.tiktok);
    if (ig) c.push(["Instagram", "@" + ig, "https://instagram.com/" + encodeURIComponent(ig)]);
    if (tk) c.push(["TikTok", "@" + tk, "https://www.tiktok.com/@" + encodeURIComponent(tk)]);
    if (/^https:\/\//.test(n.facebook)) c.push(["Facebook", n.nombre, n.facebook]);
    if (n.correo) c.push(["Correo", n.correo, "mailto:" + n.correo]);
    return c;
  }
  function redes() {
    fill("#redes", canales().map(function (c) { return enlace(c[0], c[2], true); }));
    fill("#contactos", canales().map(function (c) {
      return el("div", {}, [el("h3", { textContent: c[0] }), el("p", {}, [enlace(c[1], c[2], true)])]);
    }));
  }

  // Con opciones (ej. botargas) se elige cada una por separado
  function claves(s) {
    var op = lineas(s.opciones);
    return op.length ? op.map(function (o) { return s.nombre + ": " + o; }) : [s.nombre];
  }

  function tarjeta(s) {
    var botones = claves(s).map(function (clave) {
      var on = elegidos.indexOf(clave) >= 0;
      var texto = clave === s.nombre ? (on ? "✓ Agregado" : "Agregar") : (on ? "✓ " : "+ ") + clave.slice(s.nombre.length + 2);
      var b = el("button", { type: "button", className: "btn " + (on ? "verde" : "rosa"), textContent: texto });
      b.onclick = function () { alternar(clave); };
      return b;
    });
    var imagen = foto(s.imagen, s.nombre);
    if (s.imagen) {
      imagen = el("button", { type: "button", className: "ampliar", ariaLabel: "Ampliar imagen de " + s.nombre }, [imagen]);
      imagen.onclick = function () { ver(s.imagen, s.nombre); };
    }
    return el("article", {}, [imagen, el("div", {}, [
      el("small", { textContent: [s.categoria, s.duracion].filter(Boolean).join(" · ") }),
      el("h3", { textContent: s.nombre }), el("p", { textContent: s.descripcion }),
      s.precio && el("strong", { textContent: s.precio }),
      el("span", { className: botones.length > 1 ? "opciones" : "" }, botones)])]);
  }

  function ocasion() {
    var id = vista.split("/")[1];
    return D.ocasiones.lista.filter(function (o) { return slug(o.nombre) === id; })[0];
  }

  function tarjetas() {
    var todos = D.servicios.lista;
    fill("#destacados", todos.filter(function (s) { return s.destacado === "si"; }).map(tarjeta));

    var cats = ["Todos"];
    todos.forEach(function (s) { if (s.categoria && cats.indexOf(s.categoria) < 0) cats.push(s.categoria); });
    if (cats.indexOf(filtro) < 0) filtro = "Todos";
    fill("#filtros", cats.map(function (c) {
      var b = el("button", { type: "button", textContent: c, className: c === filtro ? "activo" : "" });
      b.onclick = function () { filtro = c; tarjetas(); };
      return b;
    }));
    var q = llano($("#buscar").value);
    var lista = todos.filter(function (s) {
      return (filtro === "Todos" || s.categoria === filtro) &&
        llano([s.nombre, s.categoria, s.descripcion, s.opciones].join(" ")).indexOf(q) >= 0;
    });
    fill("#tarjetas", lista.length ? lista.map(tarjeta) : [el("p", { textContent: "No encontramos eso. Escríbenos y lo cuadramos." })]);

    var o = ocasion();
    var nombres = o ? lineas(o.paquetes).map(llano) : [];
    var sugeridos = todos.filter(function (s) { return nombres.indexOf(llano(s.nombre)) >= 0; });
    fill("#f-paquetes", (sugeridos.length ? sugeridos : todos).map(tarjeta));
    carrito();
  }

  function ver(src, texto) {
    $("#visor img").src = src; $("#visor img").alt = texto || ""; $("#visor p").textContent = texto || ""; $("#visor").showModal();
  }

  function alternar(nombre) {
    var i = elegidos.indexOf(nombre);
    if (i < 0) elegidos.push(nombre); else elegidos.splice(i, 1);
    guardarFiesta(); tarjetas();
  }
  function guardarFiesta() { try { localStorage.setItem("dm-fiesta", JSON.stringify(elegidos)); } catch (e) {} }

  function carrito() {
    // descarta servicios que el admin ya borró o renombró
    var validos = [].concat.apply([], D.servicios.lista.map(claves));
    var vigentes = elegidos.filter(function (n) { return validos.indexOf(n) >= 0; });
    $$(".cuenta").forEach(function (n) { n.textContent = vigentes.length; });
    fill("#elegidos", vigentes.length ? vigentes.map(function (n) {
      var b = el("button", { type: "button", textContent: "Quitar" });
      b.onclick = function () { alternar(n); };
      return el("li", {}, [el("span", { textContent: n }), b]);
    }) : [el("li", { textContent: "Aún no has agregado nada. Igual puedes escribirnos." })]);
    return vigentes;
  }

  function galeria() {
    var fotos = D.galeria.lista.filter(function (g) { return g.imagen; });
    $('[data-nav="galeria"]').hidden = !fotos.length;
    // en inicio y ocasiones solo una muestra
    if (vista !== "galeria") fotos = fotos.slice(0, 6);
    fill("#fotos", fotos.map(function (g) {
      var b = el("button", { type: "button" }, [foto(g.imagen, g.descripcion || "Foto de evento")]);
      b.onclick = function () { ver(g.imagen, g.descripcion); };
      return b;
    }));
    return fotos.length;
  }

  var TITULOS = { catalogo: "Catálogo", servicios: "Servicios", equipo: "Equipo", galeria: "Galería", fecha: "Consulta tu fecha", reservar: "Aparta tu fecha", contacto: "Contacto", preguntas: "Preguntas frecuentes" };

  // Cada vista tiene su dirección (#/catalogo), así se puede compartir el enlace
  function ruta(subir) {
    vista = location.hash.replace(/^#\/?/, "");
    var base = vista.split("/")[0] || "inicio";
    var o = base === "fiesta" ? ocasion() : null;
    if (base === "fiesta" ? !o : base !== "inicio" && !TITULOS[base]) base = "inicio";
    $$("[data-v]").forEach(function (s) { s.hidden = s.dataset.v.split(" ").indexOf(base) < 0; });
    var hayFotos = galeria();
    if (!hayFotos && base !== "galeria") $("[data-galeria]").hidden = true;
    if (base === "inicio") $("#temporada").hidden = D.temporada.mostrar !== "si";
    if (o) {
      $("#f-nombre").textContent = o.nombre;
      $("#f-titulo").textContent = o.titulo || o.nombre;
      $("#f-texto").textContent = o.texto || "";
      ponerImagen("#f-img", o.imagen);
      $("#f-cotizar").onclick = function () { $("#sel-evento").value = o.nombre; };
      tarjetas();
    }
    $$("#menu a").forEach(function (a) {
      if (a.getAttribute("href") === "#/" + (base === "inicio" ? "" : base)) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    var titulo = o ? o.nombre : TITULOS[base];
    document.title = (titulo ? titulo + " | " : "") + D.negocio.nombre + (titulo ? "" : " | Eventos y recreación en Florencia, Caquetá");
    $$(".aviso").forEach(function (n) { n.textContent = ""; });
    $(".flotante").hidden = base === "reservar" || base === "fecha";
    if (subir) window.scrollTo({ top: 0, behavior: "instant" });
  }

  // Acepta "3101234567", "+57 310 123 4567", etc.
  function numero() {
    var n = String(D.negocio.whatsapp || "").replace(/\D/g, "");
    return n.length === 10 && n[0] === "3" ? "57" + n : n;
  }
  function fechaLocal(v) { return v.split("-").reverse().join("/"); }
  function enviar(form, mensaje) {
    if (!numero()) { form.querySelector(".aviso").textContent = "Todavía no hay un número de WhatsApp configurado."; return; }
    window.open("https://wa.me/" + numero() + "?text=" + encodeURIComponent(mensaje), "_blank", "noopener");
  }

  $("#form").onsubmit = function (e) {
    e.preventDefault();
    var f = new FormData(e.target), lista = carrito();
    var campo = function (titulo, v) { return v && titulo + ": " + v; };
    enviar(e.target, D.negocio.saludo + "\n\n" + [
      campo("Nombre", f.get("nombre")), campo("Evento", f.get("evento")), campo("Fecha", fechaLocal(f.get("fecha"))),
      campo("Hora", f.get("hora")), campo("Lugar", f.get("lugar")), campo("Tipo de lugar", f.get("sitio")),
      campo("Invitados", f.get("invitados")), campo("Cumpleañero", f.get("festejado")),
      campo("Servicios", lista.join(", ")), campo("Notas", f.get("notas"))].filter(Boolean).join("\n"));
  };
  $("#form-fecha").onsubmit = function (e) {
    e.preventDefault();
    enviar(e.target, D.negocio.saludo + "\n\n¿Tienen disponible el " + fechaLocal(new FormData(e.target).get("fecha")) + "?");
  };

  var hoy = new Date(); hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
  $$('[name="fecha"]').forEach(function (i) { i.min = hoy.toISOString().slice(0, 10); });
  $("#anio").textContent = hoy.getFullYear();
  $("#buscar").oninput = tarjetas;
  $("#visor .x").onclick = function () { $("#visor").close(); };
  function menu(abierto) { $("#menu").classList.toggle("abierto", abierto); $(".menu-btn").setAttribute("aria-expanded", abierto); }
  $(".menu-btn").onclick = function () { menu(!$("#menu").classList.contains("abierto")); };
  window.onhashchange = function () { menu(false); ruta(true); };

  D = DMStore.cached(); render();
  // Primera visita: no mostrar el contenido inicial mientras llega el real (máx. 3 s)
  var primera = false;
  try { primera = DMStore.online && !localStorage.getItem("dm-cache"); } catch (e) {}
  var mostrar = function () { document.body.style.visibility = ""; };
  if (primera) { document.body.style.visibility = "hidden"; setTimeout(mostrar, 3000); }
  DMStore.load().then(function (d) { D = d; render(); mostrar(); });
})();
