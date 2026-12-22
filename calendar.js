// Which lesson falls on which day, and why. Lesson 1 was December 21, 2026. Every dated claim was checked against a source, listed in the app notes.
const PLAN = {
  0: ['impressionism', "It's the winter solstice, the shortest day of the year up north. The Impressionists raced to paint the light before it changed, and today there isn't much of it."],
  1: ['tiffany-lamp', 'On this day in 1882, a New Yorker named Edward Johnson lit the first electric Christmas tree. Within twenty years, a workshop in the same city was turning electric light into this.'],
  2: ['pixel-art', 'On this day in 1947, two scientists at Bell Labs showed off a new part called the transistor. Tiny versions of it run the screens we see pixels on.'],
  3: ['post-impressionism', 'Christmas Eve is a night for looking up. Van Gogh spent plenty of nights doing that, and this is the sky he remembered.'],
  4: ['chinese-ink-landscape', 'A quiet day in, for a lot of people. Guo Xi, who painted this, wrote that a good landscape lets you sit among streams and valleys without leaving your room.'],
  5: ['pop-art', "It's the day after Christmas and the stores are packed again. Pop artists looked at all that shopping and saw something worth painting."],
  6: ['islamic-geometric-design', 'The astronomer Johannes Kepler was born on this day in 1571. He worked out which flat shapes fit together around a point. Makers of patterns like this one had been putting that to use for centuries.'],
  7: ['cubism', 'On this day in 1895, a Paris audience paid to watch the Lumière brothers\' moving pictures. About twelve years later, painters in the same city tried to fit several views into one picture that stands still.'],
  10: ['pointillism', "New Year's Eve. Fireworks make a picture out of dots of colored light. Seurat did it with dots of paint."],
  11: ['art-nouveau', "On New Year's morning in 1895, Paris woke up to Alphonse Mucha's first poster for Sarah Bernhardt, pasted up all over the city. It made his name."],
  12: ['ukiyo-e', "In Japan, the first dream of the new year is supposed to tell your luck, and tonight is the night for it. The best thing to dream about is Mount Fuji. It's in this picture, if you look."]
};
const FIRST = Object.keys(PLAN).map(Number);
// days without a reason of their own bring an earlier lesson back, oldest first
const dayPlan = n => {
  if (PLAN[n]) return { id: PLAN[n][0], why: PLAN[n][1] };
  let free = 0; for (let i = 0; i < n; i++) if (!PLAN[i]) free++;
  return { id: PLAN[FIRST[free % FIRST.length]][0], again: FIRST[free % FIRST.length] };
};
