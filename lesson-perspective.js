LESSONS.push({
  id: 'perspective', style: 'Renaissance perspective', skill: 'One point for a whole room', img: 'annunciation.jpg', pos: '45% 50%',
  alt: 'An angel kneels in a hall with a red striped floor, and Mary bows in the next room behind a row of pillars',
  by: 'Botticelli, The Annunciation, about 1490. The Metropolitan Museum of Art.',
  pitch: 'A hall you could walk into, on a panel no bigger than a laptop.',
  story: { title: 'Follow the floor', body: [
      'An angel has just come in, still half kneeling, with a message for Mary. She is in the next room with her book. Between them there is a row of pillars, and a floor that runs back and back to a small window.',
      'The panel is only about 12 inches wide. Botticelli made it look deep with a system that people in Florence had worked out some 70 years before. Every line that goes away from you, along the floor, the ceiling or the pillars, runs toward one single point.',
      'He scratched those lines into the panel before he painted, and some of them are still there. Once the lines were right, everything else could be soft: the wings, the curtain, the folds of her cloak.'],
    tryIt: { type: 'zoom', detail: 'annunciation-close.jpg', x: 37, y: 40, s: 2.6, title: 'Try this: look at the light', ask: 'Drag the slider to get closer.', ends: ['The hall', 'The angel'],
      aha: 'Thin gold lines come down from the left, across the wings and toward Mary. Real gold, on a painting this small.' } },
  history: [
    { y: '1420', t: 'A hole in a painting', d: 'Filippo Brunelleschi paints a building in Florence and drills a small hole in the picture. You look through the back, into a mirror, and the painting matches the real thing.' },
    { y: '1435', t: 'The manual', d: 'Leon Battista Alberti writes the method down, so that any painter can learn it.' },
    { y: '1490', t: 'This panel', d: 'Botticelli paints it for someone\'s home, probably for prayer. We don\'t know whose.' },
    { y: '1497', t: 'The bonfire', d: 'On February 7, followers of the friar Savonarola burn mirrors, dresses, books and paintings in the main square of Florence.' }
  ],
  look: { img: 'annunciation.jpg', alt: 'The same painting', by: 'The Annunciation, about 1490. The Metropolitan Museum of Art.', dots: [
    { x: 43, y: 86, t: 'The floor', d: 'Put a ruler on the edges of the red stripes at the sides. They all aim at the same place.' },
    { x: 62, y: 50, t: 'The pillar', d: 'It keeps the two of them apart. The angel has come as far as it can.' },
    { x: 71, y: 22, t: 'The curtain', d: 'The only soft thing hanging in all that stone. It has been pulled aside so we can see.' }] },
  extras: [
    { link: 'https://smarthistory.org/linear-perspective', label: 'Brunelleschi\'s experiment, Smarthistory', cap: 'How the hole and the mirror worked, with pictures.' },
    { link: 'https://www.metmuseum.org/perspectives/the-artist-project-mariko-mori', label: 'Mariko Mori on this painting, The Met', cap: 'What an artist from today sees in it.' }],
  words: [['Vanishing point', 'The spot where all the lines going away from you meet.'], ['Horizon line', 'The height of your eyes.'], ['Orthogonal', 'One of the lines that runs back to the vanishing point.']],
  practice: { mode: 'vanish', title: 'Move your eye', body: 'Drag anywhere. The room follows.', start: 'You are standing to one side now.', colors: [],
    drills: { new: 'Look at the room from the floor, then from the ceiling.', some: 'Show the lines and find where they meet.', exp: 'Put the point near one edge. How far can you go before it looks strange?' },
    kit: { any: '', pencil: '', paint: '', screen: '' } },
  kit: { any: 'Paper, a pencil, an eraser and a ruler, or anything with a straight edge.', pencil: 'A pencil for the lines, then gray, lilac and brick red.', paint: 'Pencil and ruler first, then thin washes.', screen: 'Use straight lines, or a perspective guide if your app has one.' },
  demoNote: 'The demo follows the painting. A hallway at home is perfect. Sit on the floor and look down it.',
  steps: [
    { t: 'Pick your point', min: [1, 2, 3], new: 'Draw a line across the page at the height of your eyes. Put one dot on it.', some: 'Not in the exact middle.', exp: 'Low line for a cat, high line for a bird.', kit: { pencil: 'Light pencil.', paint: 'Light pencil.', screen: 'A dot on its own layer.' } },
    { t: 'Draw the back wall', min: [1, 2, 3], new: 'Draw a small rectangle around the dot. That is the far end of the room.', some: 'The smaller it is, the longer the room.', exp: 'Put a door or a window in it.', kit: { pencil: 'Ruler, light.', paint: 'Ruler, light.', screen: 'A simple rectangle.' } },
    { t: 'Pull the lines', min: [3, 4, 6], new: 'From the dot, draw lines out through the corners of the rectangle to the edges of the page. Now you have a floor, a ceiling and two walls.', some: 'Turn the paper so that the ruler is comfortable.', exp: 'Add more lines along the floor for stripes.', kit: { pencil: 'Ruler. Keep it light, you will erase some.', paint: 'Ruler, light.', screen: 'Straight lines from the dot.' } },
    { t: 'Lay the floor', min: [3, 5, 8], new: 'Draw lines across the floor. Close together at the back, farther apart in front.', some: 'They stay level. Only the spaces change.', exp: 'Use a diagonal through the squares to check the spaces.', kit: { pencil: 'Brick red and white.', paint: 'Every second stripe red.', screen: 'Fill every second stripe.' } },
    { t: 'Color the walls', min: [3, 5, 8], new: 'Make one wall darker than the other. Darker toward the back.', some: 'Add pillars. Their tops and bottoms aim at the dot too.', exp: 'Give the pillars a light side and a dark side.', kit: { pencil: 'Gray and lilac.', paint: 'Thin gray washes.', screen: 'Three grays.' } },
    { t: 'Let someone in', min: [4, 6, 12], new: 'Add a person, with their head on your eye line. Then something soft, like a curtain.', some: 'If they are standing on your floor, their head stays on the line, near or far.', exp: 'Put one person in front and one at the back.', kit: { pencil: 'Any color that isn\'t gray.', paint: 'Your brightest color.', screen: 'A new layer on top.' } }],
  checks: ['The lines all run to one dot', 'The floor gets tighter toward the back', 'One wall is darker', 'You could walk in'],
  next: { new: 'Next time, draw your street from the middle of the sidewalk.', some: 'Next time, use two dots and draw a corner.', exp: 'Next time, do a staircase.' },
  quiz: [
    { q: 'Where do the lines meet?', a: ['At the vanishing point', 'At the angel', 'In the corner'], c: 0, why: 'One dot does the whole room.' },
    { q: 'What does the horizon line show?', a: ['The top of the wall', 'The height of your eyes', 'Where the floor stops'], c: 1, why: 'Sit down and it goes down with you.' },
    { q: 'How big is this painting?', a: ['As big as a wall', 'As big as a door', 'About 12 inches wide'], c: 2, why: 'It was made to be looked at from close up.' }]
});
