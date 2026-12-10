import prisma from "@/lib/prisma"
import { isValidCPF } from "@/lib/cpf"
import { escapeText, eventPage } from "../event-page"
import { getOnlineEvent, type OnlineEvent } from "../event"

export const dynamic = "force-dynamic"
type Context = { params: Promise<{ id: string }> }

function form(event: OnlineEvent, message = "", status = 200) {
  return eventPage(`
    <h2 id="credenciamento">Credenciamento online</h2>
    <p>Informe o CPF usado na inscrição para confirmar sua presença neste seminário.</p>
    <form method="post" action="/online/${event.id}">
      <label for="cpf">CPF do participante</label>
      <input id="cpf" name="cpf" type="text" inputmode="numeric" autocomplete="off"
        placeholder="000.000.000-00" maxlength="14" required
        ${message ? 'aria-describedby="aviso" aria-invalid="true" autofocus' : ""}>
      ${message ? `<p class="feedback" id="aviso" role="alert">${message}</p>` : ""}
      <button type="submit">Confirmar presença</button>
    </form>
    <script defer src="/online-assets/cpf.js"></script>`, status, event)
}

function closed(event: OnlineEvent) {
  return eventPage('<h2 id="credenciamento">Credenciamento fechado</h2><p>O credenciamento online deste seminário está fechado.</p>', 403, event)
}

async function withOpenEvent(context: Context, respond: (event: OnlineEvent) => Response | Promise<Response>) {
  try {
    const { id } = await context.params
    const event = await getOnlineEvent(id)
    if (!event) return eventPage('<h2 id="credenciamento">Evento não encontrado</h2><p>Confira o link de confirmação enviado pela organização.</p>', 404)
    if (event.status !== "aberto" && event.status !== "em_andamento") return closed(event)
    return await respond(event)
  } catch {
    return eventPage('<h2 id="credenciamento">Serviço indisponível</h2><p>Tente novamente em alguns minutos.</p>', 503)
  }
}

export function GET(_request: Request, context: Context) {
  return withOpenEvent(context, form)
}

export function POST(request: Request, context: Context) {
  return withOpenEvent(context, async event => {
    const origin = request.headers.get("origin")
    if (origin && origin !== `https://${request.headers.get("host")}` && origin !== new URL(request.url).origin) {
      return eventPage('<h2 id="credenciamento">Origem inválida</h2><p>Abra o link enviado pela organização.</p>', 403, event)
    }
    if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
      return form(event, "Use o formulário para enviar seu CPF.", 415)
    }

    const fields = new URLSearchParams(await request.text())
    const input = (fields.get("cpf") || "").trim()
    const cpf = input.replace(/[.-]/g, "")
    if (fields.size !== 1 || !/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(input) || !isValidCPF(cpf)) {
      return form(event, "Confira os 11 dígitos do CPF e tente novamente.", 400)
    }

    const formatted = cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4")
    const [, confirmed] = await prisma.$transaction([
      prisma.$executeRaw`
      UPDATE inscricoes_seminario i
      JOIN seminarios s ON s.id = i.seminario_id
      SET i.confirmacao_presenca = 1
      WHERE s.id = ${event.id} AND s.modalidade = 'online'
        AND s.status IN ('aberto', 'em_andamento')
        AND i.cpf IN (${cpf}, ${formatted})
        AND COALESCE(i.confirmacao_presenca, 0) = 0
      `,
      prisma.inscricaoSeminario.findFirst({
        where: {
          seminario_id: event.id, cpf: { in: [cpf, formatted] }, confirmacao_presenca: true,
          seminario: { modalidade: "online", status: { in: ["aberto", "em_andamento"] } },
        },
        select: { nome_completo: true },
      }),
    ])
    if (!confirmed) return form(event, "Confira o CPF cadastrado e se o credenciamento deste seminário está aberto.", 404)
    const firstName = confirmed.nome_completo.trim().split(/\s+/, 1)[0]
    return eventPage(`
      <h2 id="credenciamento">Presença confirmada${firstName ? `, ${escapeText(firstName)}!` : "!"}</h2>
      <p>Seu credenciamento para este seminário online está registrado.</p>
      <a class="website" href="https://proades.com.br/">Voltar ao site da PROADES ↗</a>`, 200, event)
  })
}
