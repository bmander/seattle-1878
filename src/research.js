// The register ID identifies the whole structure. A point number can also
// be another structure's register number (notably point 324 vs site S324).
const files = {
  paired: ["Photographs and plans · 1878–88", "Twin-Gables.html"],
  parade: ["Paul Dorpat · Peiser’s Parade", "https://pauldorpat.com/2011/12/03/seattle-now-then-peisers-parade/"],
  second: ["Peiser and Judkins · Second Avenue in 1886", "https://pauldorpat.com/2018/04/28/seattle-now-then-5/"],
  marion: ["The block across Marion · Watkins and the Sanborn plan", "https://pauldorpat.com/2015/02/21/seattle-now-then-the-stetson-and-post-block/"],
  parishGrade: ["Street elevations · Washington and Mill", "survey/good-help/index.html#grade"],
  goodHelp: ["Six views of the spire · early photograph and grounds", "survey/good-help/index.html"],
  prefontaine: ["HistoryLink · Father Francis Xavier Prefontaine", "https://www.historylink.org/File/3633"],
  firstChurch: ["Seattle Now & Then · the church before and after 1882", "https://pauldorpat.com/2017/03/11/seattle-now-then-our-lady-of-good-help/"],
  millHill: ["The white gable · photograph, directories and maps", "survey/mill-hill/index.html"],
  beachStudy: ["Compare five waterfront roofs · AY and AC", "Front-Beach.html"],
  arthurStudy: ["Portraits, house plans and roof fit", "Denny-Residence.html"],
  arthurCurtis: ["Seattle Public Library · Arthur Denny house, ca. 1890", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1215"],
  arthur84: ["1884 Sanborn map · Front and Union", "https://www.loc.gov/item/sanborn09315_001/"],
  arthur88: ["1888 Sanborn map · Front and Union", "https://www.loc.gov/item/sanborn09315_002/"],
  dennyKey: ["Seattle in 1865 · numbered panorama and key, no. 12", "https://i0.wp.com/pauldorpat.com/wp-content/uploads/2018/02/CLIP-Sammis-Legend-WEB-copy.jpg"],
  dennyPhoto: ["AV · Seattle Public Library, SHP 22882", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2503"],
  dennyFrye: ["George Frye interview · September 27, 1883, p. 2", "https://www.loc.gov/resource/sn83045611/1883-09-27/ed-1/?sp=2"],
  dennyTrade: ["L. Rostein · 1882 directory, p. 54", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/964"],
  dennyUnion: ["A. A. Denny · 1876 directory, p. 51", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/10098"],
  dennyStudy: ["Compare AV with the key and read Frye’s interview", "Denny-Home.html"],
  dennyMemoir: ["Arthur Denny · Pioneer Days on Puget Sound, pp. 39, 67", "https://archive.org/details/pioneerdaysonpug00denn/page/39/mode/2up"],
  dennyFamily: ["Emily Inez Denny · Blazing the Way, pp. 61–62, 78, 262", "https://archive.org/details/blazingwayortrue00denn/page/62/mode/2up"],
  dennyLater: ["Peiser · the separate home near Union Street", "https://digitalcollections.lib.washington.edu/digital/collection/peiser/id/109"],
  dennyWinter: ["George Moore · before the seawall", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1453"],
  hall: ["Compare both gables · photographs and clippings", "Occidental-Brotherhood.html"],
  hallBay: ["F · Seattle Public Library, Elliott Bay", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1414"],
  hallStreet: ["A · Seattle Public Library, Front Street", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1461"],
  hallResult: ["November 9, 1878 · Waddell’s first official act", "https://www.loc.gov/resource/sn83045610/1878-11-09/ed-1/?sp=3"],
  hallLetter: ["November 14, 1878 · Letter to King County voters", "https://www.loc.gov/resource/sn83045610/1878-11-14/ed-1/?sp=2"],
  hallMeeting: ["October 14, 1878 · The wreck master’s challenge", "https://www.loc.gov/resource/sn83045610/1878-10-14/ed-1/?sp=2"],
  baxter: ["Compare Front Street · photographs, maps and clippings", "Baxter.html"],
  baxterMeeting: ["June 4, 1878 · Library annual meeting", "https://www.loc.gov/resource/sn83045610/1878-06-04/ed-1/?sp=3"],
  baxterTrade: ["July 10, 1878 · Baxter’s advertisement", "https://www.loc.gov/resource/sn83045610/1878-07-10/ed-1/?sp=4"],
  weed: ["The Weed and Leary house · dating the photographs", "Weed-Leary.html"],
  madison: ["Photographs F and AL · 1884 and 1888 plans", "Madison-comparison.jpg"],
  davis: ["The Davis households · census, directories and maps", "House-5.html"],
  smith: ["The Smith house? Directories, maps and clippings", "Smith-house.html"],
  later: ["Later photographs, 1884–1892", "Later-views-324.html"],
  front: ["Double house · compare reconstructions", "Front-and-Stewart.html"],
  plymouth: ["Plymouth Church · seven photographs", "Plymouth-Photographs.html"],
  olympic: ["Olympic Hall · compare elevations", "Plymouth-Comparison.html"],
  felker: ["Felker House · Peiser photograph and plan", "felker.html"],
  point: ["Jackson to King · peninsula and railway", "peninsula.html"],
  mill: ["The capped gable · photo study", "survey/mill-study.html"],
  main: ["Main Street roofs · maps and photographs", "survey/main-roofs.html"],
  grade: ["Commercial Street · plan, grade and sources", "commercial.html"],
  crossing: ["Commercial from Main · photograph study", "Commercial-Main.html"],
  slope: ["University slope · compare reconstructions", "University-Slope-Comparison.html"],
  houses: ["Denny Hill · six house studies", "survey/houses/index.html"],
  occidental: ["Compare the wooden hotel · five views", "Occidental-Hotel.html"],
  hotelStable: ["The livery · compare the photographs and plans", "Occidental-Stable.html"],
  hostler: ["C. Stevens · 1876 directory, p. 73", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/10120"],
  concord: ["The Occidental’s new omnibus · January 1878", "https://washingtondigitalnewspapers.org/?a=d&d=PSD18780126.1.6"],
  collins: ["John Collins & Co. · June 1878", "https://washingtondigitalnewspapers.org/?a=d&d=PSD18780622.1.7"],
  memorial: ["Garfield memorial · September 1881", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1297"],
  harness84: ["No. 13 · Mill Street on the 1884 plan", "https://storage.googleapis.com/seatimemap/1884/19/83985/183113.png"],
  harness88: ["No. 13 · Mill Street on the 1888 plan", "https://storage.googleapis.com/seatimemap/1888/19/83985/183113.png"],
  maggs: ["May 1, 1878 · J. S. Maggs’s advertisement, page 3", "https://www.loc.gov/resource/sn83045610/1878-05-01/ed-1/?sp=3"],
  schoolYard: ["South School · fencing and wide views", "survey/gasworks/index.html#school"],
  schoolDepot: ["AS · Railway yard, ca. 1880 · SPL 22751", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2382"],
  schoolMill: ["AQ · Stetson and Post mill, ca. 1882 · SPL 22761", "https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2392"],
  schoolLots: ["Seattle Public Schools · Gatzert history, pp. 159–160", "https://www.seattleschools.org/wp-content/uploads/2024/04/Building-for-Learning-2022-Gatzert.pdf"],
  southSchool: ["Bagley · History of Seattle, vol. I, p. 164", "https://archive.org/details/historyofseattle01bagl/page/164/mode/1up"],
  fire: ["May 8, 1878 · A Big Blaze", "https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18780508.1.3"],
  gasworks: ["Gas Cove · photographs, map and newspaper accounts", "survey/gasworks/index.html"],
  gas1876: ["The Seattle Gas Works · October 19, 1876", "https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18761019.1.2"],
  gas1878: ["Coal from Nanaimo · July 20, 1878", "https://washingtondigitalnewspapers.org/?a=d&d=PSD18780720.1.6"],
  map: ["Glover’s 1878 bird’s-eye view", "https://www.loc.gov/item/75696660/"],
};

// Add new research here without touching the surveyed coordinates.
const twins = {
  studies: ["paired", "parade", "second", "marion"],
  text: "Two homes shared the long porch at the southeast corner of Second and Marion. Look between the middle posts for the two doors. The 1884 Sanborn plan shows a pair of one-and-a-half-storey dwellings, each with a short rear wing. In 1888 the map labels the pair “Furnished Rms.”",
  reconstruction: "Peterson’s two wharf views set the width and porch height. The pierced brackets and rail follow a close view from about 1887–88. The stairs, paint and date of the ornament are uncertain.",
};
const marionSites = new Set(["S004","S006","S007","S068","S461","S462"]);
export const histories = {
  S004: { title: "Frye barn", text: "Look just north of the house in AZ. The ridge ends above a narrow boarded wall and the roof continues down over a lower bay. By June 1878 the stepped front on Front Street hides much of this end of the barn." },
  S006: { title: "The Frye home on Marion", text: "The house was already here when the photographer of AZ looked across the beach. Follow the south gable, attic window and chimney in G to distinguish it from the trees and fence in Peterson’s later waterfront view. The three views suggest a main block about 6.9 by 8.5 metres." },
  S007: { title: "House 6 above the Frye home", text: "The clearest view comes in winter. Follow the fence uphill from the Frye home in BA to the tall white gable. The ridge is still visible through the trees in F. The Viewfinder number identifies the house in the photographs. Its occupant remains unknown." },
  S068: { title: "The first gable south of Marion", text: "The corner looks like a very small cottage from the wharf. Looking along Front in G reveals a much longer building running uphill. The gable near this spot in the earlier photograph AZ is a different control point." },
  S461: { title: "The stepped front on Front Street", text: "The tall front appears about 1.7 metres higher in F than in the winter view BA, assuming the same frontage line. The top corners give that estimate. Both window centres and both lower corners agree. This is consistent with the building being raised during street work. Its identity and the cause of the shift remain uncertain." },
  S462: { title: "Small gable near Second Street", text: "The short ridge peeking out over the trees above the Frye home may be the roof in AZ and BA. Its sightlines meet at a shallow angle. Keeping the walls behind the Second Street fence moves the near peak about 1.7 metres from the intersection, so its position and depth remain uncertain." },
  S009: { ...twins, title: "The Marion end · later 822 Second" },
  S010: { ...twins, title: "The south half · later 820 Second" },
  S306: {
    studies: ["parishGrade", "goodHelp", "prefontaine", "firstChurch", "map"],
    title: "Father Prefontaine’s garden",
    text: "Seattle’s first Catholic church stood at Third and Washington. Father Francis Xavier Prefontaine cleared the wooded lot and helped build the chapel, dedicated in the fall of 1870. Behind it he grew flowers and vegetables and made a rockery beside the creek that drained First Hill. Follow its west bank past Main Street to Gas Cove.",
    reconstruction: "The yard sits above Washington Street. In 1888 Sanborn marked a 20-foot descent along the church frontage from Mill to Washington. We used that later slope to estimate the earlier ground. Glover’s drawing suggests the creek’s course, though trees hide the bends. The 30 by 60 foot nave retains its small entrance, before the wings and long flights of steps seen in later photographs.",
  },
  S050: {
    studies:["schoolYard","schoolDepot","schoolMill","schoolLots","southSchool"],
    title:"Two rooms for the south end",
    text:"In June 1873 the school district bought two lots on Main from Thomas Clancy for $765. Charles Coppin built a two-room school that year. Pupils south of Cherry Street attended here. Anna Theobalds was the first principal, assisted by Mary A. Smith.",
    reconstruction:"Look below the white gable in the King Street photograph for pale fences running down the slope. We used the district’s 0.33-acre site to estimate the size of the schoolyard and carried the later fencing back to May 1878.",
  },
  S454: {
    studies:["gasworks","map","fire"],
    title:"At the creek mouth",
    text:"Glover draws two long roofs and a gallery over the water. On May 7, six days after this walk, an empty two-storey building burned near the works. The newspaper locates the fire partly in Fifth and Jackson. It is unclear whether this was the same building.",
    reconstruction:"The later King Street photograph cannot settle the identification.",
  },
  S450: {
    studies: ["gasworks","map","gas1876","gas1878"],
    title: "Coal for the city lamps",
    text: "Here at the head of Gas Cove, workers heated coal in sealed vessels called retorts. The gas went into storage before flowing to lamps around Seattle. In October 1876 the Daily Intelligencer counted 130 meters and 18 street lamps. In July 1878 the schooner Mary Parker unloaded Nanaimo coal at the works.",
    reconstruction: "Glover marks this wharf as No. 17. The many-sided building probably enclosed the gas holder. The iron holder installed in 1881 and the brick plant of 1882 came later.",
  },
  S449: {
    studies: ["millHill", "map"],
    title: "Could this be Charles Naher’s home?",
    text: "Look above the shops at the far end of Mill Street. The small white gable resembles a solitary hillside cottage in Glover’s 1878 bird’s-eye view. The 1876 and 1879 directories place jeweler Charles Naher at Mill and Seventh. By 1884 the directory gives his home as the southwest corner. No record yet ties him directly to this photograph.",
    reconstruction: "The 1888 fire insurance plan suggests a story and a half with a lower wing. The model sits about six metres closer to Mill to match the gable in K. The doors, sash layout, fence and trees are conjectural.",
  },
  S143: {
    title: "The livery behind the Occidental?",
    text: "The 1884 fire insurance map labels this spot “Livery.” John Collins & Co. ran the Occidental in 1878. The hotel sent its new Concord omnibus to meet the steamer City of Panama that January. C. Stevens, a hostler, appears at the hotel in the 1876 directory.",
    reconstruction: "The hotel probably used this stable. Its separate ownership and the identity of its keeper in May 1878 remain uncertain.",
    studies: ["hotelStable","hostler","concord","collins","memorial"],
  },
  S148: {
    title: "Across the alley from the harness shop",
    text: "On May 1, 1878, Maggs advertised an upstairs office on Mill Street east of the Occidental Hotel. Patients could find it above the saddle and harness store.",
    reconstruction: "In L the dentist’s sign overlaps this building, but the post and the smaller harness sign are closer to the camera. The 1884 map puts the harness business across the alley at No. 13.",
    studies: ["maggs","harness84","harness88"],
  },
  S149: {
    title: "The saddle and harness store",
    text: "The harness sign appears in Kellog’s 1874 photograph looking west on Mill Street. On May 1, 1878, dentist J. S. Maggs used a saddle and harness store east of the Occidental Hotel to give directions to his office upstairs.",
    reconstruction: "On the 1884 map, No. 13 is a narrow harness shop with a projection over the walk. K shows a short crossed rail returning from the outer post to the storefront. Matching it with L places the post about 70 cm downhill of point 182. It still appears about two pixels low in K. We put both signs on the gallery. The later maps cannot establish the 1874 tenants or the exact sign supports.",
    studies: ["maggs","harness84","harness88"],
  },
  S380: {
    title: "A flour mill on shifting ground",
    text: "Isaac W. Buzby ground wheat by steam at the foot of Seneca. In February 1878 the Daily Intelligencer reported that sliding fill from Front Street had knocked his machinery out of line. By May 1879 the mill stood about forty feet farther out over the bay. Crews were building a large addition on its west side.",
    reconstruction: "B shows two loading doors and a smaller opening under the peak. The name comes from the directory, the later Star Building map label and the reported reuse of the mill. No legible sign confirms it.",
  },
  S260: {
    title: "A house above Front Street",
    text: "Peiser’s portrait shows a stair through a retaining wall, paired arched windows and a porch with carved brackets. The north views show a much plainer wall and a long kitchen wing. The 1884 Sanborn plan already records the projecting bays. That conflicts with a later inscription dating construction to 1886. The University of Washington gives 1865.",
    reconstruction: "Point 313 fixes the front peak. The east peak follows the photographs and the block line, about 3.5 m south of survey point 312. The exact trim in 1878 remains uncertain.",
    studies: ["arthurStudy","beachStudy","arthurCurtis","arthur84","arthur88"],
  },
  S072: {
    title: "Arthur Denny’s old home",
    text: "A later key to the 1865 panorama places No. 12, Arthur Denny’s home, beside this gable. In 1883 George Frye described a hewn-timber house on the site where he had married Louisa Denny. It remained a dwelling until about 1881. Frye added a shopfront, then sold the house to his tenant, who moved it to make way for the opera house. The gable is a likely match. Its connection to the 1853 post office cabin remains uncertain.",
    reconstruction: "BA shows two sash windows beside a pale opening on the left. We model a single door there. Only F shows the rounded silhouette overlapping the street rail. Its position is unknown.",
    studies: ["dennyStudy","dennyKey","dennyPhoto","dennyFrye","dennyUnion","dennyTrade","dennyMemoir","dennyFamily","dennyWinter","dennyLater"],
  },
  S063: {
    title: "A meeting hall beyond the seawall",
    text: "Two Seattle Public Library photographs identify the pale gable south of Baxter’s as the Occidental Brotherhood Building. In 1878, Ike Waddell invited members to the hall for a November 1 campaign meeting. He won the election for wreck master and made his opponent, L. Diller, his deputy. Waddell called Diller an influential member of the order.",
    reconstruction: "In A the street railing appears to run right past the doors. Matching it to the top of the log wall in F suggests about eight metres of water between the fill and the hall. The street here sits just below the grade at the YMCA. A sloping bridge meets the south stair. The steps down to the paired doors are inferred.",
    studies: ["hall","hallStreet","hallBay","hallMeeting","hallResult","hallLetter"],
  },
  S064: {
    title: "A library above a liquor wholesaler",
    text: "On Tuesday, June 4, 1878, the Seattle Library Association was due to elect officers at 7:30 upstairs at Front and Madison. The YMCA had given the library a room off its hall. Below, Sutcliffe Baxter’s firm sold imported liquor and tobacco to the trade and shipped furs to London.",
    reconstruction: "In F, the street meets the south wall just below the middle row of windows. The shop door opens onto the raised boardwalk. A stair descends about 6.6 m to the landing.",
    studies: ["baxter","baxterMeeting","baxterTrade"],
  },
  S274: {
    title: "124 Stewart · J. D. Smith’s house?",
    text: "In 1877, Mrs. H. R. Spangle advertised dressmaking at J. D. Smith’s house at Second and Stewart. The directories give no corner. The 1893 Sanborn map shows “Furnished Rooms” here on the northwest corner.",
    studies: ["smith", "later"],
  },
  S441: {
    studies: ["weed", "madison"],
    title: "Two mayors at 208 Madison Street",
    text: "Dr. Gideon Allen Weed built this house in 1876, the year Seattle elected him mayor. He saw patients here in the afternoons. The Prosch album records a sale to M. V. B. Stacey and a resale to John Leary, who lived here by 1882 and became mayor in 1884. Shops later took over much of the lawn along Second Avenue.",
  },
  S005: {
    title: "Third and Madison · Simon Davis’s home?",
    text: "The 1879 directory puts storekeeper S. Davis at this intersection. In 1880 the census recorded Simon, his wife, six children and his mother-in-law on Third. Two directories place him on this northwest corner, though one says northeast. The family’s move-in date is unknown.",
    studies: ["davis"],
  },
  S273: { studies: ["front"] },
  S001: { title: "Second Avenue", text: "The south roof in the wharf panorama and the north roof in AR each show two dormers. The earlier west peak in AV may belong to a different phase of the church." },
  S002: {
    title: "First Plymouth Congregational Church",
    text: "Dedicated in 1873, this church stood on Second near Spring. Later photographers captured it as Olympic Hall. Their closer views reveal a diamond-paned west window and pointed louvers. Those details may have changed since 1878.",
    studies: ["plymouth","olympic"],
  },
  S000: { text: "The cupola view shows the east windows. A view from Washington Street helps identify two possible entrances. Two ridge ends and the bell cap locate the schoolhouse. The steps and the ground around them are estimates." },
  S370: { text: "The university cupola served as a camera position as well as a landmark. Photograph AB looks out over the schoolhouse toward the mill. The peak and the base of a column help place the campus model in the views from across town.", studies: ["slope"] },
  S371: { text: "The back chimney and west peak locate the Horton home in the Denny Hill panoramas. Compare U and V for the roof and Y for the view along Third. The arrangement of the grounds is less certain.", studies: ["slope"] },
  S377: { text: "The north wall appears below the university cupola in AB. That single photograph guides both windows and the door. Three more views help locate the roof peak." },
  S099: { text: "Two points on the high roof give a ridge about 62 m long. The stack and low roof provide separate checks. The wharf outline follows a later map from 1884, so its exact extent in 1878 remains uncertain." },
  S141: {
    title: "The gallery on Pioneer Place",
    text: "John Collins & Co. ran the wooden Occidental in 1878. Its gallery turned both corners. The diamond rails visible above the crowd at the 1881 Garfield memorial already appear in the 1874 view down Mill Street.",
    reconstruction: "Opposite views of the long roof put its ridge near 32 metres. Two gable peaks and the corner of the rail fix its position. The rear openings, steps and slope beneath the gallery are estimates.",
    studies: ["occidental","collins","concord","memorial","hotelStable"],
  },
  S275: { text: "Looking up Second from Pike in AA, the three-window front stands in front of 124 Stewart. Point 238 marks the nearer southeast eave. The distant gallery house is mostly hidden.", studies: ["later"] },
  S406: { title: "Jackson Street · 1853–1889", text: "Captain Leonard Felker built this house in 1853. Mary Ann Conklin managed it. The west peak locates the main building, while the second measured feature belongs to a separate service shed.", studies: ["felker"] },
  S432: { studies: ["main","map"] },
  S433: { studies: ["main","map"] },
  S438: { text: "In 1876 the city council authorized renting Mrs. Plummer’s stable for the fire engine. Records from 1880 connect the lot to the Plummers and W. H. Bow. The identification of the white gable remains tentative." },
};

export function chapters(site) {
  const { id, district } = site;
  const result = [];
  const add = (...names) => result.push(...names);
  if (site.record) return ["The rest of the town · Glover’s print of 1878"];
  if (district === "Front & James" || id === "S202") add("From Cherry to the Occidental · block 28");
  if (id === "S218") add("The Little White Church");
  if (id === "S306") add("Our Lady of Good Help");
  if (site.ridgePicks) add("South of Columbia · block 31");
  else if (site.detailS) add("Columbia hillside · Peterson S");
  if (district === "Peterson waterfront") add("From the wharf · Peterson F");
  if (district === "Gas Cove" && id !== "S450") add("Main Street to Gas Cove");
  if (id === "S450") add("Seattle Gas Light works · Gas Cove");
  if (id === "S449") add("White gable on Mill Street");
  if (id === "S441") add("Madison above Second");
  if (id === "S005") add("House 5 near Third and Madison");
  if (id === "S274") add("Who lived at 124 Stewart?");
  if (["S273","S274","S439","S440"].includes(id)) add("Front and Stewart");
  if (id === "S001") add("Brown Church at Second Avenue");
  if (id === "S002") add("First Plymouth Congregational Church");
  if (id === "S000") add("Third Avenue schoolhouse");
  if (id === "S377") add("The campus cottage in AB");
  if (id === "S141") add("Occidental Hotel");
  if (id === "S143") add("The livery behind the Occidental · S143");
  if (id === "S384") add("San Francisco Hotel grade");
  if (id === "S138") add("The bank on Commercial Street");
  if (["S406","S408"].includes(id)) add("Felker House on Jackson Street · S406");
  if (["S432","S433"].includes(id)) add("The grove from the cupola and the Plummer home","Two distinct camera angles");
  if (id === "S438") add("The gable across Main");
  if (id === "S437") add("The chimney north of the Plummer home","A trial fit for the chimney");
  if (["S434","S435","S436","S437","S438"].includes(id)) add("Roofs above the schoolhouse");
  if (district === "Commercial Street" || ["S104","S105","S384"].includes(id))
    add("Commercial Street from Mill through Main","Reading different road surfaces");
  if (["S095","S098","S104","S144","S145","S146","S147","S148","S149","S387","S388","S389","S390"].includes(id))
    add("Pioneer Place | Mill Street south side","Mill Street toward Commercial");
  if (district === "Mill & Commercial") add("Pioneer Place and the commercial district");
  if (["S382","S383","S384","S385","S386","S381"].includes(id)) add("First six studies");
  if (["P01","P02"].includes(id)) add("Two earlier gables near Mill","The capped gable and its yard");
  if (district === "Lava Beds" || ["S429","S430","S431"].includes(id))
    add("The Lava Beds · looking north on South Second","How the foreground fits P");
  if (["Jackson Street","King Street"].includes(district)) add("South peninsula · Jackson and King streets");
  if (["King Street","Lava Beds","Beacon Hill"].includes(district)) add("Beacon Hill · looking across the southern flats");
  if (district === "Seneca wharves") add("The wharves at Seneca Street");
  if (district === "Below Front Street" || id === "S260") add("The beach below Front Street");
  if (id === "S260") add("The Denny residence near Union");
  if (id === "S072") add("The Denny site on Front Street");
  if (id === "S063") add("The Occidental Brotherhood Building");
  if (id === "S064") add("Baxter’s store at Front and Madison");
  else if (district === "Waterfront") add("The mill and Yesler’s wharf");
  if (marionSites.has(id)) add("Six buildings on Marion");
  else if (id === "S009" || id === "S010") add("The twin gables at Second and Marion");
  else if (district === "First Hill" && !["S000","S001","S002","S005","S441"].includes(id)) add("Looking south from Denny Hill");
  if (district === "Front Street") add("Front Street grade");
  if (district === "Cherry & James" || ["S202","S203","S207"].includes(id)) add("The Cherry Street ascent");
  if (id === "S698") add("The coal wharf at Pike Street");
  if (["Denny Hill","Pike valley"].includes(district) && !["S698","S273","S274","S439","S440"].includes(id))
    add("House studies on the hill","Looking south from Denny Hill");
  if (["Union & University","Campus"].includes(district)) add("Gardens and houses between campus and the bay","Union Street north of the university");
  return result;
}

export function researchFor(site, points) {
  const { id, district } = site;
  const entry = histories[id] || {};
  const docs = new Map();
  function link(label, url) {
    if (!docs.has(url)) docs.set(url, label);
  }
  const study = key => link(...files[key]);
  if (site.record) {
    link(files.map[0], "https://www.loc.gov/item/75696660/");
    for (const [url,label] of Object.entries(site.links ?? {})) link(label + " · " + new URL(url).hostname.replace("www.",""), url);
  }
  if (id === "S698") {
    link("Peterson’s wharf view, about 1876 · Paul Dorpat", "https://pauldorpat.com/peterson-pike-wharf-c76web/");
    link("The ruins, about 1881 · Paul Dorpat", "https://pauldorpat.com/2010/07/18/seattle-now-then-pike-pier/");
    link("The collapse of 1877 · PCAD, King Street wharf", "https://pcad.lib.washington.edu/building/20069");
  }
  if (district === "Front & James" || id === "S202") {
    link("Block 28 · compare the maps and walk the block","survey/block28/index.html#"+id);
    link("Sanborn · Seattle, 1884","https://www.loc.gov/item/sanborn09315_001/");
    const paper=(caption,issue)=>link(caption,"https://washingtondigitalnewspapers.org/?a=d&d="+issue);
    if(id==="S500"){
      paper("Show windows and sidewalk · December 28, 1877","DAILINT18771228.1.3");
      paper("Jamieson moves in · January 12, 1878","PSD18780112.1.5");
    }
    if(id==="S501") link("1879 directory · Hillory Butler","https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/2618");
    if(id==="S502") {
      paper("Watch repair behind the hall · May 10, 1878","DAILINT18780510.1.1");
      paper("J. L. Jamieson · July 20, 1878","PSD18780720.1.4");
    }
    if(["S503","S504","S505"].includes(id)){
      paper("Next door to the Dispatch · January 15, 1878","DAILINT18780115.1.1");
      paper("Dispatch · James Street, April 13, 1878","PSD18780413.1.2");
      paper("Calhoun’s office · May 1, 1878","DAILINT18780501.1.1");
    }
  }
  if (["S218","S497","S498"].includes(id)) {
    link("Compare the church and parsonage", "survey/methodist/index.html");
    link("The White Church · Seattle Public Library, 15012","https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2216");
    link("First Church · illustrated timeline","https://firstchurchseattle.org/about/history/timeline/");
  }
  if (id==="S218") {
    link("Stand on Second","?place=whiteChurch");
    link("Earlier tower · Front from Washington","?photo=AD&mark=YVWO3A2VWDOAQ");
    link("Central spire · Peterson","?photo=S&mark=FEJWBHEL5VFAK");
    link("Early drawing · Seattle Public Library, 23062","https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2614");
  }
  if (site.ridgePicks) {
    link("Block 31 · compare the rooflines", "survey/block31.html#"+id);
    link("Look up Columbia · Peterson S", "?photo=S&mark=block31");
    link("Stand across from this house","?place="+({S497:"southColumbia",S498:"churchRow",S499:"columbiaHill"})[id]);
    link("Sanborn · Seattle in 1884", "https://www.loc.gov/item/sanborn09315_001/");
    if(id==="S497")link("The porch at right · Peiser, 1886","https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2226");
  }
  if (id==="S485") {
    link("Second and Columbia · eight photographs", "survey/stacy/index.html");
    link("Compare the boardwalk · Peterson S", "?photo=S&mark=columbiaWalk");
    link("Climb Columbia across Second", "?place=columbiaWalk");
    link("Walk to the veranda", "?place=stacy");
  }
  if (site.detailS && !site.ridgePicks) {
    link("Compare the whole hillside · Peterson S", "?photo=S&mark=columbia");
    link("Walk uphill from Front", "?place=columbia");
    link("Sanborn · 1884, blocks 36 and 37", files.arthur84[1]);
  }
  if (id==="S461") link("Test the earlier height · BA and F","Marion.html#case");
  if (marionSites.has(id)) link("Nine views · compare the rooflines","Marion.html#"+id);
  if (site.evidence) link(site.evidence.endsWith(".pdf") ? "Drawing and newspaper clippings · PDF" : "Drawing, parcel records and clippings", site.evidence);
  entry.studies?.forEach(study);
  if (district === "Gas Cove") study("gasworks");
  if (["Jackson Street","King Street"].includes(district)) study("point");
  if (district === "Commercial Street" || ["S104","S105","S384"].includes(id)) {
    study("grade");
    study("crossing");
  }
  if (["S434","S435","S436","S437"].includes(id)) study("main");
  if (["P01","P02"].includes(id)) study("mill");
  if (["S244","S246","S248","S251","S252","S253","S256","S258","S275","S277"].includes(id)) study("houses");
  if (district === "Union & University") study("slope");
  if (district === "Seneca wharves") {
    if (id === "S380") {
      link("Test the two positions · B, AC and Judkins", "Seneca.html#star");
      link("Star Mills · Directory and newspaper clippings", "Star-Mills-Seneca.html");
    }
    link("Compare the roofs and wharf plan", "Seneca.html");
    link("Sanborn · 1884 waterfront", files.arthur84[1]);
    link("Sanborn · 1888 waterfront", files.arthur88[1]);
  }
  if (district === "Below Front Street") {
    study("beachStudy");
    link("Harris · Seattle, 1875","https://spl.contentdm.oclc.org/digital/collection/p16118coll2/id/77");
    study("arthur84");
    study("arthur88");
  }
  if (site.source) {
    const source = site.source;
    link(source.includes("loc.gov") ? files.map[0] : source.includes("washington.edu") ? "UW Libraries · collection record" :
      source.includes("contentdm") ? "Seattle Public Library · collection record" : "Viewfinder · source photograph", source);
  }
  const observed = points.filter(p => p.views.length);
  const features = observed.map(p => p.feature + " (" + p.i + ")");
  const cameras = new Set(observed.flatMap(p => p.views.map(v => v.photo.letter)));
  const summary = entry.text || site.notes || (observed.length
    ? "The photographic record identifies " + new Intl.ListFormat("en").format(features) +
      ". The full footprint, finishes and hidden walls remain estimates."
    : "The footprint is estimated. The reference views provide context. No measured feature is attached to this site.");
  return { title: entry.title, summary, notes: entry.text ? [entry.reconstruction,site.notes].filter(Boolean).join(" ") : "", docs, chapters: chapters(site), cameras };
}
