const field = document.getElementById("cpf")

function formatCpf() {
  const value = field.value
  const digits = value.replace(/\D/g, "").slice(0, 11)
  const formatted = digits
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2")
  if (value === formatted) return

  const digitsBeforeCaret = value.slice(0, field.selectionStart).replace(/\D/g, "").length
  field.value = formatted
  let caret = 0
  let seen = 0
  while (caret < formatted.length && seen < digitsBeforeCaret) {
    if (/\d/.test(formatted[caret])) seen++
    caret++
  }
  field.setSelectionRange(caret, caret)
}

// Ao apagar junto de um separador, inclua o dígito vizinho na exclusão nativa.
field.addEventListener("beforeinput", event => {
  const caret = field.selectionStart
  if (caret !== field.selectionEnd) return
  const value = field.value
  if (event.inputType === "deleteContentBackward" && /[.-]/.test(value.charAt(caret - 1))) {
    field.setSelectionRange(caret - 2, caret)
  } else if (event.inputType === "deleteContentForward" && /[.-]/.test(value.charAt(caret))) {
    field.setSelectionRange(caret, caret + 2)
  }
})

field.addEventListener("input", formatCpf)
formatCpf()
