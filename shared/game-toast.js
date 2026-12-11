let activeGameToast

function dismissGameToast() {
    activeGameToast?.hideToast()
    activeGameToast = undefined
}

function showGameToast(text, duration = 3000) {
    dismissGameToast()
    const toast = Toastify({
        text,
        duration,
        gravity: "bottom",
        position: "right",
        className: "game-toast",
        callback() {
            if (activeGameToast === toast) activeGameToast = undefined
        }
    })
    activeGameToast = toast.showToast()
}
