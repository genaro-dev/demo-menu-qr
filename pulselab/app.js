// PulseLab: tablero de tareas
// Todo el código está en un solo archivo, dividido en bloques con comentarios.

(() => {
  'use strict';

  // ---------- Configuración ----------
  const CLAVE_STORAGE = 'pulselab.tareas.v1';
  const URL_API = 'https://jsonplaceholder.typicode.com/todos?_limit=5';
  const CATEGORIAS = ['Diseño', 'Código', 'Contenido', 'Pruebas'];
  const PRIORIDADES = ['Baja', 'Media', 'Alta'];

  // Tareas de ejemplo (también sirven de respaldo si la API falla)
  const DEMO = [
    { titulo: 'Diseñar la portada del sitio', categoria: 'Diseño', prioridad: 'Alta', completada: false },
    { titulo: 'Maquetar el menú con HTML y CSS', categoria: 'Código', prioridad: 'Media', completada: true },
    { titulo: 'Escribir los textos de inicio', categoria: 'Contenido', prioridad: 'Baja', completada: false },
    { titulo: 'Probar la página en el celular', categoria: 'Pruebas', prioridad: 'Alta', completada: false },
  ];

  // ---------- Estado ----------
  let tareas = [];
  const filtros = { estado: 'todas', categoria: 'todas', texto: '' };

  // ---------- Referencias al DOM ----------
  const $ = (id) => document.getElementById(id);
  const el = {
    form: $('formTarea'), titulo: $('titulo'), categoria: $('categoria'), prioridad: $('prioridad'),
    errorTitulo: $('errorTitulo'), lista: $('lista'), vacio: $('vacio'), aviso: $('aviso'),
    pendientes: $('cuentaPendientes'), completadas: $('cuentaCompletadas'),
    barra: $('barraProgreso'), porcentaje: $('porcentaje'), stats: $('statsCategorias'),
    filtroCategoria: $('filtroCategoria'), buscador: $('buscador'),
    btnApi: $('btnApi'), btnReset: $('btnReset'), btnLimpiar: $('btnLimpiar'),
  };

  // ---------- Utilidades ----------
  const nuevoId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

  function crearTarea(datos) {
    return {
      id: nuevoId(),
      titulo: String(datos.titulo).trim().slice(0, 80),
      categoria: CATEGORIAS.includes(datos.categoria) ? datos.categoria : 'Pruebas',
      prioridad: PRIORIDADES.includes(datos.prioridad) ? datos.prioridad : 'Media',
      completada: Boolean(datos.completada),
    };
  }

  function mostrarAviso(mensaje) {
    el.aviso.textContent = mensaje;
    el.aviso.hidden = !mensaje;
  }

  // ---------- Persistencia (localStorage) ----------
  function guardar() {
    try {
      localStorage.setItem(CLAVE_STORAGE, JSON.stringify(tareas));
    } catch (e) {
      // Si el navegador bloquea el almacenamiento, la app sigue funcionando sin guardar
    }
  }

  function cargar() {
    try {
      const crudo = localStorage.getItem(CLAVE_STORAGE);
      if (crudo) {
        const datos = JSON.parse(crudo);
        if (Array.isArray(datos)) {
          // Se vuelve a validar cada tarea por si el dato guardado fue alterado
          return datos.filter((t) => t && typeof t.titulo === 'string').map((t) => ({ ...crearTarea(t), id: String(t.id || nuevoId()) }));
        }
      }
    } catch (e) {
      // Datos dañados: se parte de la demo
    }
    return DEMO.map(crearTarea);
  }

  // ---------- Render ----------
  function tareasVisibles() {
    const texto = filtros.texto.toLowerCase();
    return tareas.filter((t) => {
      if (filtros.estado === 'pendientes' && t.completada) return false;
      if (filtros.estado === 'completadas' && !t.completada) return false;
      if (filtros.categoria !== 'todas' && t.categoria !== filtros.categoria) return false;
      if (texto && !t.titulo.toLowerCase().includes(texto)) return false;
      return true;
    });
  }

  function crearTarjeta(t) {
    // Se usa createElement y textContent: el texto del usuario nunca se interpreta como HTML
    const tarjeta = document.createElement('article');
    tarjeta.className = `tarjeta prio-${t.prioridad.toLowerCase()}${t.completada ? ' hecha' : ''}`;
    tarjeta.dataset.id = t.id;

    const titulo = document.createElement('h3');
    titulo.textContent = t.titulo;

    const etiquetas = document.createElement('div');
    etiquetas.className = 'etiquetas';
    [t.categoria, `Prioridad ${t.prioridad}`].forEach((txt) => {
      const e = document.createElement('span');
      e.className = 'etiqueta';
      e.textContent = txt;
      etiquetas.appendChild(e);
    });

    const acciones = document.createElement('div');
    acciones.className = 'acciones-tarjeta';

    const btnHecha = document.createElement('button');
    btnHecha.type = 'button';
    btnHecha.className = 'btn';
    btnHecha.dataset.accion = 'alternar';
    btnHecha.textContent = t.completada ? 'Reabrir' : 'Completar';

    const selPrio = document.createElement('select');
    selPrio.dataset.accion = 'prioridad';
    selPrio.setAttribute('aria-label', `Prioridad de ${t.titulo}`);
    PRIORIDADES.forEach((p) => {
      const o = document.createElement('option');
      o.textContent = p;
      o.selected = p === t.prioridad;
      selPrio.appendChild(o);
    });

    const btnBorrar = document.createElement('button');
    btnBorrar.type = 'button';
    btnBorrar.className = 'btn btn-peligro';
    btnBorrar.dataset.accion = 'eliminar';
    btnBorrar.textContent = 'Eliminar';

    acciones.append(btnHecha, selPrio, btnBorrar);
    tarjeta.append(titulo, etiquetas, acciones);
    return tarjeta;
  }

  function renderLista() {
    const visibles = tareasVisibles();
    el.lista.replaceChildren(...visibles.map(crearTarjeta));

    if (visibles.length === 0) {
      el.vacio.hidden = false;
      el.vacio.textContent = tareas.length === 0
        ? 'Todavía no hay tareas. Agregá la primera desde el formulario.'
        : 'No hay tareas que coincidan con los filtros.';
    } else {
      el.vacio.hidden = true;
    }
  }

  function renderResumen() {
    const hechas = tareas.filter((t) => t.completada).length;
    const total = tareas.length;
    const pct = total ? Math.round((hechas / total) * 100) : 0;
    el.pendientes.textContent = total - hechas;
    el.completadas.textContent = hechas;
    el.porcentaje.textContent = pct;
    el.barra.style.width = `${pct}%`;

    el.stats.replaceChildren(...CATEGORIAS.map((c) => {
      const li = document.createElement('li');
      const nombre = document.createElement('span');
      nombre.textContent = c;
      const cant = document.createElement('strong');
      cant.textContent = tareas.filter((t) => t.categoria === c).length;
      li.append(nombre, cant);
      return li;
    }));
  }

  function actualizar() {
    guardar();
    renderResumen();
    renderLista();
  }

  // ---------- Acciones ----------
  function agregarTarea(evento) {
    evento.preventDefault();
    const titulo = el.titulo.value.trim();
    if (!titulo) {
      el.errorTitulo.hidden = false;
      el.titulo.setAttribute('aria-invalid', 'true');
      el.titulo.focus();
      return;
    }
    el.errorTitulo.hidden = true;
    el.titulo.removeAttribute('aria-invalid');
    tareas.unshift(crearTarea({ titulo, categoria: el.categoria.value, prioridad: el.prioridad.value }));
    el.form.reset();
    el.prioridad.value = 'Media';
    el.titulo.focus();
    actualizar();
  }

  // Delegación de eventos: un solo listener para todas las tarjetas
  function clicEnLista(evento) {
    const boton = evento.target.closest('button[data-accion]');
    const tarjeta = evento.target.closest('.tarjeta');
    if (!boton || !tarjeta) return;
    const id = tarjeta.dataset.id;
    if (boton.dataset.accion === 'alternar') {
      const t = tareas.find((x) => x.id === id);
      if (t) t.completada = !t.completada;
    } else if (boton.dataset.accion === 'eliminar') {
      tareas = tareas.filter((x) => x.id !== id);
    }
    actualizar();
  }

  function cambioEnLista(evento) {
    const sel = evento.target.closest('select[data-accion="prioridad"]');
    const tarjeta = evento.target.closest('.tarjeta');
    if (!sel || !tarjeta) return;
    const t = tareas.find((x) => x.id === tarjeta.dataset.id);
    if (t && PRIORIDADES.includes(sel.value)) t.prioridad = sel.value;
    actualizar();
  }

  function limpiarCompletadas() {
    tareas = tareas.filter((t) => !t.completada);
    actualizar();
  }

  function restablecerDemo() {
    if (!window.confirm('Esto borra tus tareas y vuelve a la demo. ¿Seguir?')) return;
    tareas = DEMO.map(crearTarea);
    mostrarAviso('');
    actualizar();
  }

  // Carga de tareas desde una API pública con fetch, async/await y JSON
  async function cargarDesdeApi() {
    el.btnApi.disabled = true;
    el.btnApi.textContent = 'Cargando...';
    mostrarAviso('');
    try {
      const respuesta = await fetch(URL_API);
      if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);
      const datos = await respuesta.json();
      if (!Array.isArray(datos)) throw new Error('Formato inesperado');
      const nuevas = datos.map((d, i) => crearTarea({
        titulo: d.title,
        categoria: CATEGORIAS[i % CATEGORIAS.length],
        prioridad: PRIORIDADES[i % PRIORIDADES.length],
        completada: d.completed,
      }));
      tareas = [...nuevas, ...tareas];
      mostrarAviso(`Se cargaron ${nuevas.length} tareas desde la API.`);
    } catch (error) {
      // Respaldo local si no hay conexión o la API falla
      const respaldo = DEMO.slice(0, 3).map((d) => crearTarea({ ...d, titulo: `${d.titulo} (local)` }));
      tareas = [...respaldo, ...tareas];
      mostrarAviso('No se pudo conectar con la API. Se agregaron tareas de ejemplo locales.');
    } finally {
      el.btnApi.disabled = false;
      el.btnApi.textContent = 'Cargar datos de ejemplo (API)';
      actualizar();
    }
  }

  // ---------- Filtros ----------
  function configurarFiltros() {
    document.querySelectorAll('.chip[data-estado]').forEach((chip) => {
      chip.addEventListener('click', () => {
        filtros.estado = chip.dataset.estado;
        document.querySelectorAll('.chip[data-estado]').forEach((c) => c.classList.toggle('activo', c === chip));
        renderLista();
      });
    });
    el.filtroCategoria.addEventListener('change', () => { filtros.categoria = el.filtroCategoria.value; renderLista(); });
    el.buscador.addEventListener('input', () => { filtros.texto = el.buscador.value.trim(); renderLista(); });
  }

  // ---------- Inicio ----------
  function iniciar() {
    tareas = cargar();
    el.form.addEventListener('submit', agregarTarea);
    el.lista.addEventListener('click', clicEnLista);
    el.lista.addEventListener('change', cambioEnLista);
    el.btnApi.addEventListener('click', cargarDesdeApi);
    el.btnReset.addEventListener('click', restablecerDemo);
    el.btnLimpiar.addEventListener('click', limpiarCompletadas);
    configurarFiltros();
    actualizar();
  }

  iniciar();
})();
