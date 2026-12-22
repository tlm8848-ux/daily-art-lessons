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
  8: ['illuminated-letters', 'On this day in 1170, the archbishop Thomas Becket was killed inside Canterbury Cathedral. Before that century was out, artists were painting the scene into books made by hand.'],
  9: ['suprematism', 'On this day in 1915, you could walk into a gallery in Petrograd and see a plain black square hanging where a holy picture should be. The show was in its second week.'],
  10: ['pointillism', "New Year's Eve. Fireworks make a picture out of dots of colored light. Seurat did it with dots of paint."],
  11: ['art-nouveau', "On New Year's morning in 1895, Paris woke up to Alphonse Mucha's first poster for Sarah Bernhardt, pasted up all over the city. It made his name."],
  12: ['ukiyo-e', "In Japan, the first dream of the new year is supposed to tell your luck, and tonight is the night for it. The best thing to dream about is Mount Fuji. It's in this picture, if you look."],
  13: ['expressionism', 'The painter August Macke was born on this day in 1887. This horse is by his close friend Franz Marc. Both of them used color to show how things feel.'],
  14: ['orphism', 'Isaac Newton was born on this day in 1643. He took the colors of the rainbow and bent them into a circle. Two centuries later, painters in Paris were still going round and round with it.'],
  15: ['art-deco', 'Work on the Golden Gate Bridge started on this day in 1933. Its towers are Art Deco, the same style as this one, on the other side of the country.'],
  16: ['byzantine-mosaic', "It's Three Kings' Day. These are the three kings, on a church wall in Italy, and they have been carrying those gifts for about 1,450 years."],
  17: ['baroque', 'On this night in 1610, Galileo pointed a telescope at Jupiter and saw small points of light in the dark beside it. Ten years earlier, in Rome, Caravaggio had been doing his own work with light and darkness.'],
  18: ['fresco', 'Giotto died on this day in 1337. The people he painted on this wall have real weight, and painters have been learning from them ever since.'],
  19: ['cyanotype', 'On this day in 1839, scientists in Paris heard about a way to make light draw a picture. Four years later, Anna Atkins was filling a book with pictures drawn by the sun.'],
  20: ['greek-vase-painting', 'Tintin first appeared on this day in 1929, in a Belgian newspaper. Flat figures, clean lines, words coming out of their mouths. A potter in Athens had already done all of that about 2,500 years earlier.'],
  21: ['mannerism', 'Parmigianino was born on this day in 1503. At 21 he painted himself in a round mirror, giant hand and all.'],
  22: ['watercolor', 'John Singer Sargent was born on this day in 1856. Portraits made him rich. This is what he painted when he could do as he liked.'],
  23: ['korean-folk-painting', 'It is Korean American Day. On January 13, 1903, about a hundred people from Korea landed in Honolulu to start new lives. The magpie in this picture stands for good news.'],
  24: ['indian-court-painting', 'Today is Makar Sankranti, and the sky over Jaipur is full of kites. This lady, painted in the same part of India, has a toy on a string of her own.'],
  25: ['egyptian-tomb-painting', 'Egypt opened the High Dam at Aswan on this day in 1971. Whole temples had been moved out of the way of the water. This garden, from a tomb farther down the Nile, has a story about moving too.'],
  26: ['wax-portraits', 'On this day in 27 BC, the Roman Senate gave its first emperor a new name, Augustus. He had already taken Egypt, and before long painters there were making these.'],
  27: ['bosch-monsters', "It is Saint Anthony's Day. Demons came after him, the story says, and painters got to decide what demons look like."],
  28: ['story-quilts', "It is Martin Luther King Jr. Day. Harriet Powers was a Georgian too. She was born enslaved there in 1837, and she told the biggest stories she knew in cloth."],
  29: ['still-life', 'Paul Cézanne was born on this day in 1839. He spent much of his life looking at apples, and painters after him never saw a table the same way.'],
  30: ['calaveras', 'José Guadalupe Posada died on this day in 1913. He would probably have drawn himself like this.'],
  31: ['stencil-fashion', 'Christian Dior was born on this day in 1905. Years before he ran a fashion house he sold drawings of clothes. This page came out when he was nine.'],
  32: ['nocturne', 'The moon is full tonight. Whistler spent nights in a small boat on the Thames, looking hard, and painted the river later from memory.'],
  33: ['manet', 'Édouard Manet was born on this day in 1832. This boy was turned down for the big Paris show in 1866. He is in a museum in the same city now.'],
  34: ['gold-weights', 'On this day in 1848, James Marshall saw something shiny at a sawmill in California, and the gold rush was on. In West Africa, people had been weighing gold with little brass birds like this one for centuries.'],
  35: ['star-map', 'On this day in 2004, a small rover called Opportunity bounced down onto Mars inside a ball of airbags. People were mapping the sky long before they could send anything into it.'],
  36: ['painted-cotton', 'India became a republic on this day in 1950, with a constitution written by hand and decorated by artists. Indian painters had been famous all over the world long before that, for cloth like this.'],
  37: ['iznik-tiles', 'Mozart was born on this day in 1756. One of his best-known tunes is the Turkish March, from a time when Vienna was crazy about anything Turkish. This is the real thing, and it is older.'],
  38: ['silhouettes', 'Pride and Prejudice came out on this day in 1813, when a portrait often meant a profile cut from black paper.'],
  39: ['rinpa-irises', 'It is the end of January, and hardly anything is in bloom around New York. So here are some irises that have been in bloom for 300 years.'],
  40: ['benin-plaques', 'In these weeks in 1897, Britain was getting ready to attack Benin City. The soldiers took more than a thousand plaques like this one out of the palace.'],
  41: ['friedrich-moon', 'Franz Schubert was born on this day in 1797. He wrote songs about walking alone at night, and a German painter was making pictures of the same thing.'],
};
const FIRST = Object.keys(PLAN).map(Number);
// days without a reason of their own bring an earlier lesson back, oldest first
const dayPlan = n => {
  if (PLAN[n]) return { id: PLAN[n][0], why: PLAN[n][1] };
  let free = 0; for (let i = 0; i < n; i++) if (!PLAN[i]) free++;
  return { id: PLAN[FIRST[free % FIRST.length]][0], again: FIRST[free % FIRST.length] };
};
