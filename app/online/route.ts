// O endereço antigo já foi divulgado para a edição 48. Preserva também o POST de formulários abertos.
export function GET() {
  return new Response(null, { status: 308, headers: { Location: "/online/48" } })
}

export const POST = GET
