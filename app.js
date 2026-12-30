import {
  buscarArchivoDrive,
  crearArchivoDrive,
  leerArchivoDrive,
  guardarArchivoDrive,
} from "./driveStore.js";

const CLIENT_ID = "177041378798-u3jejkun9dammgogtub0aapkh2q2ua3n.apps.googleusercontent.com";

const btnGoogle = document.getElementById("btn-google");
const estadoAuth = document.getElementById("estado-auth");
const mensajeBienvenida = document.getElementById("mensaje-bienvenida");
const panelListas = document.getElementById("panel-listas");
const estadoGuardado = document.getElementById("estado-guardado");
const totalEstimado = document.getElementById("total-estimado");
const formItem = document.getElementById("form-item");
const inputItem = document.getElementById("input-item");
const listaItems = document.getElementById("lista-items");

let tokenClient;
let archivoId = null;
let accessToken = null;
let estadoDatos = { version: 1, items: [] };

function formatearMoneda(valor) {
  if (valor === null || valor === undefined || valor === "" || Number.isNaN(Number(valor))) {
    return "";
  }
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(valor));
}

function actualizarTotal() {
  const total = estadoDatos.items.reduce((acc, item) => acc + (Number(item.precio) || 0), 0);
  totalEstimado.textContent = `Total: ${formatearMoneda(total) || "$0"}`;
}

function renderizarLista() {
  listaItems.innerHTML = "";

  for (const item of estadoDatos.items) {
    const tr = document.createElement("tr");
    if (item.hecho) tr.classList.add("fila-hecha");

    const tdCheck = document.createElement("td");
    tdCheck.className = "col-check";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(item.hecho);
    checkbox.addEventListener("change", async () => {
      item.hecho = checkbox.checked;
      renderizarLista();
      await persistirCambios();
    });
    tdCheck.appendChild(checkbox);

    const tdTexto = document.createElement("td");
    tdTexto.className = "col-item";
    tdTexto.textContent = item.texto;

    const tdPrecio = document.createElement("td");
    tdPrecio.className = "col-precio";
    tdPrecio.textContent = formatearMoneda(item.precio);

    const tdAcciones = document.createElement("td");
    tdAcciones.className = "col-acciones";

    const grupo = document.createElement("div");
    grupo.className = "acciones-grupo";

    const btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.className = "btn-mini";
    btnEditar.textContent = "editar";
    btnEditar.addEventListener("click", async () => {
      const nuevoTexto = prompt("Descripción del ítem:", item.texto);
      if (nuevoTexto === null) return;

      const textoLimpio = nuevoTexto.trim();
      if (!textoLimpio) return;

      const valorActual = item.precio ?? "";
      const nuevoPrecio = prompt(
        "Precio (déjalo en blanco si aún no lo sabes):",
        String(valorActual)
      );
      if (nuevoPrecio === null) return;

      const precioTexto = nuevoPrecio.trim();
      if (precioTexto === "") {
        item.precio = null;
      } else {
        const normalizado = precioTexto.replace(/\./g, "").replace(",", ".");
        const num = Number(normalizado);
        if (Number.isNaN(num) || num < 0) {
          alert("Precio no válido. Déjalo en blanco o escribe un número.");
          return;
        }
        item.precio = num;
      }

      item.texto = textoLimpio;
      renderizarLista();
      await persistirCambios();
    });

    const btnBorrar = document.createElement("button");
    btnBorrar.type = "button";
    btnBorrar.className = "btn-mini eliminar";
    btnBorrar.textContent = "Eliminar";
    btnBorrar.addEventListener("click", async () => {
      estadoDatos.items = estadoDatos.items.filter((x) => x.id !== item.id);
      renderizarLista();
      await persistirCambios();
    });

    grupo.append(btnEditar, btnBorrar);
    tdAcciones.appendChild(grupo);

    tr.append(tdCheck, tdTexto, tdPrecio, tdAcciones);
    listaItems.appendChild(tr);
  }

  actualizarTotal();
}

async function persistirCambios() {
  if (!accessToken || !archivoId) return;
  estadoGuardado.textContent = "Guardando en Drive...";
  await guardarArchivoDrive(accessToken, archivoId, estadoDatos);
  estadoGuardado.textContent = "Guardado en Drive";
}

window.addEventListener("load", () => {
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: "openid email profile https://www.googleapis.com/auth/drive.file",
    error_callback: () => {
      btnGoogle.disabled = false;
      estadoAuth.textContent = "Inicio de sesión cancelado. Puedes intentarlo de nuevo.";
    },
    callback: async (response) => {
      if (response.error) {
        estadoAuth.textContent = "Error al iniciar sesión: " + response.error;
        btnGoogle.disabled = false;
        return;
      }

      accessToken = response.access_token;
      estadoAuth.textContent = "Conectando tu cuenta...";

      const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const user = await res.json();

      let archivo = await buscarArchivoDrive(accessToken);
      if (!archivo) {
        archivo = await crearArchivoDrive(accessToken);
      }
      archivoId = archivo.id;

      const datos = await leerArchivoDrive(accessToken, archivoId);
      estadoDatos = {
        version: datos?.version || 1,
        items: Array.isArray(datos?.items) ? datos.items : [],
      };

      const nombre = user.given_name || user.name || "usuario";
      estadoAuth.textContent = `Hola ${nombre}, es un gusto saludarte.`;
      mensajeBienvenida.textContent =
        "A continuación encontrarás las listas para crear, modificar y compartir.";
      btnGoogle.hidden = true;
      panelListas.hidden = false;

      renderizarLista();
      estadoGuardado.textContent = "Sincronizado con Drive";
    },
  });
});

formItem.addEventListener("submit", async (e) => {
  e.preventDefault();
  const texto = inputItem.value.trim();
  if (!texto) return;

  estadoDatos.items.push({
    id: crypto.randomUUID(),
    texto,
    precio: null,
    hecho: false,
  });

  inputItem.value = "";
  inputItem.focus();

  renderizarLista();
  await persistirCambios();
});

btnGoogle.addEventListener("click", () => {
  btnGoogle.disabled = true;
  estadoAuth.textContent = "Abriendo inicio de sesión de Google...";
  tokenClient.requestAccessToken();
});