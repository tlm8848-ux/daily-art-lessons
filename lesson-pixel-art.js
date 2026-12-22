LESSONS.push({
  id: 'pixel-art', style: 'Pixel art', skill: 'Working in a tiny grid', img: 'pixel-scene.png', pos: '65% 50%',
  alt: 'Pixel art scene: a cabin by a lake at sunset with mountains, pine trees and stars',
  by: 'Lake at sunset, made for this lesson with 25 colors.',
  pitch: 'Meet the art born from old computer screens, then build a magic potion one square at a time. You will learn to make every single mark count.',
  story: { img: 'wave.jpg', alt: 'The Great Wave by Hokusai, shown in large pixels', title: 'Making a lot from very little', by: 'Katsushika Hokusai, The Great Wave off Kanagawa, 1831, turned into pixels by this app.', body: [
      'Early computers could show only a few large dots and a handful of colors. Game artists had to make a hero, a monster or a spaceship out of almost nothing.',
      'Today a phone can show millions of colors, and people still choose to work this way. With so few squares, each one is a decision. That makes it one of the best ways to learn about shape and color.'],
    tryIt: { type: 'pix', title: 'Try this: how few squares do you need?', ask: 'Drag slowly and stop when you know what the picture is.', ends: ['8 squares wide', 'Every detail'], start: 0,
      aha: 'Most people know the Great Wave long before it is sharp. A strong shape and the right colors carry the picture. Detail comes last.' } },
  history: [
    { y: '1978', t: 'Invaders from space', d: 'Space Invaders fills arcades. Its aliens are only a few squares wide, and still easy to recognize.' },
    { y: '1982', t: 'It gets a name', d: 'Two researchers at Xerox, Adele Goldberg and Robert Flegal, use the words "pixel art" in print.' },
    { y: '1983', t: 'Icons on graph paper', d: 'Susan Kare sketches symbols for the Apple Macintosh by coloring in squares. Each icon is 32 squares wide.' },
    { y: '2010s', t: 'Back by choice', d: 'Games such as Terraria, Undertale and Stardew Valley use pixels because artists and players love them.' }
  ],
  look: { img: 'potion.png', alt: 'Pixel art potion bottle with pink liquid on a wooden table at night', by: 'Potion, made for this lesson on a grid 32 squares wide.', dots: [
    { x: 19, y: 70, t: 'A clean dark edge', d: 'The outline is one square thick all the way round. It steps like stairs, and your eye reads it as a curve.' },
    { x: 60, y: 77, t: 'A checkerboard that blends', d: 'Two pinks alternate like a chessboard. From further away they mix into a color in between. This is called dithering.' },
    { x: 33, y: 47, t: 'A few squares of shine', d: 'A handful of white squares is enough to say glass.' }] },
  extras: [
    { img: 'monet-pixels.jpg', pos: '50% 50%', cap: "Monet's Impression, Sunrise at 12, 24, 48 and 120 squares wide.", alt: 'The same painting shown four times with smaller and smaller pixels' },
    { link: 'https://www.moma.org/collection/works/188396', label: "See Susan Kare's icon sketch", cap: 'Susan Kare, graphic icon sketch, early 1980s. Museum of Modern Art, New York.' }],
  words: [['Pixel', 'Short for picture element: one square of a digital picture.'], ['Sprite', 'A small pixel picture of a character or object, often in a game.'], ['Dithering', 'Mixing two colors in a checked pattern to suggest a third.']],
  practice: { mode: 'pixel', title: 'Finish the heart', body: 'Tap a square to color it, or drag to paint several. Tap it again with the same color to erase.', start: 'The left half is done. Complete the right half to match.', colors: [['Outline', '#1d1b33'], ['Red', '#e03a5b'], ['Dark red', '#96204a'], ['Pink', '#ff9db0'], ['White', '#ffffff']],
    drills: { new: 'Complete the right half of the heart. Then add one white square for shine.', some: 'Finish the heart, add a shadow along the lower right, then press Shrink it to check it still reads.', exp: 'Clear the grid and draw a face in 16 by 16 squares with only three colors. Give it a mood.' },
    kit: { any: 'Off screen, use graph paper and color in whole squares only.', pencil: 'On graph paper, mark the outline with dots first, then fill it in.', paint: 'With paint, use square sticky notes on a wall instead. It works very well.', screen: 'In your drawing app, make a canvas 32 pixels wide and use a one-pixel hard brush.' } },
  kit: { any: 'Graph paper and five or six colors, or any drawing app with a tiny canvas.', pencil: 'Graph paper, a dark pen and colored pencils or markers.', paint: 'Paint is hard here. Try colored paper squares, sticky notes or cross-stitch thread.', screen: 'A drawing app set to a 32 by 32 pixel canvas, with a one-pixel brush and no smoothing.' },
  demoNote: 'The demo is an original potion bottle on a grid 32 squares wide.',
  steps: [
    { t: 'Fill in the silhouette', min: [3, 4, 6], new: 'Color in the whole bottle shape in one grey. Use only full squares.', some: 'Block in the shape in one color: round body, narrow neck, cork. Check it reads with no detail.', exp: 'Refine the curve so the steps change length smoothly, such as 1, 1, 2, 3, 5. Avoid jagged single squares.', kit: { pencil: 'Mark the center line first.', paint: 'Lay out one color of paper.', screen: 'Zoom in close.' } },
    { t: 'Draw the outline', min: [2, 3, 5], new: 'Put dark squares all round the outside edge.', some: 'Add a dark outline, one square thick, touching only at the corners.', exp: 'Outline in very dark blue or purple instead of black. Remove any square that makes a corner heavy.', kit: { pencil: 'Use a dark pen.', paint: 'Use your darkest paper.', screen: 'One-pixel brush.' } },
    { t: 'Choose your colors', min: [3, 4, 6], new: 'Color the cork brown, the glass pale blue and the potion pink.', some: 'Fill each part with one middle color. Use no more than four colors.', exp: 'Limit the palette first. Pick colors that can be shared between the glass, the liquid and the cork.', kit: { pencil: 'Test colors side by side.', paint: 'Sort your squares by color.', screen: 'Save a small palette.' } },
    { t: 'Add the shadows', min: [3, 5, 9], new: 'Use a darker pink along the bottom right of the potion.', some: 'Shade the lower right. Between light and dark, alternate squares like a chessboard.', exp: 'Shift the shadow toward purple instead of only darkening it. Use dithering only where a curve needs it.', kit: { pencil: 'Go over the pink twice.', paint: 'Use a darker paper.', screen: 'Do not use the blur tool.' } },
    { t: 'Add the shine', min: [1, 3, 5], new: 'Add a few white squares at the top left. Add some bubbles.', some: 'Put a short white highlight on the glass and light pink bubbles in the liquid.', exp: 'Use as few highlight squares as you can. Remove one, and if you miss it, put it back.', kit: { pencil: 'Leave the paper white.', paint: 'Use white paper.', screen: 'Use pure white once only.' } },
    { t: 'Build the background', min: [3, 6, 9], new: 'Fill the background with dark blue. Add a brown table and some stars.', some: 'Make a night sky in three blues with a dithered edge between them, and a wooden table.', exp: 'Keep the background lower in contrast than the bottle. Squint: the bottle should jump forward.', kit: { pencil: 'Color the sky last.', paint: 'Use the largest pieces here.', screen: 'Put it on its own layer.' } }],
  checks: ['I can tell what it is when it is tiny', 'I used only a few colors', 'My curves step evenly', 'Every square is there for a reason'],
  next: { new: 'Next time, draw your lunch in 16 by 16 squares.', some: 'Next time, make two versions of the potion and flip between them so it bubbles.', exp: 'Next time, draw a whole room using only four colors.' },
  quiz: [
    { q: 'What is dithering?', a: ['Shaking the camera', 'Checking two colors together to suggest a third', 'Making pixels rounder'], c: 1, why: 'It works like the dots in Pointillism: your eye does the mixing.' },
    { q: 'What did Susan Kare use to plan computer icons?', a: ['Graph paper', 'Oil paint', 'A camera'], c: 0, why: 'She colored in squares by hand, one for each pixel.' },
    { q: 'What should you get right first?', a: ['The tiny details', 'The background', 'The overall shape'], c: 2, why: 'If the silhouette reads, everything else is a bonus.' }]
});
