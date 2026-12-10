(function () {
  var D, sucio = false, subiendo = 0;
  var $ = function (s) { return document.querySelector(s); };
  function el(tag, props, kids) {
    var n = Object.assign(document.createElement(tag), props || {});
    (kids || []).forEach(function (k) { if (k) n.append(k); });
    return n;
  }

  // Cada campo: [clave, etiqueta, tipo, ayuda]
  var T = ["titulo", "Título"], X = ["texto", "Texto", "largo"], IMG = ["imagen", "Foto", "imagen"], N = ["nombre", "Nombre"];
  var SECCIONES = [
    ["negocio", "Datos del negocio", [N, ["whatsapp","WhatsApp","text","Ej: 310 123 4567"], ["instagram","Usuario de Instagram"], ["facebook","Enlace de Facebook","text","Debe empezar por https://"], ["tiktok","Usuario de TikTok"], ["correo","Correo"], ["ciudad","Ciudad"], ["horario","Horario o eslogan del pie"], ["saludo","Mensaje inicial de WhatsApp","largo"], ["logo","Logo completo","imagen"], ["icono","Logo pequeño","imagen"]]],
    ["portada", "Portada", [["antetitulo","Frase corta superior"], T, X, ["boton","Texto del botón"], IMG]],
    ["temporada", "Promoción de temporada", [["mostrar","Mostrar en la página","sino"], ["etiqueta","Etiqueta"], T, X, ["boton","Texto del botón"], IMG]],
    ["ocasiones", "Ocasiones (cada una tiene su página)", [T, X], "Ocasión", [N, ["titulo","Título de la página"], X, IMG, ["paquetes","Paquetes recomendados","largo","Un nombre por línea, igual que en el catálogo. Vacío = todos"]]],
    ["destacados", "Destacados del inicio", [T, X]],
    ["servicios", "Catálogo: paquetes y adicionales", [T, X], "Servicio", [N, ["categoria","Categoría","text","Los servicios con la misma categoría se agrupan"], ["descripcion","Descripción","largo"], ["duracion","Duración"], ["opciones","Opciones para elegir","largo","Una por línea (ej. personajes de botarga)"], ["destacado","Mostrar en el inicio","sino"], ["precio","Precio (opcional)","text","Si lo dejas vacío no se muestra"], IMG]],
    ["ofrecemos", "Nuestros servicios", [T, X], "Servicio", [T, X]],
    ["empresas", "Empresas e instituciones", [T, X], "Tipo de evento", [T, X]],
    ["galeria", "Galería", [T, X], "Foto", [IMG, ["descripcion","Descripción corta"]]],
    ["equipo", "Equipo", [T, X], "Persona", [N, ["cargo","Cargo"], IMG]],
    ["frase", "Frase destacada del inicio", [T, X, IMG]],
    ["nosotros", "Quiénes somos", [T, X], "Bloque", [T, X]],
    ["porque", "Por qué elegirnos", [T, X], "Motivo", [T, X]],
    ["pasos", "Cómo reservar", [T, ["pagos","Medios de pago","text","Ej: Nequi, Bancolombia, efectivo"]], "Paso", [T, X]],
    ["recomendaciones", "Recomendaciones", [T, X], "Recomendación", [T, X]],
    ["cobertura", "Cobertura", [T, X], "Lugar", [N]],
    ["preguntas", "Preguntas frecuentes", [T], "Pregunta", [["pregunta","Pregunta"], ["respuesta","Respuesta","largo"]]],
    ["fecha", "Página: Consulta tu fecha", [T, X]],
    ["reserva", "Página: Aparta tu fecha", [T, X, ["nota","Nota bajo el botón","largo"]]],
    ["cierre", "Cierre y contacto", [T, X, ["boton","Texto del botón"]]]
  ];

  function estado(msg, error) { $("#estado").textContent = msg; $("#estado").className = error ? "error" : ""; }
  function cambio() { sucio = true; estado("Cambios sin guardar"); }

  // Reduce la foto antes de subirla (las del celular pesan varios MB)
  async function comprimir(file) {
    var url = URL.createObjectURL(file);
    try {
      var img = new Image(); img.src = url; await img.decode();
      var max = DMStore.online ? 1600 : 900, k = Math.min(1, max / Math.max(img.width, img.height));
      var c = el("canvas", { width: Math.round(img.width * k), height: Math.round(img.height * k) });
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return await new Promise(function (ok, fail) { c.toBlob(function (b) { b ? ok(b) : fail(new Error("No se pudo procesar")); }, "image/webp", .82); });
    } finally { URL.revokeObjectURL(url); }
  }

  function campo(obj, def) {
    var k = def[0], tipo = def[2] || "text", input;
    if (tipo === "imagen") {
      var vista = el("img", { alt: "" });
      var quitar = el("button", { type: "button", textContent: "Quitar foto" });
      var pintar = function () { vista.hidden = quitar.hidden = !obj[k]; if (obj[k]) vista.src = obj[k]; };
      input = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp" });
      input.onchange = async function () {
        if (!input.files[0]) return;
        subiendo++; estado("Subiendo foto…");
        try { obj[k] = await DMStore.upload(await comprimir(input.files[0])); pintar(); cambio(); }
        catch (e) { estado("No se pudo subir la foto: " + e.message, true); }
        finally { subiendo--; input.value = ""; }
      };
      quitar.onclick = function () { obj[k] = ""; pintar(); cambio(); };
      pintar();
      return el("div", { className: "campo foto" }, [el("span", { textContent: def[1] }), vista, input, quitar]);
    }
    if (tipo === "largo") input = el("textarea", { rows: 3 });
    else if (tipo === "sino") input = el("select", {}, [el("option", { value: "si", textContent: "Sí" }), el("option", { value: "no", textContent: "No" })]);
    else input = el("input", { type: "text" });
    input.value = obj[k] || "";
    input.oninput = function () { obj[k] = input.value; cambio(); };
    return el("label", { className: "campo" }, [el("span", { textContent: def[1] }), input, def[3] && el("small", { textContent: def[3] })]);
  }

  function lista(items, singular, defs) {
    var caja = el("div");
    function pintar(abierto) {
      var nodos = items.map(function (item, i) {
        function accion(txt, fn, off) {
          var b = el("button", { type: "button", textContent: txt, disabled: !!off });
          b.onclick = fn; return b;
        }
        function mover(j) { return function () { items.splice(j, 0, items.splice(i, 1)[0]); cambio(); pintar(); }; }
        var titulo = function () { return item.nombre || item.titulo || item.pregunta || item.descripcion || singular + " " + (i + 1); };
        var sum = el("summary", { textContent: titulo() });
        var d = el("details", { open: item === abierto }, [sum].concat(defs.map(function (f) { return campo(item, f); }), [
          el("div", { className: "acciones" }, [accion("↑ Subir", mover(i - 1), i === 0), accion("↓ Bajar", mover(i + 1), i === items.length - 1),
            accion("Eliminar", function () { if (confirm("¿Eliminar «" + titulo() + "»?")) { items.splice(i, 1); cambio(); pintar(); } })])]));
        d.oninput = function () { sum.textContent = titulo(); };
        return d;
      });
      var mas = el("button", { type: "button", className: "mas", textContent: "+ Agregar " + singular.toLowerCase() });
      mas.onclick = function () {
        var nuevo = {}; defs.forEach(function (f) { nuevo[f[0]] = ""; });
        items.push(nuevo); cambio(); pintar(nuevo);
      };
      caja.replaceChildren.apply(caja, nodos.concat(mas));
    }
    pintar();
    return caja;
  }

  function dibujar() {
    $("#editor").replaceChildren.apply($("#editor"), SECCIONES.map(function (s) {
      return el("details", { className: "seccion" }, [el("summary", { textContent: s[1] })]
        .concat(s[2].map(function (f) { return campo(D[s[0]], f); }), s[3] ? [lista(D[s[0]].lista, s[3], s[4])] : []));
    }));
  }

  async function abrirPanel() {
    $("#login").hidden = true; $("#cargando").hidden = false;
    try { D = await DMStore.load(true); }
    catch (e) { $("#cargando").textContent = "No se pudo cargar el contenido: " + e.message + ". Recarga la página."; return; }
    $("#cargando").hidden = true; $("#panel").hidden = false;
    $("#demo").hidden = DMStore.online; $("#salir").hidden = !DMStore.online;
    dibujar();
  }

  $("#guardar").onclick = async function () {
    if (subiendo) return estado("Espera a que termine de subir la foto", true);
    this.disabled = true; estado("Guardando…");
    // si editan mientras se guarda, sucio vuelve a true
    sucio = false;
    try { await DMStore.save(D); estado(sucio ? "Cambios sin guardar" : "✓ Guardado"); }
    catch (e) { sucio = true; estado("No se guardó: " + e.message, true); }
    this.disabled = false;
  };
  window.onbeforeunload = function (e) { if (sucio) { e.preventDefault(); e.returnValue = ""; } };

  $("#login").onsubmit = async function (e) {
    e.preventDefault();
    var f = new FormData(e.target);
    var r = await DMStore.db.auth.signInWithPassword({ email: f.get("correo"), password: f.get("clave") });
    if (r.error) $("#login-error").textContent = "Correo o contraseña incorrectos.";
    else abrirPanel();
  };
  $("#salir").onclick = async function () {
    if (sucio && !confirm("Hay cambios sin guardar. ¿Salir?")) return;
    sucio = false; await DMStore.db.auth.signOut(); location.reload();
  };

  (async function () {
    if (!DMStore.online) return abrirPanel();
    if (!DMStore.db) { $("#cargando").textContent = "Sin conexión. Recarga la página."; return; }
    var s = await DMStore.db.auth.getSession();
    if (s.data.session) return abrirPanel();
    $("#cargando").hidden = true; $("#login").hidden = false;
  })();
})();
