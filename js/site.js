(function () {
  var D, filtro = "Todos", elegidos = [];
  try { elegidos = JSON.parse(localStorage.getItem("dm-fiesta")) || []; } catch (e) {}
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return document.querySelectorAll(s); };

  // Todo el contenido se inserta como texto, nunca como HTML.
  function el(tag, props, kids) {
    var n = Object.assign(document.createElement(tag), props || {});
    (kids || []).forEach(function (k) { if (k) n.append(k); });
    return n;
  }
  function fill(id, nodes) { $(id).replaceChildren.apply($(id), nodes); }
  function get(path) { var p = path.split("."); return D[p[0]][p[1]] || ""; }
  function foto(src, alt) {
    return src ? el("img", { src: src, alt: alt || "", loading: "lazy" }) : el("div", { className: "sin-foto" });
  }

  function render() {
    $$("[data-t]").forEach(function (n) { n.textContent = get(n.dataset.t); });
    $$("[data-img]").forEach(function (n) { n.src = get(n.dataset.img); });
    $("#portada-img").src = D.portada.imagen || D.negocio.logo;
    $("#portada-img").classList.toggle("es-logo", !D.portada.imagen);
    $("#temporada").hidden = D.temporada.mostrar !== "si";
    $("#temporada-img").hidden = !D.temporada.imagen;
    if (D.temporada.imagen) $("#temporada-img").src = D.temporada.imagen;

    fill("#ocasiones", D.ocasiones.lista.map(function (o) {
      var b = el("button", { type: "button" }, [o.imagen && foto(o.imagen), el("span", { textContent: o.nombre })]);
      b.onclick = function () { abrir(o.nombre); };
      return b;
    }));
    fill("#sel-evento", D.ocasiones.lista.map(function (o) { return el("option", { textContent: o.nombre }); })
      .concat(el("option", { textContent: "Otro" })));
    servicios();
    $$("[data-bloques]").forEach(function (caja) {
      caja.replaceChildren.apply(caja, D[caja.dataset.bloques].lista.map(function (x) {
        return el("div", {}, [el("h3", { textContent: x.titulo }), el("p", { textContent: x.texto })]);
      }));
    });

    var hayFotos = D.galeria.lista.some(function (g) { return g.imagen; });
    $("#galeria").hidden = !hayFotos;
    $('[data-nav="galeria"]').hidden = !hayFotos;
    fill("#fotos", D.galeria.lista.filter(function (g) { return g.imagen; }).map(function (g) {
      var b = el("button", { type: "button" }, [foto(g.imagen, g.descripcion || "Foto de evento")]);
      b.onclick = function () { ver(g.imagen, g.descripcion); };
      return b;
    }));
    fill("#pasos", D.pasos.lista.map(function (p) {
      return el("li", {}, [el("h3", { textContent: p.titulo }), el("p", { textContent: p.texto })]);
    }));
    fill("#lugares", D.cobertura.lista.map(function (l) { return el("li", { textContent: l.nombre }); }));
    fill("#faq", D.preguntas.lista.map(function (q) {
      return el("details", {}, [el("summary", { textContent: q.pregunta }), el("p", { textContent: q.respuesta })]);
    }));

    var redes = [];
    var wa = numero();
    if (wa) redes.push(["WhatsApp", "https://wa.me/" + wa]);
    var ig = (D.negocio.instagram || "").trim().replace(/^.*instagram\.com\//, "").replace(/[@\/]|\?.*$/g, "");
    if (ig) redes.push(["Instagram", "https://instagram.com/" + encodeURIComponent(ig)]);
    var tk = (D.negocio.tiktok || "").trim().replace(/^@/, "");
    if (tk) redes.push(["TikTok", "https://www.tiktok.com/@" + encodeURIComponent(tk)]);
    if (/^https:\/\//.test(D.negocio.facebook)) redes.push(["Facebook", D.negocio.facebook]);
    if (D.negocio.correo) redes.push(["Correo", "mailto:" + D.negocio.correo]);
    fill("#redes", redes.map(function (r) { return el("a", { textContent: r[0], href: r[1], target: "_blank", rel: "noopener" }); }));
    carrito();
  }

  function servicios() {
    var cats = ["Todos"];
    D.servicios.lista.forEach(function (s) { if (s.categoria && cats.indexOf(s.categoria) < 0) cats.push(s.categoria); });
    if (cats.indexOf(filtro) < 0) filtro = "Todos";
    fill("#filtros", cats.map(function (c) {
      var b = el("button", { type: "button", textContent: c, className: c === filtro ? "activo" : "" });
      b.onclick = function () { filtro = c; servicios(); };
      return b;
    }));
    fill("#tarjetas", D.servicios.lista.filter(function (s) { return filtro === "Todos" || s.categoria === filtro; }).map(function (s) {
      // Con opciones (ej. botargas) se elige cada una por separado
      var botones = claves(s).map(function (clave) {
        var on = elegidos.indexOf(clave) >= 0;
        var texto = clave === s.nombre ? (on ? "✓ Agregado" : "Agregar") : (on ? "✓ " : "+ ") + clave.slice(s.nombre.length + 2);
        var b = el("button", { type: "button", className: "btn " + (on ? "verde" : "rosa"), textContent: texto });
        b.onclick = function () { alternar(clave); };
        return b;
      });
      var vista = foto(s.imagen, s.nombre);
      if (s.imagen) {
        vista = el("button", { type: "button", className: "ampliar", ariaLabel: "Ampliar imagen de " + s.nombre }, [vista]);
        vista.onclick = function () { ver(s.imagen, s.nombre); };
      }
      return el("article", {}, [vista, el("div", {}, [
        el("small", { textContent: [s.categoria, s.duracion].filter(Boolean).join(" · ") }),
        el("h3", { textContent: s.nombre }), el("p", { textContent: s.descripcion }),
        s.precio && el("strong", { textContent: s.precio }),
        el("span", { className: botones.length > 1 ? "opciones" : "" }, botones)])]);
    }));
  }

  function claves(s) {
    var op = (s.opciones || "").split("\n").map(function (o) { return o.trim(); }).filter(Boolean);
    return op.length ? op.map(function (o) { return s.nombre + ": " + o; }) : [s.nombre];
  }

  function ver(src, texto) {
    $("#visor img").src = src; $("#visor img").alt = texto || ""; $("#visor p").textContent = texto || ""; $("#visor").showModal();
  }

  function alternar(nombre) {
    var i = elegidos.indexOf(nombre);
    if (i < 0) elegidos.push(nombre); else elegidos.splice(i, 1);
    try { localStorage.setItem("dm-fiesta", JSON.stringify(elegidos)); } catch (e) {}
    servicios(); carrito();
  }

  function carrito() {
    // descarta servicios que el admin ya borró o renombró
    var nombres = [].concat.apply([], D.servicios.lista.map(claves));
    elegidos = elegidos.filter(function (n) { return nombres.indexOf(n) >= 0; });
    $$(".cuenta").forEach(function (n) { n.textContent = elegidos.length; });
    fill("#elegidos", elegidos.length ? elegidos.map(function (n) {
      var b = el("button", { type: "button", textContent: "Quitar" });
      b.onclick = function () { alternar(n); };
      return el("li", {}, [el("span", { textContent: n }), b]);
    }) : [el("li", { className: "vacio", textContent: "Aún no has agregado servicios. Igual puedes escribirnos." })]);
  }

  // Acepta "3101234567", "+57 310 123 4567", etc.
  function numero() {
    var n = String(D.negocio.whatsapp || "").replace(/\D/g, "");
    return n.length === 10 && n[0] === "3" ? "57" + n : n;
  }

  function abrir(evento) {
    if (evento) $("#sel-evento").value = evento;
    var hoy = new Date(); hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
    $('[name="fecha"]').min = hoy.toISOString().slice(0, 10);
    $("#aviso").textContent = "";
    $("#cotizar").showModal();
  }

  $("#form").onsubmit = function (e) {
    e.preventDefault();
    if (!numero()) { $("#aviso").textContent = "Todavía no hay un número de WhatsApp configurado."; return; }
    var f = new FormData(e.target);
    var msg = D.negocio.saludo + "\n\n" + ["Nombre: " + f.get("nombre"), "Evento: " + f.get("evento"),
      "Fecha: " + f.get("fecha").split("-").reverse().join("/"), f.get("hora") && "Hora: " + f.get("hora"), "Lugar: " + f.get("lugar"),
      f.get("festejado") && "Cumpleañero: " + f.get("festejado"),
      f.get("invitados") && "Invitados: " + f.get("invitados"),
      elegidos.length && "Servicios: " + elegidos.join(", ")]
      .filter(Boolean).join("\n");
    window.open("https://wa.me/" + numero() + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  };

  $$("[data-abrir]").forEach(function (b) { b.onclick = function () { abrir(); }; });
  $$("[data-cerrar]").forEach(function (b) { b.onclick = function () { b.closest("dialog").close(); }; });
  $(".menu-btn").onclick = function () {
    this.setAttribute("aria-expanded", $("#menu").classList.toggle("abierto"));
  };
  $("#menu").onclick = function () { this.classList.remove("abierto"); $(".menu-btn").setAttribute("aria-expanded", false); };

  D = DMStore.cached(); render();
  // Primera visita: no mostrar el contenido inicial mientras llega el real (máx. 3 s)
  var primera = false;
  try { primera = DMStore.online && !localStorage.getItem("dm-cache"); } catch (e) {}
  var mostrar = function () { document.body.style.visibility = ""; };
  if (primera) { document.body.style.visibility = "hidden"; setTimeout(mostrar, 3000); }
  DMStore.load().then(function (d) { D = d; render(); mostrar(); });
})();
