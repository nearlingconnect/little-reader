// Read-to-me picture books. Pure module.
// These are richer than the decodable stories: the app reads them aloud, and he can tap any word to hear it.
// No personal slots here, so every page is a whole pre-recorded sentence (see tools/voice.mjs).
// `art` describes each picture for tools/book-art.md; the picture lives at assets/books/<id>/<n>.webp.

export const BOOKS = [
  {
    id: 'pip', title: 'Pip the Little Digger', colour: '#f5c518',
    hero: 'Pip, a small chunky yellow digger with a little bucket arm, a round cab with big windows, black caterpillar tracks, and a friendly face with dot eyes and a smile on the front of the cab',
    talk: ["Why couldn't the big diggers help the puppy?", 'When have you helped someone?', 'What would you dig with a digger?'],
    pages: [
      { text: 'Pip was a little yellow digger. He lived at a busy building site.', art: 'Pip at a sunny building site with piles of sand, cones and a half-built house' },
      { text: 'The big diggers dug deep holes. Scoop! Scoop! "Can I help?" asked Pip.', art: 'two huge orange diggers scooping earth while little Pip looks up at them hopefully' },
      { text: '"You are too small," said the big diggers. Pip felt sad.', art: 'the two huge orange diggers towering over little Pip, who looks sad with his bucket drooping' },
      { text: 'One day, a puppy ran into a long, thin pipe. "Help!" barked the puppy. "I am stuck!"', art: 'a fluffy brown puppy peeking out of a long narrow grey pipe lying on the ground' },
      { text: 'The big diggers came to help. But they were far too big to reach.', art: 'the huge orange diggers trying to reach the narrow pipe but their buckets are much too big' },
      { text: '"Let me try," said Pip. He rolled up to the pipe, slowly and carefully.', art: 'little Pip rolling bravely towards the narrow pipe while the big diggers watch' },
      { text: 'Pip reached in with his little bucket. Gently, gently...', art: 'Pip carefully putting his small bucket into the end of the pipe' },
      { text: 'Out came the puppy! "Woof! Woof! Thank you, Pip!"', art: 'the happy puppy jumping out of the pipe and licking Pip' },
      { text: '"Hooray for Pip!" cheered the big diggers. "Small can be brilliant!"', art: 'the big diggers and the puppy cheering around a proud little Pip, with bunting' },
      { text: 'That night, Pip went to sleep with a great big smile.', art: 'Pip asleep at the quiet building site under a starry night sky with a crescent moon' },
    ],
  },
  {
    id: 'rosie', title: 'Rosie the Red Bus', colour: '#e94b3c',
    hero: 'Rosie, a friendly round single-decker red bus with big windows, a rounded front, and a kind face with dot eyes and a smile below the windscreen',
    talk: ['Who got on the bus first?', 'What made everyone laugh?', 'Where would you like to go on a bus?'],
    pages: [
      { text: 'Rosie was a red bus. Every morning she drove around the town.', art: 'Rosie driving along a street in a small colourful town in the morning sun' },
      { text: 'At the first stop, one man got on. He had a big cake.', art: 'a smiling man holding a big round cake stepping onto Rosie at a bus stop' },
      { text: 'At the next stop, two children got on. They were off to the park.', art: 'two happy children with a ball climbing onto Rosie at a bus stop' },
      { text: 'Then three ducks waddled on! "Quack, quack!" Everyone laughed.', art: 'three white ducks in a row waddling up the step into Rosie, passengers laughing at the windows' },
      { text: 'Bump! Hiss! Rosie\'s tyre went flat. She stopped by the road.', art: 'Rosie stopped at the side of a country road with one flat front tyre and a little puff of air' },
      { text: '"Oh dear," said Rosie. "Now I cannot go."', art: 'Rosie looking worried at the roadside, the man, the two children and three ducks looking at her flat tyre' },
      { text: 'Everybody got off to help. They pumped, and they pumped.', art: 'the man and the two children working a big foot pump attached to Rosie\'s tyre, the ducks watching' },
      { text: 'The tyre grew round and fat again. "Thank you!" said Rosie.', art: 'Rosie happy with a round full tyre, everyone clapping' },
      { text: 'Rosie drove everyone to the park. Off they all hopped.', art: 'Rosie parked by a green park gate, the man, children and ducks hopping off' },
      { text: 'They shared the big cake in the sunshine. Even the ducks had some!', art: 'a picnic on the grass in the park with the big cake, the children, the man and three ducks eating crumbs, Rosie parked nearby' },
    ],
  },
  {
    id: 'tug', title: 'Little Tug and the Storm', colour: '#3aa655',
    hero: 'Little Tug, a small sturdy green tugboat with a white cabin, a short red funnel, black rubber bumpers round the edge, a bright round lamp on the cabin roof, and a friendly face with dot eyes and a smile on the bow',
    talk: ['Why did the big ship need help?', 'How did Little Tug show the way?', 'How do you feel in a storm?'],
    pages: [
      { text: 'Little Tug was a small green boat. He worked in the harbour.', art: 'Little Tug floating in a calm sunny harbour with boats and a lighthouse' },
      { text: 'Every day he pushed and pulled the big ships. Toot, toot!', art: 'Little Tug pushing a huge blue cargo ship into the harbour, a little puff of steam' },
      { text: 'One evening, dark clouds rolled in. The wind began to howl.', art: 'dark grey clouds rolling over the harbour in the evening, Little Tug looking up' },
      { text: 'The waves grew tall. Splash! Crash!', art: 'big rolling waves crashing against the harbour wall in a storm' },
      { text: 'Far out at sea, a big ship could not see the way home.', art: 'a large blue ship far out on a stormy dark sea, lost in rain' },
      { text: '"I will help!" said Little Tug. He switched on his bright light.', art: 'Little Tug in the stormy harbour with his roof lamp shining a bright yellow beam' },
      { text: 'Up and down the waves he went, chugging along.', art: 'Little Tug riding up a big wave bravely, his lamp shining' },
      { text: '"Follow me!" called Little Tug. The big ship followed his light.', art: 'the big blue ship following Little Tug\'s yellow light beam through the waves' },
      { text: 'Slowly, slowly, they came safely into the harbour.', art: 'Little Tug guiding the big ship past the lighthouse into the calm harbour' },
      { text: 'The storm went away. Little Tug was tired, but very proud.', art: 'a calm harbour at sunrise with a pink sky, Little Tug resting next to the big ship' },
    ],
  },
  {
    id: 'nell', title: 'Nell the Night Train', colour: '#7b4fc9',
    hero: 'Nell, a sleek modern night train in deep purple with a long rounded nose, a gold stripe along her side, two round headlights, and a gentle face with dot eyes and a smile on the nose, pulling three purple carriages with warm yellow windows',
    talk: ['What did Nell see on her night trip?', 'Who said twit-twoo?', 'Where would you go on a night train?'],
    pages: [
      { text: 'Nell was a purple train. She only went out at night.', art: 'Nell waiting at a small station at dusk under lamplight' },
      { text: '"All aboard!" called the driver. Nell\'s carriages filled with sleepy people.', art: 'sleepy people in pyjamas and dressing gowns boarding Nell\'s carriages at the station' },
      { text: 'Clickety-clack. Nell set off under the stars.', art: 'Nell puffing out of the station under a dark blue sky full of stars' },
      { text: 'She rattled over a long bridge. The river sparkled below.', art: 'Nell crossing a long stone bridge over a moonlit sparkling river' },
      { text: 'She whooshed through a dark tunnel. Whoo-whoo!', art: 'Nell going into the round entrance of a tunnel in a hillside at night' },
      { text: 'She passed an owl in a tree. "Twit-twoo!" said the owl.', art: 'a round brown owl on a branch watching Nell pass by in the moonlight' },
      { text: 'Up into the hills she climbed, where the snow lay soft and white.', art: 'Nell climbing through snowy hills and pine trees at night' },
      { text: 'Inside, the people were fast asleep, all tucked up warm.', art: 'inside a cosy train carriage, people asleep under blankets in bunks, snow falling outside the window' },
      { text: 'As the sun came up, Nell pulled into the station. "Good morning!"', art: 'Nell arriving at a snowy mountain station at sunrise, people waving' },
      { text: 'Then Nell went back to her shed, closed her eyes, and went to sleep.', art: 'Nell inside a cosy wooden engine shed with her eyes closed, asleep' },
    ],
  },
  {
    id: 'ruby', title: 'Ruby the Fire Engine', colour: '#e94b3c',
    hero: 'Ruby, a shiny red fire engine with a long silver ladder on top, a blue light on the roof, white stripes, and a friendly face with dot eyes and a smile on the front grille',
    talk: ['Where was the kitten?', 'How did they get the kitten down?', 'What does a fire engine need to do its job?'],
    pages: [
      { text: 'Ruby was a shiny red fire engine. Her ladder was long and strong.', art: 'Ruby parked outside a red brick fire station, shiny and proud' },
      { text: 'One sunny day, the phone rang at the fire station. Ring, ring!', art: 'inside the fire station, an old-fashioned telephone ringing on a desk, Ruby in the background' },
      { text: '"Our kitten is stuck up a tree!" said a little girl.', art: 'a little girl with curly hair pointing up at a tall tree with a worried face' },
      { text: 'Nee-naw, nee-naw! Ruby raced down the street.', art: 'Ruby racing down a town street with her blue light flashing' },
      { text: 'There was the kitten, high up on a branch. "Mew, mew," it cried.', art: 'a small grey kitten clinging to a high branch of a big leafy tree' },
      { text: 'Up went Ruby\'s ladder, higher and higher.', art: 'Ruby parked by the tree with her silver ladder rising up towards the branch' },
      { text: 'A firefighter climbed up, step by step.', art: 'a firefighter in a yellow helmet climbing Ruby\'s ladder towards the kitten' },
      { text: 'She held the kitten gently and climbed back down.', art: 'the firefighter holding the kitten carefully, coming down the ladder' },
      { text: 'The little girl gave her kitten a big cuddle. "Thank you, Ruby!"', art: 'the little girl hugging the grey kitten next to Ruby, the firefighter smiling' },
      { text: 'Back at the station, Ruby had a wash. Splish, splosh! What a busy day.', art: 'Ruby being washed with soap bubbles and a hose outside the fire station' },
    ],
  },
  {
    id: 'bramble', title: 'Bramble the Tractor', colour: '#f28c28',
    hero: 'Bramble, an old orange farm tractor with one big back wheel on each side, small front wheels, a little cab, a short exhaust pipe, and a kind face with dot eyes and a smile on the front grille',
    talk: ['Where did Bramble look for the sheep?', 'Where were the sheep in the end?', 'What would you do on a farm?'],
    pages: [
      { text: 'Bramble was an old orange tractor. She lived on a hilly farm.', art: 'Bramble in a farmyard on green rolling hills with a red barn' },
      { text: 'Every morning, she carried hay to the sheep. Baa, baa!', art: 'Bramble pulling a trailer of hay to a field of fluffy white sheep' },
      { text: 'One morning, the gate was open. The sheep had gone!', art: 'an open wooden field gate and an empty green field, Bramble looking surprised' },
      { text: 'Bramble looked in the barn. Just a sleepy cat.', art: 'Bramble peeking into a red barn where a ginger cat sleeps on the straw' },
      { text: 'She looked by the pond. Just some noisy ducks.', art: 'Bramble by a farm pond with ducks quacking loudly' },
      { text: 'Then she heard a "Baa!" from the top of the hill.', art: 'Bramble at the bottom of a big green hill, looking up' },
      { text: 'Up, up, up went Bramble. Chug, chug, chug!', art: 'Bramble climbing a steep grassy hill with little puffs of smoke' },
      { text: 'There were the sheep, eating sweet grass in the sunshine.', art: 'the fluffy sheep happily eating grass at the top of the sunny hill' },
      { text: 'Bramble led them home, one by one, back through the gate.', art: 'Bramble leading a line of sheep down the hill and through the open gate' },
      { text: 'The farmer shut the gate tight. "Well done, Bramble!" Baa!', art: 'a farmer in a flat cap closing the gate, patting Bramble, the sheep safe in the field' },
    ],
  },
];

export function bookById(id) {
  return BOOKS.find((b) => b.id === id) ?? null;
}

export function pictureUrl(book, i) {
  return `./assets/books/${book.id}/${i + 1}.webp`;
}

export function coverUrl(book) {
  return `./assets/books/${book.id}/cover.webp`;
}

// One style line for every picture so the books look like one shelf. Thick outlines print well in black and white.
export const ART_STYLE = 'Children\'s picture book illustration in a warm, simple, flat style. Bold clean shapes, thick dark outlines, bright friendly colours, soft plain backgrounds, cosy gentle mood, wide landscape framing. Original design, not resembling any existing cartoon, TV show, toy or brand. No text, no letters, no numbers, no words, no signs with writing anywhere in the image.';
