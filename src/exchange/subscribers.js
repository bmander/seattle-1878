// The subscribers of the first list, 1883, as HistoryLink’s essay 875 prints them
// (https://www.historylink.org/File/875). The names are read there: the essay counts ninety
// and prints 89. The numbers are ours: the list goes on the board in its own order, business
// first, then residences. say is how one asks for them, kind what their talk is about, and
// busy how often the line is wanted. Of four the essay tells that they were called for most.
const business = `
Anderson & Company (Gem Saloon)|the Gem Saloon|bar|6
Arlington Hotel (Smith & Farrar)|the Arlington Hotel|hotel|2
Bagley, Dr. H. B.|Doctor Bagley|doctor|2
Ballard & Hatfield|Ballard and Hatfield|office
Bijou Theater (J. W. Smith)|the Bijou Theater|theater
Blanchard, John M.|John Blanchard|office
Burke & Raisin, attorneys|Burke and Raisin, the attorneys|law
Burns & Taylor, insurance|Burns and Taylor|office
City Clerk (E. S. Osborne)|the City Clerk|office
Clancy & Company, liquor dealers|Clancy’s|bar|6
Dexter Horton & Co. (R. H. Denny)|Dexter Horton’s bank|bank|2
Edwards, J. W., real estate|Mr. Edwards, real estate|land
Eshelman, Llewellyn & Co., real estate|Eshelman and Llewellyn|land
First National Bank|the First National Bank|bank|2
Frauenthal Bros., merchandise|Frauenthal Brothers|store
Funk & Dickman, liquor|Funk and Dickman|bar|6
Gove & Wilson, produce|Gove and Wilson|store
Grasse, Dr. J. C., dentist|Doctor Grasse, the dentist|dentist
Hall & Paulson Furniture Co.|Hall and Paulson|store
Hall & Wood, attorneys|Hall and Wood|law
Haller & Eagle, attorneys|Haller and Eagle|law
Hanford, C. H., attorney|Mr. Hanford, the attorney|law
Hanford, Clarence, printer|Hanford the printer|office
Harrington & Smith, store and dock|Harrington and Smith|dock
Jacobs & Jenner|Jacobs and Jenner|law
Jennings, W. A., grocery|Jennings’ grocery|store
Kellogg’s Drug Store (Gardner Kellogg)|Kellogg’s drug store|drugs
Kelly, Matthew A., druggist|Kelly the druggist|drugs
King County Auditor (S. G. Harris)|the County Auditor|office
King County Sheriff (John H. McGraw)|the Sheriff|sheriff
King County Treasurer (Capt. Geo. D. Hill)|the County Treasurer|office
MacDonald & Reitze, sashes and doors|MacDonald and Reitze|mill
McGinnis, Geo. T., & Co., soda water|McGinnis’ soda works|store
McNaught, Ferry, McNaught & Mitchell, attorneys|the McNaughts’ law office|law
Maddocks Drug Co.|Maddocks’ drug store|drugs
Miller, Dr. P. B. M.|Doctor Miller’s office|doctor
Minor, Dr. T. T.|Doctor Minor|doctor
Moran Bros.|Moran Brothers|mill
New England Hotel|the New England Hotel|hotel
Occidental Hotel (John Collins)|the Occidental Hotel|hotel|3
Oregon Improvement Co. (J. M. Colman)|the Oregon Improvement Company|dock
Phillips, H. F., & Co., livery stable|Phillips’ livery stable|stable|2
Phillips, W. R., stoves and ranges|Phillips’ stove store|store
Phinney, G. C., & Co., real estate|Phinney’s office|land
Pinkham, Roy, messenger service|Pinkham’s messengers|office
Pontius, Frank A., druggist|Pontius the druggist|drugs
Post-Intelligencer|the Post-Intelligencer|paper|3
Pumphrey & Lowman, stationery|Pumphrey and Lowman|store
Reinig, L., grocer and baker|Reinig’s bakery|store|2
Schram & Korn Hardware Co.|Schram and Korn|store
Schwabacher Bros. Co.|Schwabacher’s|store|2
Scott, W. D., & Co., grocers|Scott’s grocery|store
Seattle Brewery (A. Slorah)|the brewery|bar|6
Seattle Gas Co.|the gas company|office
Shorey, O. C., & Co., undertaker|Mr. Shorey|undertaker
Seattle Lumber & Commercial Co.|the Seattle Lumber Company|mill
Smith & Willard, physicians|Doctors Smith and Willard|doctor
Smith, L. P., & Sons, jewelers|Smith the jeweler|store
Stetson & Post, sawmill|Stetson and Post’s mill|mill|2
Stewart, A. B., druggist|Stewart’s drug store|drugs
Stone, C. P., & Co., grocers|Stone’s grocery|store
Struve & Haines, attorneys|Struve and Haines|law
Toklas & Singerman, general clothing|Toklas and Singerman|store|2
United States Court Clerk (Rev. James P. Ludlow)|the clerk of the United States court|office
Waddell & Miles, stoves|Waddell and Miles|store
Wald & Campbell, hardware|Wald and Campbell|store
Washington Iron Works (J. M. Frink)|the iron works|mill
Weed, Dr. G. A.|Doctor Weed|doctor
Wusthoff Hardware Co., F. W.|Wusthoff’s hardware|store
Yesler’s Dock and Mill (Geo. N. Foster, wharfinger)|Yesler’s Wharf|dock|3`;
const residences = `
Baxter, Sutcliffe|Mr. Baxter’s house
Brooks, A. M.|Mr. Brooks’ house
Burke, Judge Thomas|Judge Burke’s house
Colman, J. M.|Mr. Colman’s house
Denny, A. A.|Mr. Denny’s house
Ferry, E. P.|Governor Ferry’s house
Gatzert, Bailey|Mr. Gatzert’s house
Haines, Col. J. C.|Colonel Haines’ house
Hall, Judge I. M.|Judge Hall’s house
Haller, Col. Granville|Colonel Haller’s house
Harris, S. C.|Mr. Harris’ house
Kellogg, Gardner|Mr. Kellogg’s house
McNaught, Jos.|Joseph McNaught’s house
McNaught, James|James McNaught’s house
Miller, Dr. P. B. M.|Doctor Miller’s house
Pumphrey, W. H.|Mr. Pumphrey’s house
Smith, Dr. E. L.|Doctor Smith’s house
Stacy, M. V. B.|Mr. Stacy’s house
Struve, Judge H. G.|Judge Struve’s house`;
const read = (text, kind) => text.trim().split("\n").map((row) => { const [name, say, k = kind, busy = 1] = row.split("|"); return { name, say, kind: k, busy: +busy }; });
// By number: subscribers[n - 1] is on line n. The last lines of the board are not let.
export const subscribers = [...read(business), ...read(residences, "home").map((s) => ({ ...s, home: true }))].map((s, i) => ({ ...s, n: i + 1 }));
export const COUNT = subscribers.length;
export const who = (n) => subscribers[n - 1] ?? null;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// How a line answers.
export const answers = (n) => { const s = who(n); return s ? (s.home ? `${cap(s.say)}. Yes?` : `${cap(s.say)} here.`) : "…"; };
export { cap };
