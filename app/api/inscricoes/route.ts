import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { z } from "zod"

const id = z.number().int().positive().max(2147483647)
const descredenciamento = z.object({
  inscricaoId: id,
  seminarioId: id,
  confirmacao_presenca: z.literal(false),
}).strict()

export async function PATCH(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return NextResponse.json({ message: "Envie os dados em JSON." }, { status: 415 })
  }
  const dados = descredenciamento.safeParse(await request.json().catch(() => null))
  if (!dados.success) {
    return NextResponse.json({ message: "Inscrição ou seminário inválido." }, { status: 400 })
  }
  try {
    const inscricao = await prisma.inscricaoSeminario.update({
      where: { id: dados.data.inscricaoId, seminario_id: dados.data.seminarioId },
      data: { confirmacao_presenca: false },
      select: { id: true, confirmacao_presenca: true },
    })
    return NextResponse.json(inscricao)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ message: "Inscrição não encontrada neste seminário." }, { status: 404 })
    }
    return NextResponse.json({ message: "Não foi possível descredenciar. Tente novamente." }, { status: 500 })
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const seminarioId = searchParams.get("seminarioId")

    if (!seminarioId) {
      return NextResponse.json({ message: "Por favor, forneça um seminarioId." }, { status: 400 })
    }

    const inscricoes = await prisma.inscricaoSeminario.findMany({
      where: {
        seminario_id: Number(seminarioId),
      },
      select: {
        id: true,
        codigo_uid: true,
        nome_completo: true,
        data_inscricao: true,
        divisao: true,
        confirmacao_presenca: true,
        cpf: true, // Adicionado campo CPF
      },
      orderBy: {
        nome_completo: "asc",
      },
    })
    return NextResponse.json(inscricoes)
  } catch (error) {
    console.error("Erro ao buscar inscrições:", error)
    return NextResponse.json({ error: "Erro ao buscar inscrições" }, { status: 500 })
  }
}
