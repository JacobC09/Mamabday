const board = document.querySelector("#board")
const submit = document.querySelector("#submit")
const clearButton = document.querySelector("#clear")
const shuffle = document.querySelector("#shuffle")
const selected = new Set()
const guesses = new Set()
let remaining = 4
let solved = 0

function update() {
    submit.disabled = selected.size !== 4
    clearButton.disabled = !selected.size
    const lives = document.querySelector("#lives")
    lives.textContent = remaining ? "Mistakes Remaining:" : "Mistakes Remaining: 0"
    lives.setAttribute("aria-label", "Mistakes remaining: " + remaining)
    for (let i = 0; i < remaining; i++) lives.append(document.createElement("span"))
    for (const tile of board.querySelectorAll("button")) {
        tile.setAttribute("aria-pressed", selected.has(tile))
    }
}

function clearSelection() {
    selected.clear()
    update()
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")

async function moveTiles(reorder, duration = 500) {
    const tiles = [...board.querySelectorAll("button")]
    const before = tiles.map(tile => tile.getBoundingClientRect())
    reorder()
    if (reducedMotion.matches) return
    await Promise.allSettled(tiles.map((tile, i) => {
        const after = tile.getBoundingClientRect()
        const dx = before[i].left - after.left
        const dy = before[i].top - after.top
        if (!dx && !dy) return
        return tile.animate([
            { transform: `translate(${dx}px, ${dy}px)` },
            { transform: "none" }
        ], { duration, easing: "ease-in-out" }).finished
    }))
}

function mix() {
    const tiles = [...board.querySelectorAll("button")]
    while (tiles.length) {
        const index = Math.floor(Math.random() * tiles.length)
        board.append(tiles.splice(index, 1)[0])
    }
}

async function reveal(index) {
    const order = [...board.querySelectorAll("button")]
    const tiles = order.filter(tile => Number(tile.dataset.group) === index)
    if (!tiles.length) return
    const incoming = tiles.filter(tile => order.indexOf(tile) >= 4)
    tiles.forEach(tile => tile.style.zIndex = "1")
    if (incoming.length) {
        await moveTiles(() => {
            for (let slot = 0; slot < 4; slot++) {
                if (tiles.includes(order[slot])) continue
                const replacement = incoming.shift()
                order[order.indexOf(replacement)] = order[slot]
                order[slot] = replacement
            }
            board.append(...order)
        })
    }
    tiles.forEach(tile => tile.remove())
    const [theme, ...words] = groups[index]
    const row = document.createElement("article")
    row.className = "group" + index
    const title = document.createElement("strong")
    title.textContent = theme
    row.append(title, words.join(", "))
    board.insertBefore(row, board.querySelector("button"))
    await Promise.allSettled(row.getAnimations().map(animation => animation.finished))
}

groups.forEach((group, index) => {
    for (const word of group.slice(1)) {
        const tile = document.createElement("button")
        tile.textContent = word
        tile.dataset.group = index
        tile.onclick = () => {
            if (selected.has(tile)) selected.delete(tile)
            else if (selected.size < 4) selected.add(tile)
            update()
        }
        board.append(tile)
    }
})

function fitTileWords() {
    const tiles = board.querySelectorAll("button")
    for (const tile of tiles) tile.style.fontSize = ""

    const range = document.createRange()
    for (const tile of tiles) {
        range.selectNodeContents(tile)
        const width = range.getBoundingClientRect().width
        const style = getComputedStyle(tile)
        const available = tile.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
        if (available > 0 && width > available) {
            tile.style.fontSize = parseFloat(style.fontSize) * (available - 1) / width + "px"
        }
    }
}

new ResizeObserver(fitTileWords).observe(board)
window.addEventListener("resize", fitTileWords)

async function duringAnimation(action) {
    board.inert = true
    shuffle.parentElement.inert = true
    try {
        await action()
    } finally {
        board.inert = false
        shuffle.parentElement.inert = false
    }
}

shuffle.onclick = () => duringAnimation(() => moveTiles(mix, 320))
clearButton.onclick = clearSelection
submit.onclick = () => duringAnimation(async () => {
    const tiles = [...board.querySelectorAll("[aria-pressed=true]")]
    const key = JSON.stringify(tiles.map(tile => tile.textContent).sort())
    if (guesses.has(key)) {
        showGameToast("You already tried that set.")
        return
    }
    guesses.add(key)
    if (!reducedMotion.matches) {
        await Promise.allSettled(tiles.map((tile, i) =>
            tile.animate({ transform: ["none", "translateY(-10px)", "none"] },
                { duration: 300, delay: i * 135, easing: "ease-in-out" }).finished
        ))
    }
    const ids = tiles.map(tile => Number(tile.dataset.group))
    const matches = Math.max(...groups.map((_, i) => ids.filter(id => id === i).length))
    if (matches === 4) {
        await reveal(ids[0])
        solved++
        clearSelection()
    } else {
        if (!reducedMotion.matches) {
            await Promise.allSettled(tiles.map(tile =>
                tile.animate({ transform: [0, -3, 5, -7, 7, -7, 7, -5, 3, 0].map(x => `translateX(${x}px)`) },
                    { duration: 500, easing: "linear" }).finished
            ))
        }
        remaining--
        if (remaining && matches === 3) showGameToast("One word away")
        update()
    }
    if (!remaining || solved === 4) {
        clearSelection()
        if (!remaining) {
            for (const index of groups.keys()) {
                if (!board.querySelector("[data-group='" + index + "']")) continue
                if (!reducedMotion.matches) await new Promise(resolve => setTimeout(resolve, 550))
                await reveal(index)
            }
        }
        shuffle.hidden = clearButton.hidden = true
        submit.disabled = false
        submit.textContent = "Play again"
        submit.onclick = () => location.reload()
    }
})
mix()
update()


