import prisma from "@/lib/prisma"

export async function getOnlineEvent(value: string) {
  if (!/^[1-9]\d{0,9}$/.test(value) || Number(value) > 2147483647) return null
  return prisma.seminario.findFirst({
    where: { id: Number(value), modalidade: "online" },
    select: { id: true, title: true, status: true, data_inicio: true, data_fim: true },
  })
}

export type OnlineEvent = NonNullable<Awaited<ReturnType<typeof getOnlineEvent>>>
