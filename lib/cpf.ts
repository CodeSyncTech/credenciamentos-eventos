export function isValidCPF(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1+$/.test(cpf)) return false
  for (const position of [9, 10]) {
    let sum = 0
    for (let i = 0; i < position; i++) {
      sum += Number(cpf[i]) * (position + 1 - i)
    }
    if (((sum * 10) % 11) % 10 !== Number(cpf[position])) return false
  }
  return true
}
