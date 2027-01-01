import { link } from "../machinery/manual.js";
// The last page of the book aboard: what is known about all this. docs/pile-driver.md has more.
const paper = (day, page) => `https://www.loc.gov/resource/sn83045610/${day}/ed-1/${page ? `?sp=${page}` : ""}`;
const photo = (set, n) => `https://digitalcollections.lib.washington.edu/digital/collection/${set}/id/${n}`;
const trautwine = "https://archive.org/details/civilengineerspo00traurich";
export const sources = `<p class="modern">This page is written today. The book itself was made for this site.</p>
  <h4>From sources</h4>
  <p>Henry A. Atkins, the first mayor of Seattle, had a steam pile driver, the <em>Dick Atkins</em>, “the best appointed ever on Puget Sound”. It would “go to any part of the Sound”. The Daily Intelligencer printed his notice from 1876 on, and in March 1878 it had him ${link(paper("1878-03-26"), "at a bridge over Black River")}. Who drove the piles of this wharf, nobody has written down.</p>
  <p>A photograph of June 1878, AY on this site, shows a pile driver on the deck at Seneca Street, and open water where these stakes stand. By 1884 the map has a lumber wharf here.</p>
  <p>A floating pile driver cost about $6,000 at Philadelphia. It needed an engineman, a cook and four or five others, burned half a ton of coal a day, and drove 15 to 20 piles in ten hours. Piles cost $7 to $8 each there with the driving. ${link(trautwine, "Trautwine, Civil Engineer’s Pocket-Book, 1883, pp. 320–323")}.</p>
  <p>Coal was $6 a ton in Seattle in 1876. ${link(paper("1876-10-04"), "Renton Coal Company, Daily Intelligencer")}. A foundry in the town cast a hammer of two thousand pounds. ${link(paper("1880-02-27", 3), "The same, February 27, 1880")}.</p>
  <p>The deck follows photographs of such scows: one that began the railroad to Walla Walla ${link(photo("seattle", 3856), "at Seattle in May 1874")}, and the one of George Savage ${link(photo("wastate", 710), "at Olympia about 1889")}. They have the long house with two pipes, the winch at its mouth, the ladder behind the leads, and the coils of line on a bare deck.</p>
  <h4>Supposed</h4>
  <p>What was paid here for a pile. We found no price from Puget Sound and took the one from Philadelphia. The piles, the wages and the machine are guesses between prices from other places. So are its ten years of life, for which we found no number at all. No photograph shows the inside of such a house. What stands in it follows the common practice of the time, and so do the stakes and the summer of 1878.</p>
  <h4>Worked out</h4>
  <p>The site reckons the fire, the steam, the lines, the fall of the hammer, and how far each blow drives the pile into the mud. Nobody has bored into this ground for us. In life the crew stood under a ton of iron, and one slip of the friction could kill.</p>`;
