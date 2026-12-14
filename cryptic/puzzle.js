const puzzle = {
    clue: [
        { text: "Mother", role: "definition" },
        { text: "initially", role: "indicator" },
        { text: "believes everything tastes horrible", role: "fodder" },
    ],
    answer: "BETH",
    hints: [
        { role: "definition", text: "What the answer means." },
        { role: "indicator", text: "Asks us to look at the first letter of neighboring fodder." },
        { role: "fodder", text: "The highlighted words are the fodder. Take one letter from each word." }
    ],
    explanation: "“Initially” tells you to look at the first letter of each word. Those four letters spell BETH."
}
