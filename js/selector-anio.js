(function () {
  var ANIOS_INICIALES = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036];
  var BASE_POR_DEFECTO = 2027;
  var MIN = 2000, MAX = 2100;
  var OPCION_NUEVO = 'nuevo';

  function valido(n) { return Number.isInteger(n) && n >= MIN && n <= MAX; }

  function leerLista() {
    try {
      var l = JSON.parse(localStorage.getItem('aniosLista'));
      if (Array.isArray(l)) {
        l = l.filter(valido);
        if (l.length) return l;
      }
    } catch (e) {}
    return ANIOS_INICIALES.slice();
  }

  var anios = leerLista();
  function guardarLista() {
    anios.sort(function (a, b) { return a - b; });
    localStorage.setItem('aniosLista', JSON.stringify(anios));
  }

  // Quitar copias estáticas de la barra que vengan incrustadas en la página guardada.
  // Se repite tras cargar el documento porque la copia puede estar más abajo en el HTML.
  function limpiarBarras() {
    var copias = document.querySelectorAll('#bloque-anio');
    for (var i = 0; i < copias.length; i++) {
      if (copias[i].getAttribute('data-vivo') !== '1' && copias[i].parentNode) {
        copias[i].parentNode.removeChild(copias[i]);
      }
    }
  }
  limpiarBarras();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', limpiarBarras);
  }
  setTimeout(limpiarBarras, 0);
  setTimeout(limpiarBarras, 300);
  setTimeout(limpiarBarras, 1500);

  var bloque = document.createElement('div');
  bloque.id = 'bloque-anio';
  bloque.setAttribute('data-vivo', '1');
  bloque.style.cssText = 'position:fixed;top:8px;right:8px;z-index:9999;background:#fff;border:1px solid #ccc;border-radius:6px;padding:6px 10px;font:14px sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.2)';
  bloque.innerHTML = '<label for="selector-anio">Año: </label><select id="selector-anio"></select> <button type="button" id="btn-base">Fijar como año base</button> <span id="info-base"></span>';
  // Se ancla a la raíz del documento: el body lleva transform y arrastraría la barra al hacer scroll
  document.documentElement.appendChild(bloque);

  var select = document.getElementById('selector-anio');
  var btnBase = document.getElementById('btn-base');
  var info = document.getElementById('info-base');

  function pintar(seleccion) {
    select.innerHTML = '';
    anios.forEach(function (a) { select.add(new Option(a, a)); });
    select.add(new Option('+ Añadir año...', OPCION_NUEVO));
    select.value = String(seleccion);
  }

  var base = parseInt(localStorage.getItem('anioBase'), 10);
  if (!valido(base) || anios.indexOf(base) === -1) base = BASE_POR_DEFECTO;
  if (anios.indexOf(base) === -1) { anios.push(base); guardarLista(); }
  window.anioBase = base;
  window.anioActual = base;
  pintar(base);

  window.fijarAnioMostrado = function (a) {
    if (!valido(a)) return;
    if (anios.indexOf(a) === -1) { anios.push(a); guardarLista(); }
    pintar(a);
    window.anioActual = a;
    actualizar();
  };

  function actualizar() {
    var esBase = window.anioActual === window.anioBase;
    btnBase.disabled = esBase;
    info.textContent = esBase ? '(año base)' : '(año base: ' + window.anioBase + ')';
  }

  select.addEventListener('change', function () {
    if (select.value === OPCION_NUEVO) {
      var txt = window.prompt('¿Qué año quieres añadir? (' + MIN + '-' + MAX + ')');
      var n = parseInt(txt, 10);
      if (txt === null || !valido(n)) {
        if (txt !== null) window.alert('Año no válido.');
        select.value = String(window.anioActual);
        return;
      }
      if (anios.indexOf(n) === -1) {
        anios.push(n);
        guardarLista();
      }
      pintar(n);
      window.anioActual = n;
    } else {
      window.anioActual = parseInt(select.value, 10);
    }
    actualizar();
    document.dispatchEvent(new CustomEvent('cambioAnio', { detail: window.anioActual }));
  });

  btnBase.addEventListener('click', function () {
    window.anioBase = window.anioActual;
    localStorage.setItem('anioBase', window.anioBase);
    actualizar();
    document.dispatchEvent(new CustomEvent('cambioAnioBase', { detail: window.anioBase }));
  });

  actualizar();
})();

(function () {
  var HASH_VER = 'f285174468cbce8657478654893edf3b0b3485e5c155db5ee743c4065f57d84c';
  var HASH_EDITAR = '06b7924a8eeee3e7c69706e8e3e6d194be43b6c1f9fcf16eaf71c1b56423b8e4';
  var BLOQUEAR = /elimin|borr|a[ñn]ad|nuev|edit|guard|publicar|import|restaur|duplic|agreg|quitar|vaciar|suprim/i;
  var BORRADO = /elimin|borr|quitar|suprim|vaciar/i;
  window.modoAcceso = null;

  function sha256(t) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }

  var ov = document.createElement('div');
  ov.id = 'overlay-acceso';
  ov.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#f4f4f4;display:flex;align-items:center;justify-content:center;font:15px sans-serif';
  ov.innerHTML = '<form id="form-acceso" style="background:#fff;padding:24px 28px;border-radius:10px;box-shadow:0 2px 12px rgba(0,0,0,.25);min-width:280px">' +
    '<h2 style="margin:0 0 14px;font-size:1.2rem">La Tajada</h2>' +
    '<label style="display:block;margin-bottom:6px"><input type="radio" name="modo-acceso" value="ver" checked> Visualizar</label>' +
    '<label style="display:block;margin-bottom:12px"><input type="radio" name="modo-acceso" value="editar"> Modificar</label>' +
    '<input type="password" id="pass-acceso" placeholder="Contraseña" autocomplete="off" style="width:100%;box-sizing:border-box;padding:8px;margin-bottom:10px">' +
    '<div id="err-acceso" style="color:#b00020;min-height:1.2em;margin-bottom:8px"></div>' +
    '<button type="submit" style="padding:8px 16px">Entrar</button></form>';
  document.body.appendChild(ov);

  var form = document.getElementById('form-acceso');
  var pass = document.getElementById('pass-acceso');
  var err = document.getElementById('err-acceso');
  setTimeout(function () { pass.focus(); }, 50);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!window.crypto || !crypto.subtle) { err.textContent = 'Este navegador no permite validar la contraseña.'; return; }
    var modo = form.elements['modo-acceso'].value;
    var esperado = modo === 'editar' ? HASH_EDITAR : HASH_VER;
    sha256(pass.value).then(function (h) {
      if (h !== esperado) { err.textContent = 'Contraseña incorrecta.'; pass.select(); return; }
      window.modoAcceso = modo;
      document.body.classList.add(modo === 'editar' ? 'modo-editar' : 'modo-ver');
      ov.remove();
      document.dispatchEvent(new CustomEvent('cambioModo', { detail: modo }));
    });
  });

  document.addEventListener('click', function (e) {
    if (window.modoAcceso === 'editar' || !window.modoAcceso) return;
    var el = e.target.closest ? e.target.closest('button, a, [onclick], input[type=checkbox], input[type=file]') : null;
    if (!el || el.closest('#bloque-anio')) return;
    var txt = (el.textContent || '') + ' ' + (el.title || '') + ' ' + (el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : '');
    if (BLOQUEAR.test(txt)) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      window.alert('Modo solo lectura. Vuelve a entrar con la opción Modificar.');
    }
  }, true);

  var origShow = window.showConfirm;
  if (typeof origShow === 'function') {
    window.showConfirm = function (msg, onOk, onCancel, titulo) {
      var t = String(titulo || '') + ' ' + String(msg || '');
      if (BORRADO.test(t) && !/publicar/i.test(String(titulo || ''))) {
        if (typeof onOk === 'function') onOk();
        return;
      }
      return origShow.apply(this, arguments);
    };
  }
  var origConfirm = window.confirm;
  window.confirm = function (m) {
    if (BORRADO.test(String(m || ''))) return true;
    return origConfirm.call(window, m);
  };
})();
