const puzzle = {
    clue: [
        { text: "Mother", role: "definition" },
        { text: ",", role: "connector" },
        { text: "at heart,", role: "indicator" },
        { text: "can", role: "connector" },
        { text: "be thoughtful", role: "fodder" },
    ],
    answer: "BETH",
    hints: [
        { role: "definition", text: "What the answer means." },
        { role: "indicator", text: "Look for a specific position in neighboring fodder." },
        { role: "fodder", text: "Our answer will be found here." }
    ],
    explanation: "The answer is BETH. The definition is 'Mother'. The indicator 'at heart' tells us to take the middle letter of the fodder 'be thoughtful', which is 'BETH'."
}
