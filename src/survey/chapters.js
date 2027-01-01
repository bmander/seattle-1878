// The research chapters that a building opens in the walk. Each is a file
// docs/research/<id>.md, which build.mjs compiles into research.json up to its
// first subheading. The names here are what the walk shows. A heading in the
// file may change without them.
export const titles = {
  "dzidzilalich": "Dzidzilalich, 1851 · what is drawn, and from what",
  "alki": "Alki Point, 1851 to 1903",
  "seattle-cemetery": "The Seattle Cemetery, 1864 to 1884",
  "denny-hill-south": "Looking south from Denny Hill",
  "moore-panorama-1872": "The panorama from the Moore house, about 1872",
  "from-the-cupola": "What the cupola saw, about 1872",
  "judkins-1884": "Pike, Union and Third in Judkins’s panorama, 1884",
  "denny-winter": "Pike and Pine from Denny Hill, winter of 1886",
  "hill-houses": "House studies on the hill",
  "front-and-stewart": "Front and Stewart",
  "belltown-1882": "Belltown from the hill at Lenora, autumn 1882",
  "belltown-1884": "Front Street at Virginia, about 1884",
  "stewart-124": "Who lived at 124 Stewart?",
  "pike-coal-wharf": "The coal wharf at Pike Street",
  "pike-valley-1878": "Pike Street and its shore, 1878 to 1881",
  "denny-residence": "The Denny residence near Union",
  "beach-below-front": "The beach below Front Street",
  "waterfront-1878": "The waterfront of 1878 to 1881 in six photographs",
  "union-street": "Union Street north of the university",
  "campus-gardens": "Gardens and houses between campus and the bay",
  "central-school-views": "Pike Street toward the university, about 1883",
  "campus-cottage": "The campus cottage in AB",
  "horton-home": "The home of Dexter Horton, about 1888",
  "third-avenue-school": "Third Avenue schoolhouse",
  "seneca-wharves": "The wharves at Seneca Street",
  "ocean-dock": "The Ocean Dock and the old wharves, 1882 and 1888",
  "plymouth-church": "First Plymouth Congregational Church",
  "brown-church": "Brown Church at Second Avenue",
  "madison-above-second": "Madison above Second",
  "house-5": "House 5 near Third and Madison",
  "baxter-store": "Baxter’s store at Front and Madison",
  "occidental-brotherhood": "The Occidental Brotherhood Building",
  "denny-front-street": "The Denny site on Front Street",
  "front-street-grade": "Front Street grade",
  "marion-six-buildings": "Six buildings on Marion",
  "twin-gables": "The twin gables at Second and Marion",
  "columbia-hillside": "Columbia hillside · Peterson S",
  "little-white-church": "The Little White Church",
  "block-31": "South of Columbia · block 31",
  "from-the-wharf": "From the wharf · Peterson F",
  "cherry-street": "The Cherry Street ascent",
  "block-28": "From Cherry to the Occidental · block 28",
  "occidental-hotel": "Occidental Hotel",
  "mill-street": "Mill Street and Front Street before the fire",
  "occidental-livery": "The livery behind the Occidental · S143",
  "yesler-mill-and-wharf": "The mill and Yesler’s wharf",
  "pioneer-place": "Pioneer Place and the commercial district",
  "mill-street-south": "Pioneer Place | Mill Street south side",
  "mill-street-shops": "Pioneer Place | The shops on the north side of Mill Street",
  "occidental-grocery": "Pioneer Place | The Occidental Grocery and the gallery of Sammis",
  "mill-street-commercial": "Mill Street toward Commercial",
  "mill-early-gables": "Two earlier gables near Mill",
  "mill-capped-gable": "The capped gable and its yard",
  "commercial-street": "Commercial Street from Mill through Main",
  "stone-burnett": "Stone & Burnett’s building, 1872 to 1882",
  "commercial-road-surfaces": "Reading different road surfaces",
  "commercial-first-studies": "First five studies",
  "san-francisco-hotel": "San Francisco Hotel grade",
  "commercial-bank": "The bank on Commercial Street",
  "mill-street-white-gable": "White gable on Mill Street",
  "good-help": "Our Lady of Good Help",
  "main-to-gas-cove": "Main Street to Gas Cove",
  "gas-works": "Seattle Gas Light works · Gas Cove",
  "lava-beds": "The Lava Beds · looking north on South Second",
  "lava-beds-foreground": "How the foreground fits P",
  "schoolhouse-roofs": "Roofs above the schoolhouse",
  "plummer-home": "The grove from the cupola and the Plummer home",
  "plummer-cameras": "Two distinct camera angles",
  "main-street-gable": "The gable across Main",
  "soap-works-chimney": "The chimney north of the Plummer home",
  "soap-works-trial-fit": "A trial fit for the chimney",
  "south-peninsula": "South peninsula · Jackson and King streets",
  "felker-house": "Felker House on Jackson Street · S406",
  "sammis-studio": "Inside the gallery of Sammis, 1864",
  "foliage-early": "Forest, brush and gardens before 1884",
  "lake-union": "Lake Union, its mill and the foot of Queen Anne Hill",
  "beacon-hill": "Beacon Hill · looking across the southern flats",
  "beacon-panorama": "Beacon Hill · the panorama of 1885",
  "south-of-jackson": "South of Jackson Street",
  "after-the-fire": "After the fire · Second Avenue and the slope above Columbia Street",
  "fremont-1903": "Fremont and Edgewater in 1903",
  "twelfth-avenue-south": "Beacon Hill · Twelfth Avenue South and the slope below it",
  "denny-school": "The Denny School",
  "central-school-1889": "The brick Central School",
  "water-tower": "The houses seen from the water tower",
  "engine-houses": "The engine houses at King Street, and buildings beside the rails",
  "beacon-railway": "Beacon Hill · the railway trestles, the cove and Twelfth Street",
  "gas-cove": "The gas cove and the houses under Beacon Hill",
  "glover-print": "The rest of the town · Glover’s print of 1878",
  "fremont-latona": "Fremont, Edgewater and Latona, a second look",
  "waterfront-cabins": "The hillside from the bay, and the Hotel York",
  "court-house-hill": "Seventh Street down to Fifth, 1891",
  "king-county-court-house": "Inside the King County Court House, 1891",
  "capitol-hill": "Capitol Hill and the lake, 1890 to 1903",
  "capitol-hill-1899": "Capitol Hill in 1899 · the reservoirs, the cemetery and the first houses",
};

// A chapter that the walk shows to its end, for its tables give the source of each detail.
export const whole = new Set(["dzidzilalich", "alki", "seattle-cemetery"]);
// Buildings that are known from words alone.
export const told = ({ id }) => /^(DZ|FC|CM)\d|^AK00([01]\d|2[0-2]|60)$/.test(id);

export const marionSites = new Set(["S004","S006","S007","S068","S461","S462"]);

export function chapters(site) {
  const { id, district } = site;
  const result = [];
  const add = (...names) => result.push(...names);
  if (site.record) return ["glover-print"];
  if (/^(MT00(06|08|09|10)|YT0(248|442|729)|CT000\d|FH0(171|179|305|332|435|476|483|484|493|496|498|509|525)|LC0016|VT0002)$/.test(id)) add("water-tower");
  if (id === "LH0004") add("king-county-court-house");
  if (/^(LH001[12]|BN0410|BN0661)$/.test(id)) add("denny-school");
  if (/^XH\d/.test(id)) add("capitol-hill-1899");
  if (id === "LH0008") add("central-school-1889");
  if (site.record) return ["Waterfront", "Yesler's wharf", "Wharves below Commercial Street"].includes(district) ? ["waterfront-1878", "glover-print"] : ["glover-print"];
  if (district === "Front & James" || id === "S202") add("block-28");
  if (/^(XF0007|TF00(13|18|44|46)|PS0(890|995)|NS1062)$/.test(id)) add("engine-houses");
  if (id === "S218") add("little-white-church");
  if (id === "S306") add("good-help");
  if (site.ridgePicks) add("block-31");
  else if (site.detailS) add("columbia-hillside");
  if (district === "Peterson waterfront") add("from-the-wharf","waterfront-1878");
  if (district === "Gas Cove" && id !== "S450") add("main-to-gas-cove");
  if (id === "S450") add("gas-works");
  if (id === "S449") add("mill-street-white-gable");
  if (id === "S441") add("madison-above-second");
  if (id === "S005") add("house-5");
  if (["S209","S429","S494","S496","S1034"].includes(id)) add("after-the-fire");
  if (/^LE00(1[7-9]|2[0-5])$/.test(id) || ["S246", "S261", "S271", "S272", "S279"].includes(id)) add("moore-panorama-1872");
  if (/^LE00(2[6-9]|3[0-2])$/.test(id) || ["S378", "S876", "S881", "S1005"].includes(id)) add("from-the-cupola");
  if (id === "S274") add("stewart-124");
  if (["S273","S274","S439","S440"].includes(id)) add("front-and-stewart");
  if (id === "S001") add("brown-church");
  if (id === "S002") add("plymouth-church");
  if (id === "S000") add("third-avenue-school");
  if (id === "S377") add("campus-cottage");
  if (id === "S371") add("horton-home");
  if (["S285", "S286", "S849", "S1232", "S1257", "S1260"].includes(id)) add("central-school-views");
  if (id === "S141") add("occidental-hotel");
  if (["S104","S105","S382","S500","S509","S510","S511"].includes(id)) add("mill-street");
  if (id === "S143") add("occidental-livery");
  if (id === "S384") add("san-francisco-hotel");
  if (id === "S138") add("commercial-bank");
  if (["S406","S408"].includes(id)) add("felker-house");
  if (id === "S406") add("sammis-studio");
  if (["S432","S433"].includes(id)) add("plummer-home","plummer-cameras");
  if (id === "S438") add("main-street-gable");
  if (id === "S437") add("soap-works-chimney","soap-works-trial-fit");
  if (["S434","S435","S436","S437","S438"].includes(id)) add("schoolhouse-roofs");
  if (id === "S132") add("stone-burnett");
  if (district === "Commercial Street" || ["S104","S105","S384"].includes(id))
    add("commercial-street","commercial-road-surfaces");
  if (["S095","S098","S104","S144","S146","S147","S148","S149","S387","S388","S389","S390"].includes(id))
    add("mill-street-south","mill-street-commercial");
  if (["S095","S098","S144","S146","S387","S388","S389"].includes(id)) add("occidental-grocery");
  if (["S091","S092","S1070","S1071","S1072","S1073"].includes(id)) add("mill-street-shops");
  if (district === "Mill & Commercial") add("pioneer-place");
  if (["S382","S383","S384","S385","S381"].includes(id)) add("commercial-first-studies");
  if (["P01","P02"].includes(id)) add("mill-early-gables","mill-capped-gable");
  if (district === "Lava Beds" || ["S429","S430","S431"].includes(id))
    add("lava-beds","lava-beds-foreground");
  if (["Jackson Street","King Street"].includes(district)) add("south-peninsula");
  if (["King Street","Lava Beds","Beacon Hill"].includes(district)) add("beacon-hill");
  if (district === "Beacon Hill") add("beacon-panorama"), add("beacon-railway");
  if (district === "Beacon Hill") add("beacon-panorama","gas-cove");
  if (district === "Seneca wharves") add("seneca-wharves");
  if (["S1533","S1545","S1546","S1547","S1548","S1549","S1554","S1557"].includes(id)) add("ocean-dock");
  if (district === "Below Front Street" || id === "S260") add("beach-below-front");
  if (id === "S260") add("denny-residence");
  if (id === "S072") add("denny-front-street");
  if (id === "S063") add("occidental-brotherhood");
  if (id === "S064") add("baxter-store");
  else if (district === "Waterfront") add("yesler-mill-and-wharf");
  if (marionSites.has(id)) add("marion-six-buildings");
  else if (id === "S009" || id === "S010") add("twin-gables");
  else if (district === "First Hill" && !["S000","S001","S002","S005","S441"].includes(id)) add("denny-hill-south");
  if (district === "Front Street") add("front-street-grade");
  if (district === "Cherry & James" || ["S202","S203","S207"].includes(id)) add("cherry-street");
  if (["S698", "S802", "S803"].includes(id)) add("pike-coal-wharf");
  if (["S689","S690","S842","S843","S867","S874","S1790"].includes(id)) add("judkins-1884");
  if (district === "Pike valley" || ["S442", "S443", "S444", "S446", "S698", "S801", "S809", "S1718"].includes(id)) add("pike-valley-1878");
  if (["Denny Hill","Pike valley"].includes(district) && !["S698","S273","S274","S439","S440"].includes(id))
    add("hill-houses","denny-hill-south");
  if (["Union & University","Campus"].includes(district)) add("campus-gardens","union-street");
  if (["Beacon Hill","Campus"].includes(district)) add("foliage-early");
  return result;
}
