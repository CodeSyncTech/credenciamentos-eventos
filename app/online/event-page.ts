import type { OnlineEvent } from "./event"

export function escapeText(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
}

function eventDate(date: Date) {
  return `<time datetime="${date.toISOString().slice(0, 10)}">${date.toLocaleDateString("pt-BR", { dateStyle: "long", timeZone: "UTC" })}</time>`
}

export function eventPage(content: string, status = 200, event?: OnlineEvent) {
  const title = escapeText(event?.title.trim() || "Credenciamento online")
  const separator = title.indexOf(": ")
  const heading = separator < 0 ? title : title.slice(separator + 2)
  const subject = separator < 0 ? "" : title.slice(0, separator)
  const dates = [event?.data_inicio, event?.data_fim]
    .filter((date): date is Date => Boolean(date))
    .filter((date, index, all) => index === 0 || date.toISOString().slice(0, 10) !== all[0].toISOString().slice(0, 10))
    .map(eventDate).join(" a ")
  return new Response(`<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title} · PROADES</title>
  <link rel="icon" href="/online-assets/proades.webp">
  <link rel="stylesheet" href="/online-assets/evento.css">
</head>
<body>
  <header><div class="wrap">
    <a class="brand" href="https://proades.com.br/" aria-label="PROADES, site institucional">PROADES</a>
    <a class="website" href="https://proades.com.br/">Site do programa ↗</a>
  </div></header>
  <main class="wrap">
    <div class="meta"><span>Seminário online</span>${dates}</div>
    <div class="layout">
      <section class="intro" aria-labelledby="evento">
        <h1 id="evento">${heading}</h1>
        ${subject ? `<p class="subject">${subject}</p>` : ""}
        <img class="art" src="/online-assets/proades.webp" alt="" width="540" height="518">
      </section>
      <section class="panel" aria-labelledby="credenciamento">${content}</section>
    </div>
  </main>
  <footer><div class="wrap">PROADES · Programa de Ação Contra a Desertificação, Efeitos da Seca e Revisão dos Planos Estaduais</div></footer>
</body>
</html>`, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "same-origin",
      "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
