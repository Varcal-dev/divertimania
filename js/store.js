// Lectura y guardado del contenido: Supabase en producción, localStorage en modo de prueba.
(function () {
  var cfg = window.DM_CONFIG || {};
  var online = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  var db = online && window.supabase ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
  var KEY = online ? "dm-cache" : "dm-demo";

  function local() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function remember(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } }
  function merge(saved) {
    var out = JSON.parse(JSON.stringify(window.DM_DEFAULTS));
    Object.keys(out).forEach(function (k) { Object.assign(out[k], saved && saved[k]); });
    return out;
  }
  function check(r) { if (r.error) throw r.error; return r.data; }

  window.DMStore = {
    online: online,
    db: db,
    cached: function () { return merge(local()); },
    // strict: el panel no debe editar sobre datos viejos si falla la conexión
    load: async function (strict) {
      if (!online) return merge(local());
      try {
        if (!db) throw new Error("No se pudo cargar la librería de Supabase");
        var row = check(await db.from("sitio").select("contenido").eq("id", 1).maybeSingle());
        if (row) remember(row.contenido);
        return merge(row && row.contenido);
      } catch (e) {
        if (strict) throw e;
        return merge(local());
      }
    },
    save: async function (data) {
      if (!online) {
        if (!remember(data)) throw new Error("El navegador se quedó sin espacio. En modo de prueba usa pocas fotos.");
        return;
      }
      var rows = check(await db.from("sitio").upsert({ id: 1, contenido: data }).select("id"));
      if (!rows.length) throw new Error("Esta cuenta no tiene permiso para guardar.");
    },
    upload: async function (blob) {
      if (!online) return await new Promise(function (ok, fail) {
        var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = fail; r.readAsDataURL(blob);
      });
      var ext = blob.type === "image/webp" ? "webp" : "png";
      var name = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
      check(await db.storage.from("fotos").upload(name, blob, { contentType: blob.type, cacheControl: "31536000" }));
      return db.storage.from("fotos").getPublicUrl(name).data.publicUrl;
    }
  };
})();
