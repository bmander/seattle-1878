import { link } from "../machinery/manual.js";
// The last page of the book of the line: what is known about all this. docs/lake-line.md has more.
const book = (id) => `https://archive.org/details/${id}`;
export const sources = `<p class="modern">This page is written today. The book itself was made for this site.</p>
  <h4>From sources</h4>
  <p>From 1872 the coal of Newcastle came over two lakes and three short railways to a wharf at Pike Street. Clarence Bagley counts eleven handlings and about five dollars a ton at the start. ${link(book("historyofseattle01bagl"), "Bagley, History of Seattle, 1916, pp. 125–130")}. In 1877 W. A. Goodyear called it “a very expensive route to operate”. ${link(book("coalminesofweste00goodrich"), "Coal Mines of the Western Coast, pp. 107 and 127")}.</p>
  <p>The new railroad reached the mines in February 1878, and the last coal had come this way on January 29. ${link("https://pauldorpat.com/2010/08/28/seattle-now-then-2/", "Paul Dorpat")}. So this job is set in the autumn of 1877. Whoever walks up to her in May 1878 finds a line that had in truth just closed.</p>
  <p>Wages follow the ${link(book("cihm_15194"), "Central Pacific")} and what the ${link(book("washingtonterrit00wash"), "Territory")} told settlers in 1875. The wharf and its bunkers cost $30,000. A coal car cost $200 at Philadelphia, and an engine was worn out in sixteen years. ${link(book("civilengineerspo00traurich"), "Trautwine, Civil Engineer’s Pocket-Book, pp. 412–413")}.</p>
  <h4>Not as it was</h4>
  <p>Goodyear saw the loaded cars themselves go over the lakes on barges. On this line they are filled from a bin, and a derrick fills that out of a scow. Bagley gives a car two tons, and those here hold two thirds of one, which is as much as this engine takes over the hill.</p>
  <h4>Supposed</h4>
  <p>What the carrying was worth. The company had the mine and the line in one hand, and nobody has written down the share of each. On this line the coal is handled three times, and each of the eleven came to some forty-five cents with the hauling. Seventy-five cents for all of it is our guess. How the cars were let down to the wharf we have not found. The drum, its brake and the bell are guesses, and so are the prices of the engine, the track and the wood.</p>
  <h4>Worked out</h4>
  <p>The site reckons the fire, the steam, the grip of the wheels, the hill, the coal in every car and the pull on the rope. The real wharf stood for fourteen months before the shipworms had it down. Had we reckoned with that and not with five years, there would be nothing left for the owner at all.</p>`;
