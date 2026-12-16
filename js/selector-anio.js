(function () {
  var ANIOS_INICIALES = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036];
  var BASE_POR_DEFECTO = 2026;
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

  var bloque = document.createElement('div');
  bloque.id = 'bloque-anio';
  bloque.style.cssText = 'position:fixed;top:8px;right:8px;z-index:9999;background:#fff;border:1px solid #ccc;border-radius:6px;padding:6px 10px;font:14px sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.2)';
  bloque.innerHTML = '<label for="selector-anio">Año: </label><select id="selector-anio"></select> <button type="button" id="btn-base">Fijar como año base</button> <span id="info-base"></span>';
  document.body.appendChild(bloque);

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
