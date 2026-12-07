// Keep the clue parts in reading order. Use one unbroken word for the answer.
const puzzle = {
  clue: [
    { text: 'Flower', role: 'definition' },
    { text: 'lit up', role: 'letters' },
    { text: 'unexpectedly', role: 'indicator' }
  ],
  answer: 'TULIP',
  hints: [
    { role: 'definition', text: 'The first word tells you what the answer means. Think of something that blooms in spring.' },
    { role: 'indicator', text: '“Unexpectedly” signals an anagram. Some letters in the clue are out of order.' },
    { role: 'letters', text: 'Try rearranging all five letters of LIT UP. Ignore the space.' }
  ],
  explanation: '“Unexpectedly” tells you to rearrange LIT UP. Those five letters spell TULIP, a flower.'
}
