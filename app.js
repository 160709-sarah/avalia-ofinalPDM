// Registro do Service Worker
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .then(registro => {
      console.log("Service Worker registrado com sucesso:", registro);
    })
    .catch(erro => {
      console.error("Erro ao registrar Service Worker:", erro);
    });
}

// Status da conexão
function atualizarStatus() {
  const status = document.querySelector("#status");
  if (!status) return;

  if (navigator.onLine) {
    status.textContent = "Online";
    status.className = "online";
  } else {
    status.textContent = "Offline";
    status.className = "offline";
  }
}

window.addEventListener("online", atualizarStatus);
window.addEventListener("offline", atualizarStatus);
atualizarStatus();

// Montando cada item
function itemHTML(r) {
  if (r.pendente) {
    return `
      <div class="item-diario pendente">
        <div class="item-cabecalho">
          <span>${r.data}</span>
          <span>(aguardando envio)</span>
        </div>
        <div class="item-titulo">${r.localNome}</div>
        <p>${r.relato}</p>
      </div>`;
  }

  const mapa = r.local
    ? `<a href="${linkMapa(r.local)}" target="_blank">Ver no mapa</a>`
    : "";

  return `
    <div class="item-diario">
      <div class="item-cabecalho">
        <span>${r.data}</span>
      </div>
      <div class="item-titulo">${r.localNome}</div>
      <p>${r.relato}</p>
      <div class="item-acoes">
        ${mapa}
        <button data-texto="${r.data} - ${r.localNome}: ${r.relato}"
          onclick="compartilhar(this.dataset.texto)">Compartilhar</button>
        <button class="perigo" onclick="remover(${r.id})">Excluir</button>
      </div>
    </div>`;
}

// Exibindo na tela (index.html, locais.html e busca.html)
function mostrar() {
  const main = document.querySelector("#conteudo");
  const listaLocais = document.querySelector("#lista-locais");
  const resultadoBusca = document.querySelector("#resultado-busca");
  const campoBusca = document.querySelector("#campo-busca");

  return Promise.all([listar("registros"), listar("fila")])
    .then(([lista, fila]) => {
      const pendentes = fila
        .filter(op => op.tipo === "criar")
        .map(op => ({ ...op.dados, pendente: true }));

      const todos = lista.concat(pendentes)
        .sort((a, b) => b.data.localeCompare(a.data));

      if (main) {
        main.innerHTML = todos.length
          ? todos.map(itemHTML).join("")
          : "<p>Nenhum registro no diário ainda.</p>";
      }

      if (listaLocais) {
        const comGps = todos.filter(r => r.local);
        listaLocais.innerHTML = comGps.length
          ? comGps.map(r => `
              <div class="item-diario">
                <div class="item-cabecalho">
                  <span>${r.data}</span>
                  <span>Lat: ${r.local.lat.toFixed(4)} | Lon: ${r.local.lon.toFixed(4)}</span>
                </div>
                <div class="item-titulo">${r.localNome}</div>
                <div class="item-acoes">
                  <a href="${linkMapa(r.local)}" target="_blank">Abrir no OpenStreetMap</a>
                </div>
              </div>`).join("")
          : "<p>Nenhum local com GPS registrado ainda.</p>";
      }

      if (resultadoBusca) {
        const termo = campoBusca ? campoBusca.value.toLowerCase() : "";
        const filtrados = todos.filter(r =>
          r.localNome.toLowerCase().includes(termo) ||
          r.relato.toLowerCase().includes(termo) ||
          r.data.includes(termo)
        );
        resultadoBusca.innerHTML = filtrados.length
          ? filtrados.map(itemHTML).join("")
          : "<p>Nenhum registro encontrado para essa busca.</p>";
      }
    });
}

function criar(registro) {
  return salvar("fila", { tipo: "criar", dados: registro })
    .then(mostrar)
    .then(() => sincronizar());
}

function remover(id) {
  return excluir("registros", id)
    .then(() => salvar("fila", { tipo: "excluir", alvo: id }))
    .then(mostrar)
    .then(() => sincronizar());
}

// Botões, formulário e busca
let localAtual = null;

const btnLocal = document.querySelector("#btn-local");
if (btnLocal) {
  btnLocal.addEventListener("click", () => {
    pegarLocalizacao()
      .then(local => {
        localAtual = local;
        aviso("Localização adicionada");
      })
      .catch(() => aviso("Não foi possível obter a localização"));
  });
}

const btnNotificar = document.querySelector("#btn-notificar");
if (btnNotificar) {
  btnNotificar.addEventListener("click", () => {
    pedirPermissao().then(estado => aviso("Notificações: " + estado));
  });
}

const form = document.querySelector("#form-registro");
if (form) {
  form.addEventListener("submit", evento => {
    evento.preventDefault();
    criar({
      data: form.data.value,
      localNome: form.localNome.value,
      relato: form.relato.value,
      local: localAtual
    });
    localAtual = null;
    aviso("");
    form.reset();
  });
}

const campoBusca = document.querySelector("#campo-busca");
if (campoBusca) {
  campoBusca.addEventListener("input", mostrar);
}

window.addEventListener("online", () => sincronizar());
mostrar();
sincronizar();