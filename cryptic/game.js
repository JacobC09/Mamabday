const clue = document.querySelector('#clue')
const input = document.querySelector('input')
const boxes = document.querySelector('#boxes')
const message = document.querySelector('#status')
const hint = document.querySelector('#hint')
const check = document.querySelector('#check')
const notes = document.querySelector('#notes')
const reveal = document.querySelector('#reveal')
const confirmReveal = document.querySelector('#confirm')
const answer = puzzle.answer.toUpperCase()
let locked = 0

for (const part of puzzle.clue) {
  const fragment = document.createElement('span')
  fragment.dataset.role = part.role
  fragment.textContent = part.text
  clue.append(fragment, ' ')
}
clue.append('(' + answer.length + ')')
input.maxLength = answer.length
boxes.style.setProperty('--count', answer.length)
for (const letter of answer) boxes.append(document.createElement('span'))

function render() {
  const position = locked + Math.min(input.selectionStart, input.maxLength - 1)
  Array.from(boxes.children).forEach((box, index) => {
    box.textContent = index < locked ? answer[index] : input.value[index - locked] || ''
    box.classList.toggle('locked', index < locked)
    box.classList.toggle('current', index === position && !input.disabled)
  })
  check.disabled = input.value.length !== input.maxLength
}

input.oninput = () => {
  const clean = input.value.toUpperCase().replace(/[^A-Z]/g, '')
  if (clean !== input.value) {
    const cursor = input.selectionStart
    input.value = clean
    input.setSelectionRange(cursor, cursor)
  }
  message.textContent = ''
  render()
}
input.onkeyup = render
input.onfocus = render
input.onclick = render
input.onpointerup = event => {
  const rect = boxes.getBoundingClientRect()
  const slot = Math.floor((event.clientX - rect.left) / rect.width * answer.length)
  const start = Math.max(0, Math.min(input.value.length, slot - locked))
  input.setSelectionRange(start, start + 1)
  render()
}

function showNote(title, text) {
  const heading = document.createElement('strong')
  heading.textContent = title
  notes.replaceChildren(heading, text)
  notes.hidden = false
}

const used = new Set()
const progress = document.createElement('div')
progress.id = 'progress'
message.before(progress)
const par = puzzle.par ?? 2
function drawProgress(finished = false) {
  const count = used.size + locked
  progress.replaceChildren()
  progress.setAttribute('aria-label', count + ' hints used, par ' + par)
  for (let i = 1; i <= answer.length + puzzle.hints.length; i++) {
    const dot = document.createElement('span')
    dot.classList.toggle('filled', i <= count)
    dot.classList.toggle('par', i === par)
    progress.append(dot)
  }
  if (finished) {
    const score = document.createElement('p')
    score.textContent = count === par ? 'On par' : Math.abs(count - par) + (count > par ? ' over par' : ' under par')
    progress.after(score)
  }
}
drawProgress()
const menu = document.querySelector('#hints')
const choices = document.querySelector('#choices')
const detail = document.querySelector('#detail')
const previous = document.querySelector('#previous')
const heading = document.querySelector('#hintTitle')
const letterHint = document.querySelector('#letter')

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
  choices.querySelector('button:enabled').focus()
}
document.querySelector('#dismiss').onclick = () => menu.close()
for (const button of choices.querySelectorAll('[data-role]')) {
  const role = button.dataset.role
  const entry = puzzle.hints.find(item => item.role === role)
  button.disabled = !entry
  button.onclick = () => {
    for (const part of clue.children) {
      if (part.dataset.role === role) part.classList.add('highlight')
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
  input.value = input.value.slice(1)
  input.maxLength = answer.length - locked
  input.setSelectionRange(input.value.length, input.value.length)
  message.textContent = 'Letter ' + locked + ' revealed'
  menu.close()
  render()
  if (locked === answer.length) finish(false)
  else input.focus({ preventScroll: true })
}
function finish(solved) {
  input.value = answer.slice(locked)
  input.disabled = true
  keypad.hidden = true
  render()
  boxes.classList.add('solved')
  document.body.classList.add('finished')
  message.hidden = true
  const result = document.createElement('article')
  result.id = 'result'
  const title = document.createElement('h2')
  title.innerHTML = solved
    ? '<img src="../icons/party-popper.svg" alt="" width="30" style="vertical-align:middle"> You got it!'
    : 'Answer revealed'
  result.append(title, progress)
  notes.before(result)
  drawProgress(true)
  message.textContent = solved ? 'You got it!' : 'The answer is ' + answer + '.'
  showNote('How it works', puzzle.explanation)
  check.parentElement.hidden = true
  reveal.hidden = true
  document.querySelector('#back').hidden = false
}

input.form.onsubmit = event => {
  event.preventDefault()
  if (input.value === answer.slice(locked)) return finish(true)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    boxes.animate({ transform: [0,-6,6,-4,4,0].map(x => 'translateX(' + x + 'px)') }, 320)
  }
  message.textContent = 'Try another word.'
  input.focus()
  input.select()
}
document.querySelector('#help').onclick = () => document.querySelector('#guide').showModal()
reveal.onclick = () => {
  confirmReveal.returnValue = ''
  confirmReveal.showModal()
}
confirmReveal.onclose = () => {
  if (confirmReveal.returnValue === 'show') finish(false)
}
render()
const keypad = document.createElement('div')
keypad.id = 'keys'
input.inputMode = 'none'
for (const letters of ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM⌫']) {
  const line = document.createElement('div')
  for (const letter of letters) {
    const key = document.createElement('button')
    if (letter === '⌫') {
      key.innerHTML = '<img src="../icons/delete.svg" alt="Backspace" width="21" style="vertical-align:middle">'
    } else {
      key.textContent = letter
    }
    key.onmousedown = event => event.preventDefault()
    key.onclick = () => {
      if (input.disabled) return
      let start = input.selectionStart
      const end = input.selectionEnd
      const erase = letter === '⌫'
      if (erase && start === end) start = Math.max(0, start - 1)
      if (!erase && start === end && input.value.length >= input.maxLength) return
      input.setRangeText(erase ? '' : letter, start, end, 'end')
      input.oninput()
    }
    line.append(key)
  }
  keypad.append(line)
}
document.body.append(keypad)





