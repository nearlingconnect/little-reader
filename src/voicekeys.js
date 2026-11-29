// Shared by the app and tools/voice-texts.mjs: how a line is turned into a lookup key for its recorded clip.
// Pure module.

// Lower case, curly quotes straightened, everything but letters, digits, apostrophes and spaces dropped.
export function voiceKey(text) {
  return String(text ?? '').toLowerCase().replace(/[’‘]/g, "'").replace(/-/g, ' ')
    .replace(/[^a-z0-9' ]+/g, ' ').replace(/'(?![a-z])|(?<![a-z])'/g, ' ').replace(/\s+/g, ' ').trim();
}

export function voiceWords(text) {
  return voiceKey(text).split(' ').filter(Boolean);
}

// Lines the app says that aren't in the story, maths or word play data.
export const FIXED_LINES = [
  'Yes!', 'Well done!', 'Brilliant!', 'Great reading!', 'Hmm, what happened before that?', 'Number time!', 'Word play!',
  "Let's try this one.", 'All set!', 'All done!', 'Well done,', 'Hello,', 'Hello!', "It's", 'Find the number you hear',
  'Change one sound each time. Read each new word.', 'Story time', 'Sing along!', 'The End', 'Which book shall we read?',
  'Try again!', 'Listen.',
];

// Words a parent is likely to type for family and vehicles, so a name can still be heard in the neural voice.
export const EXTRA_WORDS = [
  'mum', 'mummy', 'mama', 'dad', 'daddy', 'papa', 'nana', 'nan', 'nanny', 'granny', 'grandma', 'grandad', 'grandpa', 'gran',
  'auntie', 'aunty', 'uncle', 'baby', 'brother', 'sister', 'cousin', 'grandmother', 'grandfather',
  'car', 'bus', 'van', 'train', 'truck', 'lorry', 'digger', 'tractor', 'plane', 'aeroplane', 'jet', 'boat', 'ship', 'ferry',
  'taxi', 'bike', 'scooter', 'motorbike', 'helicopter', 'rocket', 'tram', 'ambulance', 'fire engine', 'police car',
  'bin lorry', 'dumper', 'crane', 'bulldozer', 'excavator', 'tanker', 'coach', 'minibus', 'double decker', 'steam train',
  'red', 'blue', 'green', 'yellow', 'orange', 'pink', 'black', 'white', 'purple', 'big', 'little',
  ...Array.from({ length: 101 }, (_, i) => String(i)),
];
