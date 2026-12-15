const clue = document.querySelector("#clue")
const input = document.querySelector("input")
const boxes = document.querySelector("#boxes")
const hint = document.querySelector("#hint")
const check = document.querySelector("#check")
const answer = puzzle.answer.toLowerCase()
let locked = 0
let position = 0
let replaceGuess = false
const letters = Array(answer.length).fill("")

const dateElement = document.getElementById("date");
const date = new Date();
const options = { year: 'numeric', month: 'long', day: 'numeric' };
dateElement.textContent = date.toLocaleDateString(undefined, options);

for (const part of puzzle.clue) {
  const fragment = document.createElement("span")
  fragment.dataset.role = part.role
  fragment.textContent = part.text
  if (clue.hasChildNodes() && !part.text.startsWith(",")) clue.append(" ")
  clue.append(fragment)
}
clue.append(" (" + answer.length + ")")
boxes.style.setProperty("--count", answer.length)
for (const [index] of letters.entries()) {
  const box = document.createElement("span")
  box.onclick = () => {
    if (input.disabled) return
    position = Math.max(locked, index)
    replaceGuess = false
    input.focus({ preventScroll: true })
    render()
  }
  boxes.append(box)
}

function render() {
  Array.from(boxes.children).forEach((box, index) => {
    box.textContent = index < locked ? answer[index] : letters[index]
    box.classList.toggle("locked", index < locked)
    box.classList.toggle("current", index === position && !input.disabled)
  })
  check.disabled = input.disabled || !letters.slice(locked).every(Boolean)
}

function enterLetters(text) {
  const clean = text.toLowerCase().replace(/[^a-z]/g, "")
  if (!clean || input.disabled) return
  if (replaceGuess) letters.fill("", locked)
  replaceGuess = false
  for (const letter of clean.slice(0, answer.length - position)) {
    letters[position] = letter
    position = Math.min(position + 1, answer.length - 1)
  }
  render()
}

function eraseLetter(backward) {
  if (replaceGuess) letters.fill("", locked)
  else {
    if (backward && !letters[position]) position = Math.max(locked, position - 1)
    letters[position] = ""
  }
  replaceGuess = false
  render()
}

input.oninput = () => {
  enterLetters(input.value)
  input.value = ""
}
input.onkeydown = event => {
  switch (event.key) {
    case "Backspace": eraseLetter(true); break
    case "Delete": eraseLetter(false); break
    case "ArrowLeft": position = Math.max(locked, position - 1); break
    case "ArrowRight": position = Math.min(answer.length - 1, position + 1); break
    case "Home": position = locked; break
    case "End": position = answer.length - 1; break
    default: return
  }
  event.preventDefault()
  replaceGuess = false
  render()
}

const used = new Set()
const progress = document.createElement("div")
progress.id = "progress"
check.parentElement.before(progress)
const par = puzzle.par ?? 2
function drawProgress(finished = false) {
  const count = used.size + locked
  progress.replaceChildren()
  progress.setAttribute("aria-label", count + " hints used, par " + par)
  for (let i = 1; i <= answer.length + puzzle.hints.length; i++) {
    const dot = document.createElement("span")
    dot.classList.toggle("filled", i <= count)
    dot.classList.toggle("par", i === par)
    progress.append(dot)
  }
  if (finished) {
    const score = document.createElement("p")
    score.textContent = count === par ? "On par" : Math.abs(count - par) + (count > par ? " over par" : " under par")
    progress.after(score)
  }
}
drawProgress()
const menu = document.querySelector("#hints")
const choices = document.querySelector("#choices")
const detail = document.querySelector("#detail")
const previous = document.querySelector("#previous")
const heading = document.querySelector("#hintTitle")
const letterHint = document.querySelector("#letter")

function showChoices() {
  choices.hidden = false
  detail.hidden = previous.hidden = true
  heading.hidden = false
}

hint.onclick = () => {
  showChoices()
  window.scrollTo(0, 0)
  menu.showModal()
}
menu.onclose = () => {
  if (!input.disabled) drawProgress()
}
previous.onclick = () => {
  showChoices()
  choices.querySelector("button:enabled").focus()
}
document.querySelector("#dismiss").onclick = () => menu.close()
for (const button of choices.querySelectorAll("[data-role]")) {
  const role = button.dataset.role
  const entry = puzzle.hints.find(item => item.role === role)
  button.disabled = !entry
  button.onclick = () => {
    for (const part of clue.children) {
      if (part.dataset.role === role) part.classList.add("highlight")
    }
    heading.hidden = true
    used.add(role)
    detail.textContent = entry.text
    choices.hidden = true
    previous.hidden = detail.hidden = false
    previous.focus()
  }
}
letterHint.onclick = () => {
  if (locked >= answer.length) return
  locked++
  position = Math.max(locked, position)
  replaceGuess = false
  menu.close()
  render()
  if (locked === answer.length) finish(false)
  else {
    input.focus({ preventScroll: true })
  }
}
function finish(solved) {
  for (let index = locked; index < answer.length; index++) letters[index] = answer[index]
  input.disabled = true
  keypad.hidden = true
  render()
  boxes.classList.add("solved")
  document.body.classList.add("finished")
  const result = document.createElement("article")
  result.id = "result"
  const title = document.createElement("h2")
  title.innerHTML = solved
    ? "<img src='../icons/party-popper.svg' alt='' width='30' style='vertical-align:middle'> You got it!"
    : "Answer revealed"
  result.append(title, progress)
  input.form.after(result)
  drawProgress(true)
  showGameToast(solved ? "You got it!" : "The answer is " + answer + ".", 6500)
  check.parentElement.hidden = true
  document.querySelector("#back").hidden = false
}

input.form.onsubmit = event => {
  event.preventDefault()
  if (check.disabled) return
  if (letters.slice(locked).join("") === answer.slice(locked)) return finish(true)
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    boxes.animate({ transform: [0,-6,6,-4,4,0].map(x => "translateX(" + x + "px)") }, 320)
  }
  showGameToast("Try another word.")
  position = locked
  replaceGuess = true
  input.focus()
  render()
}
render()
const keypad = document.createElement("div")
keypad.id = "keys"
input.inputMode = "none"
for (const letters of ["qwertyuiop", "asdfghjkl", "zxcvbnm⌫"]) {
  const line = document.createElement("div")
  for (const letter of letters) {
    const key = document.createElement("button")
    if (letter === "⌫") {
      key.innerHTML = "<img src='../icons/delete.svg' alt='Backspace' width='21' style='vertical-align:middle'>"
    } else {
      key.textContent = letter
    }
    key.onmousedown = event => event.preventDefault()
    key.onclick = () => {
      if (input.disabled) return
      input.focus({ preventScroll: true })
      if (letter === "⌫") eraseLetter(true)
      else enterLetters(letter)
    }
    line.append(key)
  }
  keypad.append(line)
}
document.body.append(keypad)





