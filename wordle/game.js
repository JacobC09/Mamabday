const target = answer.trim().toUpperCase()
const wordLength = target.length
const board = document.querySelector("#board")
const keyboard = document.querySelector("#keyboard")
const again = document.querySelector("#again")
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)")
const total = tries
const keys = new Map()
const grades = ["absent", "present", "exact"]
const rows = []

let guesses = []
let draft = ""
let busy = false

function grade(word, solution) {
    const spare = solution.split("")
    const result = Array(wordLength).fill(0)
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

function drawDraft() {
    const row = rows[guesses.length]
    row.classList.add("current")
    for (let i = 0; i < wordLength; i++) row.children[i].textContent = draft[i] || ""
}

async function reveal(word, row, animate) {
    row.classList.remove("current")
    const result = grade(word, target)
    for (const [i, letter] of [...word].entries()) {
        const tile = row.children[i]
        tile.textContent = letter
        if (animate) {
            await tile.animate({ transform: ["none", "rotateX(90deg)"] }, 210).finished
        }
        tile.classList.add(grades[result[i]])
        tile.setAttribute("aria-label", letter + " " + grades[result[i]])
        if (animate) tile.animate({ transform: ["rotateX(90deg)", "none"] }, 210)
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
        showGameToast("You got it in " + guesses.length + " of " + total + "!", 6500)
    } else if (finished) {
        showGameToast("The word was " + target + ".", 6500)
    } else {
        drawDraft()
    }
}

function rejectGuess(message) {
    showGameToast(message)
    if (reduceMotion.matches) return
    rows[guesses.length].animate({
        transform: [0, -5, 5, -4, 4, -2, 2, 0].map(x => "translateX(" + x + "px)")
    }, 380)
}

async function input(key) {
    if (busy || !again.hidden) return
    if (key === "Enter") {
        if (draft.length !== wordLength) {
            rejectGuess("Enter " + wordLength + " letters.")
            return
        }
        if (draft !== target && wordLength === 5 && !dictionary.has(draft)) {
            rejectGuess("Word not in the dictionary.")
            return
        }
        busy = true
        dismissGameToast()
        const row = rows[guesses.length]
        guesses.push(draft)
        await reveal(draft, row, !reduceMotion.matches)
        if (draft === target && !reduceMotion.matches) {
            Array.from(row.children).forEach((tile, index) => {
                tile.animate({ translate: ["0 0", "0 -20px", "0 3px", "0 -4px", "0 0"] },
                    { delay: 210 + index * 95, duration: 550, easing: "ease-out" })
            })
        }
        draft = ""
        busy = false
        updateTurn()
    } else {
        if (key === "Backspace") draft = draft.slice(0, -1)
        else if (/^[A-Z]$/.test(key) && draft.length < wordLength) draft += key
        else return
        updateTurn()
    }
}

board.style.setProperty("--columns", wordLength)
for (let i = 0; i < total; i++) {
    const row = document.createElement("div")
    row.className = "row"
    for (let j = 0; j < wordLength; j++) {
        const tile = document.createElement("span")
        tile.className = "tile"
        row.append(tile)
    }
    rows.push(row)
    board.append(row)
}

for (const letters of ["QWERTYUIOP", "ASDFGHJKL", ["Enter", ..."ZXCVBNM", "Backspace"]]) {
    const line = document.createElement("div")
    for (const letter of letters) {
        const button = document.createElement("button")
        if (letter === "Backspace") {
            button.innerHTML = '<img src="../ icons / delete.svg" alt="" width="24" style="vertical - align:middle">'
        } else {
            button.textContent = letter
        }
        button.setAttribute("aria-label", letter)
        button.dataset.grade = -1
        if (letter.length > 1) button.className = "wide"
        button.onclick = () => input(letter)
        keys.set(letter, button)
        line.append(button)
    }
    keyboard.append(line)
}

document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.altKey || event.metaKey || !again.hidden) return
    if (event.key === "Enter" && event.target.closest("a")) return
    const key = event.key.length === 1 ? event.key.toUpperCase() : event.key
    if (!keys.has(key)) return
    event.preventDefault()
    input(key)
})

again.onclick = () => {
    dismissGameToast()
    guesses = []
    for (const row of rows) {
        for (const tile of row.children) {
            tile.textContent = ""
            tile.className = "tile"
            tile.removeAttribute("aria-label")
        }
    }
    for (const [letter, button] of keys) {
        if (letter.length === 1) button.className = ""
        button.dataset.grade = -1
    }
    updateTurn()
}




