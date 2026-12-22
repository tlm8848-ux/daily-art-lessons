LESSONS.push({
  id: 'star-map', style: 'Star maps', skill: 'Pictures out of dots', img: 'star-north.jpg', pos: '50% 50%',
  alt: 'A round printed map of the northern sky, crowded with animals and people, with an astronomer in each corner',
  by: 'Albrecht Dürer, The Celestial Map, Northern Hemisphere, 1515. The Metropolitan Museum of Art.',
  pitch: 'The whole northern sky on one sheet of paper, and it is very crowded up there.',
  story: { title: 'Somebody saw a whale', body: [
      'Every small number on this print is a star. The stars came first. The bears, the lion and the man with the snake were drawn around them, so that people could remember which was which.',
      'Three men in Nuremberg made it in 1515. Johannes Stabius had the idea, Conrad Heinfogel put the stars in the right places, and Albrecht Dürer drew everybody. It is one of the first two printed star maps in Europe. The other one shows the southern sky.',
      'Most of the people have their backs to us. That is because we are not on the ground, looking up. We are outside, looking in at the sky as if it were a ball.'],
    tryIt: { type: 'zoom', detail: 'star-north-close.jpg', x: 30, y: 55, s: 3, title: 'Try this: find the bear', ask: 'Drag the slider to get closer.', ends: ['The whole sky', 'The bear'],
      aha: 'Look at the long tail. Real bears don\'t have one, but there were three stars left over and they had to go somewhere. Those three are the handle of the Big Dipper.' } },
  history: [
    { y: '150', t: 'Ptolemy\'s list', d: 'Around this year Ptolemy, in Egypt, writes down the stars he knows and sorts them into 48 constellations.' },
    { y: '964', t: 'Al-Sufi', d: 'In Persia, the astronomer al-Sufi goes over the list again and adds a drawing of each one.' },
    { y: '1515', t: 'Dürer\'s sky', d: 'Both men are in the corners of this map, holding globes. Dürer put his sources in the picture.' },
    { y: '1603', t: 'A bigger atlas', d: 'Johann Bayer fills a whole book with star maps. Many of his figures turn their backs on us too.' }
  ],
  look: { img: 'star-south.jpg', alt: 'A round printed map of the southern sky with a whale, a hunter, a ship and a large empty area', by: 'Albrecht Dürer, The Celestial Globe, Southern Hemisphere, 1515. The Metropolitan Museum of Art.', dots: [
    { x: 37, y: 29, t: 'The whale', d: 'Whoever drew this had not met one. It has scales, a beard and a neck.' },
    { x: 42, y: 41, t: 'Nothing here', d: 'Ptolemy worked in Egypt. These stars never came up over his horizon, so nobody had put them on a list.' },
    { x: 13, y: 69, t: 'Who did what', d: 'Stabius ordered it, Heinfogel placed the stars and Dürer drew the pictures. It says so right here.' }] },
  extras: [
    { link: 'https://www.lindahall.org/about/news/scientist-of-the-day/albrecht-durer-2/', label: 'Dürer\'s star maps, Linda Hall Library', cap: 'A short read from a science library, with the maps in color.' },
    { link: 'https://www.metmuseum.org/art/collection/search/358366', label: 'The northern map, The Met', cap: 'The museum page. You can zoom in on all of them.' }],
  words: [['Constellation', 'A group of stars that people have agreed to see as a picture.'], ['Hemisphere', 'Half of a ball. The sky gets cut into two of them to fit on paper.'], ['Woodcut', 'A print from a block of wood. What is cut away stays white.']],
  practice: { mode: 'stars', title: 'Make a constellation', body: 'Drag from star to star. Then change the tool and draw.', start: 'Two stars are joined already.', colors: [],
    drills: { new: 'Join five stars, then draw an animal around them.', some: 'Join the stars first and decide what it is afterward.', exp: 'Use as few lines as you can. Three can be enough.' },
    kit: { any: '', pencil: '', paint: '', screen: '' } },
  kit: { any: 'Paper, a pen and something to make dots with. A handful of rice or lentils is ideal.', pencil: 'A black pen, a yellow pencil and a dark blue one.', paint: 'Dark blue paint, white or yellow for the stars, and a pen for the drawing.', screen: 'One layer for the stars, one for the lines, one for the animal.' },
  demoNote: 'The demo follows Dürer\'s whale. The stars are his, and the lines between them are ours. Make up your own.',
  steps: [
    { t: 'Drop the stars', min: [2, 3, 4], new: 'Drop ten grains of rice on the paper. Put a dot where each one landed.', some: 'Make three of the dots bigger than the others.', exp: 'Go outside and use real ones, if it is clear.', kit: { pencil: 'Dots with a pen.', paint: 'Dots with a pen or a small brush.', screen: 'Tap ten times with your eyes closed.' } },
    { t: 'Join some of them', min: [1, 2, 4], new: 'Connect the dots with light, straight lines. You don\'t have to use them all.', some: 'Turn the page around. Look at it from all four sides before you decide what it is.', exp: 'Keep the lines few. The gaps let people imagine.', kit: { pencil: 'Very light pencil.', paint: 'Very light pencil.', screen: 'Thin line on its own layer.' } },
    { t: 'Draw the outline', min: [4, 6, 9], new: 'Draw a creature or a person around the lines. Let the stars land where they land.', some: 'Put the brightest star on something important, like an eye or a paw.', exp: 'A star that doesn\'t fit is a gift. Give it a horn or a longer tail.', kit: { pencil: 'Pen, slowly.', paint: 'Waterproof pen.', screen: 'A clean line on a new layer.' } },
    { t: 'Do the face and the edges', min: [3, 5, 8], new: 'Draw the eye, the mouth and anything with spikes, fins or fur.', some: 'Make the lines thicker on the side away from the light.', exp: 'Give it a mood. Dürer\'s whale is worried about something.', kit: { pencil: 'Pen. Press harder in the dark places.', paint: 'Same pen, more lines.', screen: 'Vary the pressure.' } },
    { t: 'Cover it in small marks', min: [4, 6, 12], new: 'Fill the body with one kind of mark: scales, short hairs or curved lines.', some: 'Leave an empty patch, where the light hits.', exp: 'Follow the shape. The marks should bend where the body bends.', kit: { pencil: 'Lots of short lines.', paint: 'Lots of short lines.', screen: 'Lots of short lines. No pattern brush.' } },
    { t: 'Make it night', min: [3, 5, 8], new: 'Color the sky around it dark blue. Go over your stars in yellow.', some: 'Add a few small stars in the blue that belong to nobody.', exp: 'Write its name next to it, and what it is famous for.', kit: { pencil: 'Dark blue pencil, right up to the edge.', paint: 'Dark blue paint. Leave the creature the color of the paper.', screen: 'Fill a layer under the drawing.' } }],
  checks: ['You can still find the stars', 'The creature fits the dots, not the other way around', 'The brightest star is somewhere good', 'It has a name'],
  next: { new: 'Next time, use the same dots and find a different animal.', some: 'Next time, make two constellations that have an argument.', exp: 'Next time, draw a round map with six of your own on it.' },
  quiz: [
    { q: 'What came first, the stars or the pictures?', a: ['The stars', 'The pictures', 'They were drawn together'], c: 0, why: 'Heinfogel placed the stars from a list, and Dürer drew around them.' },
    { q: 'Why do the people have their backs to us?', a: ['They were shy', 'We see the sky from the outside', 'Backs are easier to draw'], c: 1, why: 'The map shows the sky the way you would see it on a globe.' },
    { q: 'Why is the southern map half empty?', a: ['The paper was damaged', 'Dürer ran out of time', 'Those stars were not on the list yet'], c: 2, why: 'Ptolemy worked in Egypt, and from there some of the southern stars never rise.' }]
});
