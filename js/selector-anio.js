(function () {
  var INICIO = 2026, FIN = 2036, BASE_POR_DEFECTO = 2026;
  function valido(n) { return Number.isInteger(n) && n >= INICIO && n <= FIN; }

  var bloque = document.createElement('div');
  bloque.id = 'bloque-anio';
  bloque.style.cssText = 'position:fixed;top:8px;right:8px;z-index:9999;background:#fff;border:1px solid #ccc;border-radius:6px;padding:6px 10px;font:14px sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.2)';
  bloque.innerHTML = '<label for="selector-anio">Año: </label><select id="selector-anio"></select> <button type="button" id="btn-base">Fijar como año base</button> <span id="info-base"></span>';
  document.body.appendChild(bloque);

  var select = document.getElementById('selector-anio');
  var btnBase = document.getElementById('btn-base');
  var info = document.getElementById('info-base');

  for (var a = INICIO; a <= FIN; a++) select.add(new Option(a, a));

  var base = parseInt(localStorage.getItem('anioBase'), 10);
  if (!valido(base)) base = BASE_POR_DEFECTO;
  window.anioBase = base;
  window.anioActual = base;
  select.value = base;

  function actualizar() {
    var esBase = window.anioActual === window.anioBase;
    btnBase.disabled = esBase;
    info.textContent = esBase ? '(año base)' : '(año base: ' + window.anioBase + ')';
  }

  select.addEventListener('change', function () {
    window.anioActual = parseInt(select.value, 10);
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
