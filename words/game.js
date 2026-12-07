const target = answer.trim().toUpperCase()
const board = document.querySelector('#board')
const keyboard = document.querySelector('#keyboard')
const statusLine = document.querySelector('[role=status]')
const again = document.querySelector('#again')
const help = document.querySelector('dialog')
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const total = 6
const storageKey = 'five-letters:' + target
const keys = new Map()
const grades = ['absent', 'present', 'exact']
const rows = []
let guesses = []
let draft = ''
let busy = false

function grade(word, solution) {
  const spare = solution.split('')
  const result = Array(5).fill(0)
  for (let i = 0; i < word.length; i++) {
    if (word[i] === spare[i]) {
      result[i] = 2
      spare[i] = null
    }
  }
  for (let i = 0; i < word.length; i++) {
    if (result[i]) continue
    const index = spare.indexOf(word[i])
    if (index !== -1) {
      result[i] = 1
      spare[index] = null
    }
  }
  return result
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(guesses))
  } catch {
    // The game still runs when browser storage is disabled.
  }
}

function drawDraft() {
  const row = rows[guesses.length]
  row.classList.add('current')
  for (let i = 0; i < 5; i++) row.children[i].textContent = draft[i] || ''
}

async function reveal(word, row, animate) {
  row.classList.remove('current')
  const result = grade(word, target)
  for (const [i, letter] of [...word].entries()) {
    const tile = row.children[i]
    tile.textContent = letter
    if (animate) {
      await tile.animate({ transform: ['none', 'rotateX(90deg)'] }, 210).finished
    }
    tile.classList.add(grades[result[i]])
    tile.setAttribute('aria-label', letter + ' ' + grades[result[i]])
    if (animate) tile.animate({ transform: ['rotateX(90deg)', 'none'] }, 210)
    const key = keys.get(letter)
    if (result[i] > Number(key.dataset.grade)) {
      key.dataset.grade = result[i]
      key.className = grades[result[i]]
    }
  }
}

function updateTurn() {
  const won = guesses.includes(target)
  const finished = won || guesses.length === total
  again.hidden = !finished
  keyboard.inert = finished
  if (won) {
    statusLine.textContent = 'You got it in ' + guesses.length + ' of 6!'
  } else if (finished) {
    statusLine.textContent = 'The word was ' + target + '.'
  } else {
    statusLine.textContent = guesses.length ? 'Guess ' + (guesses.length + 1) + ' of 6' : 'Guess the five-letter word in six tries.'
    drawDraft()
  }
}

function rejectGuess(message) {
  statusLine.textContent = message
  if (reduceMotion.matches) return
  rows[guesses.length].animate({
    transform: [0, -5, 5, -4, 4, -2, 2, 0].map(x => 'translateX(' + x + 'px)')
  }, 380)
}

async function input(key) {
  if (busy || !again.hidden || help.open) return
  if (key === 'Enter') {
    if (draft.length !== 5) {
      rejectGuess('Enter five letters.')
      return
    }
    if (draft !== target && !dictionary.has(draft)) {
      rejectGuess('Word not in the dictionary.')
      return
    }
    busy = true
    const row = rows[guesses.length]
    guesses.push(draft)
    save()
    await reveal(draft, row, !reduceMotion.matches)
    if (draft === target && !reduceMotion.matches) {
      Array.from(row.children).forEach((tile, index) => {
        tile.animate({ translate: ['0 0', '0 -20px', '0 3px', '0 -4px', '0 0'] },
          { delay: 210 + index * 95, duration: 550, easing: 'ease-out' })
      })
    }
    draft = ''
    busy = false
    updateTurn()
  } else {
    if (key === 'Backspace') draft = draft.slice(0, -1)
    else if (/^[A-Z]$/.test(key) && draft.length < 5) draft += key
    else return
    updateTurn()
  }
}

for (let i = 0; i < total; i++) {
  const row = document.createElement('div')
  row.className = 'row'
  for (let j = 0; j < 5; j++) {
    const tile = document.createElement('span')
    tile.className = 'tile'
    row.append(tile)
  }
  rows.push(row)
  board.append(row)
}

for (const letters of ['QWERTYUIOP', 'ASDFGHJKL', ['Enter', ...'ZXCVBNM', 'Backspace']]) {
  const line = document.createElement('div')
  for (const letter of letters) {
    const button = document.createElement('button')
    if (letter === 'Backspace') {
      button.innerHTML = '<img src="../icons/delete.svg" alt="" width="24" style="vertical-align:middle">'
    } else {
      button.textContent = letter
    }
    button.setAttribute('aria-label', letter)
    button.dataset.grade = -1
    if (letter.length > 1) button.className = 'wide'
    button.onclick = () => input(letter)
    keys.set(letter, button)
    line.append(button)
  }
  keyboard.append(line)
}

document.querySelector('#help').onclick = () => help.showModal()
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.altKey || event.metaKey || help.open || !again.hidden) return
  if (event.key === 'Enter' && event.target.closest('a, #help')) return
  const key = event.key.length === 1 ? event.key.toUpperCase() : event.key
  if (!keys.has(key)) return
  event.preventDefault()
  input(key)
})

again.onclick = () => {
  guesses = []
  save()
  for (const row of rows) {
    for (const tile of row.children) {
      tile.textContent = ''
      tile.className = 'tile'
      tile.removeAttribute('aria-label')
    }
  }
  for (const [letter, button] of keys) {
    if (letter.length === 1) button.className = ''
    button.dataset.grade = -1
  }
  updateTurn()
}

if (/^[A-Z]{5}$/.test(target)) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(saved)) {
      for (const word of saved.slice(0, total)) {
        if (word !== target && !dictionary.has(word)) break
        reveal(word, rows[guesses.length], false)
        guesses.push(word)
        if (word === target) break
      }
    }
  } catch {
    // Start fresh if saved guesses are unreadable.
  }
  updateTurn()
} else {
  statusLine.textContent = 'Set a five-letter answer in puzzle.js.'
  busy = true
}



