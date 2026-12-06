function aviso(texto) {
  const el = document.querySelector("#aviso");
  if (el) el.textContent = texto;
}

function pegarLocalizacao() {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      return reject(new Error("sem suporte"));
    }
    navigator.geolocation.getCurrentPosition(
      posicao => resolve({
        lat: posicao.coords.latitude,
        lon: posicao.coords.longitude
      }),
      reject,
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

function linkMapa(local) {
  return "https://www.openstreetmap.org/" +
    `?mlat=${local.lat}&mlon=${local.lon}#map=17/${local.lat}/${local.lon}`;
}

function compartilhar(texto) {
  if (navigator.share) {
    navigator.share({ title: "Diário de Viagens", text: texto }).catch(() => {});
  } else {
    navigator.clipboard.writeText(texto)
      .then(() => aviso("Copiado para a área de transferência"));
  }
}

function pedirPermissao() {
  if (!("Notification" in window)) return Promise.resolve("indisponível");
  return Notification.requestPermission();
}

function notificar(titulo, corpo) {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  navigator.serviceWorker.ready.then(reg =>
    reg.showNotification(titulo, {
      body: corpo,
      icon: "./icons/icon-192.png",
      tag: "sincronizacao"
    })
  );
}