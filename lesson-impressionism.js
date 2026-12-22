LESSONS.push({
  id: 'impressionism', style: 'Impressionism', skill: 'Broken color', img: 'sunrise.jpg', pos: '62% 40%',
  alt: 'Impression, Sunrise by Claude Monet: a small orange sun over a misty blue harbor with rowing boats',
  by: 'Claude Monet, Impression, Sunrise, 1872. Musée Marmottan Monet, Paris.',
  pitch: "A critic saw this foggy harbor in 1874 and made fun of it. The insult became the name. You'll paint the same sunrise in loose dabs that don't touch.",
  story: { title: 'The insult that named a movement', body: [
      'In 1874 a group of painters in Paris skipped the official Salon and put on their own show. Claude Monet hung this view of the harbor at Le Havre and called it <i>Impression, Sunrise</i>.',
      'The critic Louis Leroy mocked it as a mere impression, not a finished painting. The name stuck, and some of the artists adopted it.'],
    tryIt: { type: 'gray', title: 'Try this: take the color away', ask: 'Drag the slider and watch the sun.', ends: ['Full color', 'No color'],
      aha: 'The sun almost disappears. It is nearly as light as the sky around it, so it glows through color alone. That is the trick you will use today.' } },
  history: [
    { y: '1841', t: 'Paint goes portable', d: 'John Goffe Rand, an American painter, invents the squeezable metal paint tube. Taking oil colors outdoors becomes far easier.' },
    { y: '1863', t: 'The rejects get a show', d: 'The official Salon turns away so much art that Napoleon III lets the public judge it. The rejected works draw bigger crowds than the Salon.' },
    { y: '1874', t: 'Thirty artists go it alone', d: 'They show together in the Paris studio of the photographer Nadar. Berthe Morisot joins, and takes part in seven of the eight group shows.' },
    { y: '1886', t: 'The last group show', d: 'After eight shows the group drifts apart. By now dealer Paul Durand-Ruel is taking their work to London and New York.' }
  ],
  look: { img: 'parasol.jpg', alt: 'Woman with a Parasol by Claude Monet: a woman in white on a grassy hill against a bright cloudy sky', by: 'Claude Monet, Woman with a Parasol, 1875. National Gallery of Art, Washington.',
    dots: [
    { x: 59, y: 57, t: 'The shadow is blue', d: 'The shaded side of a white dress is painted in blues and violets. Impressionists mostly gave shadows a color where earlier painters used grey or black.' },
    { x: 34, y: 84, t: 'Grass made of dabs', d: 'Yellow, green, blue and rust sit next to each other, barely mixed. From across a room they join into sunlit grass.' },
    { x: 22, y: 27, t: 'You can see the brush', d: 'The clouds are quick, loose strokes going different ways. Leaving them visible makes the air feel like it is moving.' }
  ] },
  extras: [
    { img: 'poppies.jpg', pos: '75% 50%', cap: 'Monet, Poppies, 1873. The flowers are just red dabs.', alt: 'A field of red poppies with a woman and child' },
    { img: 'cradle.jpg', pos: '50% 45%', cap: 'Berthe Morisot, The Cradle, 1872. Loose strokes become a sheer veil.', alt: 'A mother watches over a sleeping baby behind a white veil' }],
  words: [['Broken color', 'Separate strokes laid side by side instead of mixed smooth.'], ['En plein air', 'French for painting outdoors, in front of the subject.'], ['Salon', 'The official Paris art show. Getting in could make a career.']],
  practice: { mode: 'dab', title: 'Make green without using green', body: 'Put separate strokes side by side and let the eye do the mixing.', start: 'When the square is mostly full, press Step back to see it from across the room.', colors: [['Blue', '#2494c0'], ['Yellow', '#f4d02c'], ['Orange', '#f2743a'], ['Violet', '#7d6bb5'], ['White', '#fffdf6']],
  drills: {
    new: 'Fill the square with blue and yellow dabs. Leave small gaps, and never rub two colors together.',
    some: 'Fill it with blue and yellow, then add a few orange dabs. Watch how a little of the opposite color wakes up the rest.',
    exp: 'Make the left side feel sunny and the right side shaded, using the same colors in different amounts.'
  },
  kit: {
    any: 'Off screen, do the same on a scrap: short marks side by side, no blending.',
    pencil: 'On paper, press firmly and lift between marks. Shading back and forth will blend them.',
    paint: 'With paint, load the brush, make one touch, lift. Wipe the brush before you change color.',
    screen: 'In your drawing app, tap or make short flicks. Pick each color fresh, and leave smudge off.'
  } },
  kit: { any: 'Any paper or screen, and at least three colors: a blue, a yellow and an orange.', pencil: 'Paper, plus a blue, a green, a yellow, an orange and a dark blue. Soft pastels cover fastest.', paint: 'Thick paper or canvas, one flat brush, a rag, and blue, yellow, orange and white. No black.', screen: 'Any drawing app, one textured brush at full opacity, and one layer. Turn off smudge and blend.' },
  demoNote: "The demo is redrawn stroke by stroke from Monet's Impression, Sunrise.",
  steps: [
    { t: 'Block in the mist', min: [2, 3, 5],
      new: 'Cover the whole page in soft blue-grey with wide, flat strokes. Neatness does not matter.',
      some: 'Cover the page in blue-grey. Let it drift a little warmer at the top and greener at the bottom.',
      exp: 'Cover the page in close mid-tones. Keep the light and dark range narrow, because the whole effect depends on it.',
      kit: { pencil: 'Use the side of the pencil or pastel.', paint: 'Thin the paint so it dries quickly.', screen: 'Use your biggest brush.' } },
    { t: 'Warm the sky', min: [2, 4, 6],
      new: 'Add slanted strokes of peach and pink across the top. Leave some blue-grey showing.',
      some: 'Lay slanted peach, pink and grey strokes across the top third. Change the color every few marks.',
      exp: 'Set warm strokes against cool ones across the top third. Match their lightness so that only the color changes.',
      kit: { pencil: 'Go lightly over the first layer.', paint: 'Use thicker paint than before.', screen: 'Pick two peaches and one pink.' } },
    { t: 'Suggest the harbor', min: [3, 4, 7],
      new: 'Make a hazy band of blue across the middle, then a few upright lines for masts. Do not draw outlines.',
      some: 'Stack upright blue strokes for masts and chimneys. Make them paler as they go further back.',
      exp: 'Build masts, cranes and smoke from upright strokes only. Lose the edges wherever the mist is thickest.',
      kit: { pencil: 'Use the point for masts only.', paint: 'Use the thin edge of the brush.', screen: 'Drop the brush size by half.' } },
    { t: 'Break up the water', min: [3, 5, 9],
      new: 'Fill the lower half with short, flat dashes of green and blue. Leave gaps between them.',
      some: 'Use flat dashes of green, blue and violet. Make them larger and further apart as they come closer to you.',
      exp: 'Vary dash length, spacing and temperature to push the water back in space. Leave the first layer showing through.',
      kit: { pencil: 'Lift after every dash.', paint: 'One touch for each dash.', screen: 'Tap and flick, no long lines.' } },
    { t: 'Place the boats', min: [2, 4, 6],
      new: 'Add one small dark boat just below the middle. Use dark blue, not black. Five or six marks is enough.',
      some: 'Add a dark boat and a paler one behind it. Put a few broken marks below each for the reflection.',
      exp: 'Place your darkest dark in the near boat, then step the second one back in value. Mix the dark from color.',
      kit: { pencil: 'Layer dark blue over green.', paint: 'Mix blue with a touch of orange.', screen: 'Pick a deep teal, not black.' } },
    { t: 'Drop in the sun', min: [3, 5, 7],
      new: 'Add one bright orange circle, then short orange dashes straight down the water. Then stop.',
      some: 'Add the orange sun and its reflection in loose dashes. It glows because everything around it is blue.',
      exp: 'Match the sun to the lightness of the sky around it, then check it in black and white. It should almost vanish.',
      kit: { pencil: 'Press hardest here.', paint: 'Use thick orange, straight from the tube.', screen: 'Use your brightest orange.' } }
  ],
  checks: [
    'I can see separate strokes up close',
    'My shadows and darks have color in them',
    'The sun is the warmest thing in the picture',
    'It makes more sense from across the room'
  ],
  next: {
    new: 'Next time, try the same scene with only three colors.',
    some: 'Next time, paint the view from your own window at one time of day.',
    exp: 'Next time, paint one subject twice, morning and evening, as Monet did with his haystacks.'
  },
  quiz: [
    { q: 'Where did the name Impressionism come from?', a: ['A king', "A critic's insult", 'A paint brand'], c: 1, why: "Louis Leroy made fun of Monet's title, and the name stayed." },
    { q: "Why does Monet's sun glow?", a: ['It is much lighter than the sky', 'It has a black outline', 'It is orange against blue'], c: 2, why: 'It is about as light as the sky. The contrast is in the color.' },
    { q: 'Which invention made outdoor painting easier?', a: ['The paint tube', 'The camera', 'The pencil'], c: 0, why: 'From 1841, oil paint could be carried around in squeezable tubes.' }]
});
