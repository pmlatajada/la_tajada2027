/* La Tajada 2027 · año base y cambio de ejercicio
   Archivo que faltaba en el repositorio (js/selector-anio.js): la web lo pedía y recibía un 404,
   por eso el selector de año y el botón "Fijar como año base" no hacían nada.
   Implementa el ejercicio completo:
     - cada año tiene su propia lista de socios y sus propios pagos;
     - un año nuevo se copia del año base (socios y tarifas) con los pagos a cero;
     - antes de copiar se mira la nube: si el ejercicio ya existe, se carga y no se pisa;
     - los identificadores de cada socio quedan dentro del tramo de su año;
     - el ejercicio nuevo se guarda al momento.
   No toca el index.html ni los datos ya guardados de otros años. */

(function () {
  'use strict';

  var NUEVO = 'nuevo';
  var enlazado = false;

  /* ---------- utilidades del año ---------- */

  function esAnio(n) {
    if (typeof anioValido === 'function') { try { return anioValido(n); } catch (e) {} }
    return typeof n === 'number' && isFinite(n) && Math.floor(n) === n && n >= 2000 && n <= 2100;
  }

  function anioIdBase() {
    try { if (typeof ANIO_ID_BASE !== 'undefined' && esAnio(ANIO_ID_BASE)) return ANIO_ID_BASE; } catch (e) {}
    return 2027;
  }

  function baseActual() {
    var guardado = NaN;
    try { guardado = parseInt(localStorage.getItem('anioBase'), 10); } catch (e) {}
    return esAnio(guardado) ? guardado : anioIdBase();
  }

  function anioMostrado() {
    var y = parseInt(window.anioDatos, 10);
    if (!esAnio(y)) { try { y = parseInt(anioDatos, 10); } catch (e) { y = NaN; } }
    return esAnio(y) ? y : baseActual();
  }

  function limiteId() {
    try { if (typeof ID_TRAMO === 'number' && ID_TRAMO > 1) return ID_TRAMO; } catch (e) {}
    return 100000;
  }

  function esIdValido(n) {
    return typeof n === 'number' && isFinite(n) && Math.floor(n) === n && n >= 1 && n < limiteId();
  }

  function caja() { return document.getElementById('selector-anio'); }
  function botonBase() { return document.getElementById('btn-base'); }
  function etiqueta() { return document.getElementById('info-base'); }

  function avisar(titulo, msg, kind) {
    if (typeof window.showToast === 'function') {
      try { window.showToast({ kind: kind || 'ok', title: titulo, msg: msg, ttl: 4500 }); return; } catch (e) {}
    }
    if (window.console && console.log) console.log(titulo + ' · ' + msg);
  }

  function limpiarDuplicados() {
    var bloques = document.querySelectorAll('#bloque-anio');
    for (var i = bloques.length - 1; i >= 1; i--) {
      if (bloques[i] && bloques[i].parentNode) bloques[i].parentNode.removeChild(bloques[i]);
    }
  }

  /* ---------- ejercicio: copia y cálculo ---------- */

  /* Un socio pasa al ejercicio nuevo con sus datos y sus tarifas (cuota y mantenimiento),
     y con todo lo que es de ese año a cero: pagos, cena y asistencia. */
  function filaNuevoEjercicio(fila) {
    var nueva = Object.assign({}, fila);
    delete nueva._sid;
    nueva.recibido = 0;
    nueva.sabado = 0;
    nueva.domingo = 0;
    nueva.lunes = 0;
    nueva.cenaSabado = 0;
    nueva.importeCena = 0;
    nueva.pagoCena = null;
    nueva.fechaPagoMant = null;
    nueva.fechaPagoCuota = null;
    return nueva;
  }

  /* De dónde se copian los socios: el año base elegido y, si no tiene datos, el año original. */
  function origenEjercicio(destino) {
    var candidatos = [baseActual(), anioIdBase()];
    for (var i = 0; i < candidatos.length; i++) {
      var a = candidatos[i];
      if (a === destino) continue;
      var lista = null;
      try { lista = leerDatosAnio(a); } catch (e) { lista = null; }
      if (lista && lista.length) return lista;
    }
    try {
      var emb = datosEmbebidos(anioIdBase());
      if (emb && emb.length) return emb;
    } catch (e) {}
    return [];
  }

  /* El id de un socio vive dentro del tramo del año (id de nube = id + desplazamiento).
     Si se sale del tramo o se repite, la fila no vuelve de la nube: se recoloca aquí. */
  function normalizarIds(lista) {
    var ocupado = Object.create(null);
    var sueltas = [];
    var maximo = 0;
    lista.forEach(function (d) {
      var n = Number(d && d.id);
      if (esIdValido(n) && !ocupado[n]) {
        ocupado[n] = true;
        if (n > maximo) maximo = n;
      } else {
        sueltas.push(d);
      }
    });
    var libre = maximo + 1;
    sueltas.forEach(function (d) {
      while (ocupado[libre]) libre++;
      ocupado[libre] = true;
      d.id = libre;
      libre++;
    });
    return lista;
  }

  function volverA(anterior) {
    window.anioDatos = anterior;
    try {
      anioDatos = anterior;
      localStorage.setItem('lt27_anio_actual', String(anterior));
    } catch (e) {}
    var lista = null;
    try { lista = leerDatosAnio(anterior); } catch (e) { lista = null; }
    data = lista && lista.length ? lista : [];
    render();
    pintar();
  }

  /* Cambio de ejercicio. Sustituye al del index.html para que el cálculo sea el correcto. */
  async function cambiarEjercicio(nuevo) {
    if (!esAnio(nuevo)) { pintar(); return; }
    var anterior = anioMostrado();
    if (nuevo === anterior) { pintar(); return; }

    guardarDatosAnio(anioDatos, data); /* no perder el ejercicio que se deja */
    try { clearTimeout(cloudTimer); } catch (e) {}

    window.anioDatos = nuevo;
    try {
      anioDatos = nuevo;
      localStorage.setItem('lt27_anio_actual', String(nuevo));
      cloudDirty = false;
      history = [];
      sessionEdits = 0;
      if (selected && selected.clear) selected.clear();
    } catch (e) { if (window.console) console.error(e); }
    data = [];
    pintar();

    var lista = null;
    try { lista = leerDatosAnio(nuevo); } catch (e) { lista = null; }
    var habiaLocal = !!(lista && lista.length);

    var deNube = false;

    if (!lista || !lista.length) {
      var hayNube = false;
      try { hayNube = !!(typeof CLOUD !== 'undefined' && CLOUD && CLOUD.enabled); } catch (e) { hayNube = false; }

      if (hayNube) {
        var filas = null;
        var fallo = false;
        try { filas = await fetchCloudRows(nuevo); } catch (e) { fallo = true; }
        if (fallo) {
          volverA(anterior);
          avisar('Sin conexión', 'No he podido comprobar el ejercicio ' + nuevo + '. Vuelve a intentarlo con conexión.', 'err');
          return;
        }
        if (filas && filas.length) {
          lista = filas;
          deNube = true;
        }
      }

      if (!lista || !lista.length) {
        lista = origenEjercicio(nuevo).map(filaNuevoEjercicio);
        if (!lista.length) {
          volverA(anterior);
          avisar('Sin socios', 'No hay datos que copiar: fija antes un año base con socios.', 'err');
          return;
        }
      }
    }

    lista = normalizarIds(lista);
    lista.forEach(function (d) { if (d.recibido == null) d.recibido = 0; });
    data = lista;

    try {
      changeLog = JSON.parse(localStorage.getItem(claveLog(nuevo)) || '[]') || [];
    } catch (e) { changeLog = []; }

    guardarDatosAnio(nuevo, data);
    render();
    pintar();

    if (habiaLocal) {
      /* Ejercicio que ya existía: se refresca desde la nube sin perder lo de este equipo. */
      try {
        var refrescado = await loadFromCloud(nuevo);
        if (refrescado) render();
      } catch (e) {}
    }

    var guardadoNube = false;
    if (!deNube) {
      /* Un ejercicio nuevo se guarda ya: si no, en otro equipo aparece vacío. */
      try {
        cloudDirty = true;
        await saveToCloud();
        guardadoNube = !cloudDirty;
      } catch (e) { guardadoNube = false; }
    }

    var detalle;
    if (deNube) detalle = 'Cargado de la nube · ' + data.length + ' socios';
    else if (guardadoNube) detalle = 'Copiado del año base y guardado · ' + data.length + ' socios';
    else detalle = 'Copiado del año base (guardado en este equipo) · ' + data.length + ' socios';
    avisar('Ejercicio ' + nuevo, detalle, 'ok');
    setTimeout(pintar, 600);
  }

  /* ---------- año base ---------- */

  function alFijarBase() {
    var actual = anioMostrado();
    var lista = null;
    try { lista = leerDatosAnio(actual); } catch (e) { lista = null; }
    var enMemoria = 0;
    try { enMemoria = Array.isArray(data) ? data.length : 0; } catch (e) { enMemoria = 0; }
    if (!enMemoria && (!lista || !lista.length)) {
      avisar('Sin socios', 'El año ' + actual + ' no tiene socios: no puede ser año base.', 'err');
      return;
    }
    try { localStorage.setItem('anioBase', String(actual)); } catch (e) {}
    pintar();
    avisar('Año base: ' + actual, 'Los ejercicios nuevos se copiarán de este año: socios y tarifas.', 'ok');
  }

  /* ---------- controles ---------- */

  function anios() {
    var sel = caja();
    var lista = [];
    if (sel) {
      for (var i = 0; i < sel.options.length; i++) {
        var v = parseInt(sel.options[i].value, 10);
        if (esAnio(v) && lista.indexOf(v) === -1) lista.push(v);
      }
    }
    var actual = anioMostrado();
    var base = baseActual();
    if (lista.indexOf(actual) === -1) lista.push(actual);
    if (lista.indexOf(base) === -1) lista.push(base);
    return lista.sort(function (a, b) { return a - b; });
  }

  function pintar() {
    var sel = caja();
    if (!sel) return;
    var actual = anioMostrado();
    var base = baseActual();

    var nuevo = sel.querySelector('option[value="' + NUEVO + '"]');
    if (!nuevo) {
      nuevo = document.createElement('option');
      nuevo.value = NUEVO;
      nuevo.textContent = '+ Añadir año...';
    }
    var lista = anios();
    while (sel.firstChild) sel.removeChild(sel.firstChild);
    for (var i = 0; i < lista.length; i++) {
      var op = document.createElement('option');
      op.value = String(lista[i]);
      op.textContent = String(lista[i]);
      sel.appendChild(op);
    }
    sel.appendChild(nuevo);
    sel.value = String(actual);

    var btn = botonBase();
    if (btn) {
      btn.disabled = actual === base;
      btn.textContent = 'Fijar como año base';
      btn.title = actual === base
        ? 'Este año ya es el año base'
        : 'Copiar los socios y las tarifas de ' + actual + ' a los ejercicios nuevos';
    }

    var inf = etiqueta();
    if (inf) {
      inf.setAttribute('aria-live', 'polite');
      inf.textContent = actual === base ? '(año base)' : '(año base: ' + base + ')';
    }
  }

  function irA(anio) {
    if (!esAnio(anio)) { pintar(); return; }
    if (anio === anioMostrado()) { pintar(); return; }
    try {
      document.dispatchEvent(new CustomEvent('cambioAnio', { detail: anio }));
    } catch (e) {
      var ev = document.createEvent('CustomEvent');
      ev.initCustomEvent('cambioAnio', true, false, anio);
      document.dispatchEvent(ev);
    }
    pintar();
    setTimeout(pintar, 600);
  }

  function alCambiarAnio() {
    var sel = caja();
    if (!sel) return;
    if (sel.value === NUEVO) {
      var respuesta = window.prompt('¿Qué año quieres añadir? Por ejemplo: 2037', '');
      if (respuesta === null) { pintar(); return; }
      var n = parseInt(respuesta, 10);
      if (!esAnio(n)) {
        avisar('Año no válido', 'Escribe un año entre 2000 y 2100.', 'err');
        pintar();
        return;
      }
      irA(n);
      return;
    }
    irA(parseInt(sel.value, 10));
  }

  function iniciar() {
    limpiarDuplicados();
    if (!enlazado) {
      var sel = caja();
      var btn = botonBase();
      if (sel) sel.addEventListener('change', alCambiarAnio);
      if (btn) btn.addEventListener('click', alFijarBase);
      enlazado = !!(sel || btn);
    }
    pintar();
  }

  /* Instala la lógica del ejercicio después del código de la página (que se carga después). */
  function instalar() {
    iniciar();
    window.cambiarAnioDatos = cambiarEjercicio;
    window.fijarAnioBase = alFijarBase;
    window.tajadaAnio = {
      actual: anioMostrado,
      base: baseActual,
      ir: irA,
      fijarBase: alFijarBase
    };
  }

  window.fijarAnioMostrado = function () { pintar(); };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', instalar);
  } else {
    instalar();
  }
  window.addEventListener('load', instalar);
  setTimeout(instalar, 300);
  setTimeout(instalar, 1500);
})();
