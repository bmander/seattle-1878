// Where telegrams go. Every name and address stands in Polk's Puget Sound Directory of 1887,
// https://archive.org/details/cihm_15967, and every house stands in the model. record is the
// building, at the place in the street before it, in metres, and from and until are the years
// between which it stands, where that lies within 1887 and the spring of 1888. signs is who
// takes the envelope. That is ours, as is the thought that these people had a telegram at all.
// The first round goes through them in this order, from the level streets to the top of First Hill.
export const addresses = [
  { id: "frye", to: "George F. Frye", of: "Frye’s Opera House", street: "Front and Marion", record: "LK0006", at: [-306, -302], signs: "The box office signs for it." },
  { id: "occidental", to: "John Collins", of: "The Occidental Hotel", street: "James and Mill, between Front and Second", record: "LK0004", at: [-281, -628], until: 1888.1, signs: "The desk of the hotel signs for it." },
  { id: "post", to: "L. S. J. Hunt", of: "The Post-Intelligencer", street: "Post Building, Mill Street", record: "LK0003", at: [-381, -566], signs: "The front office signs for it." },
  { id: "denny", to: "Arthur A. Denny", of: "At home", street: "Front and Union", record: "S260", at: [-302, 151], signs: "Somebody of the house signs for it." },
  { id: "schwabacher", to: "Schwabacher Bros. & Co.", of: "General merchandise", street: "Southwest corner of Commercial and Mill", record: "LK0008", at: [-385, -603], signs: "A clerk of the store signs for it." },
  { id: "new-england", to: "Feigh & Miller", of: "The New England Hotel", street: "Northwest corner of Commercial and Main", record: "VK0001", at: [-461, -725], signs: "The desk of the hotel signs for it." },
  { id: "horton", to: "Dexter Horton", of: "At home", street: "Northeast corner of Third and Seneca", record: "S371", at: [-105.5, -18], signs: "Somebody of the house signs for it." },
  { id: "merchants", to: "Angus Mackintosh", of: "Merchants’ National Bank", street: "631 Front Street", record: "LK0014", at: [-326, -490], signs: "A clerk of the bank signs for it." },
  { id: "colman", to: "James M. Colman", of: "At home", street: "Southeast corner of Fourth and Columbia", record: "FH0265", at: [1, -444], signs: "Somebody of the house signs for it." },
  { id: "horton-bank", to: "Dexter Horton & Co.", of: "Bankers", street: "Northwest corner of Commercial and Washington", record: "S138", at: [-405, -650], signs: "A clerk of the bank signs for it." },
  { id: "university", to: "Prof. Leonard J. Powell", of: "President of the University", street: "University grounds", record: "S370", at: [-12, 0], signs: "Somebody in the hall signs for it." },
  { id: "weed", to: "Dr. Gideon A. Weed", of: "Physician", street: "2 Yesler-Leary Block", record: "LK0001", at: [-327, -581], signs: "Somebody on the stairs of the block signs for it." },
  { id: "school", to: "Edward S. Ingraham", of: "Superintendent of schools", street: "Central School, Madison and Sixth", record: "LH0007", at: [190, -275], signs: "A teacher at the door signs for it." },
  { id: "hospital", to: "Sisters of Charity", of: "Providence Hospital", street: "Fifth, between Madison and Spring", record: "LH0020", at: [88, -182], from: 1887.2, signs: "One of the Sisters signs for it." },
  { id: "mcnaught", to: "James McNaught", of: "At home", street: "Southeast corner of Fourth and Spring", record: "LC0004", at: [8.8, -162.5], signs: "Somebody of the house signs for it." },
  { id: "haller", to: "Col. Granville O. Haller", of: "At home", street: "Northeast corner of Twelfth and James", record: "LC0011", at: [776, -583], signs: "Somebody of the house signs for it." },
];
export const within = ({ from = -Infinity, until = Infinity }, year) => year >= from && year < until;
export const byId = (id) => addresses.find((q) => q.id === id) ?? null;
