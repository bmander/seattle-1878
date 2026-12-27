// The books and papers that many records name, by the start of their address. The panel shows a
// title for them instead of the host.
const titles = [
  ["content.lib.washington.edu/aipnw/my_first_reception_speech", "B. F. Shaw, My First Reception in Seattle, 1904"],
  ["archive.org/details/indianhousesofpu00wate", "T. T. Waterman and Ruth Greiner, Indian Houses of Puget Sound, 1921"],
  ["archive.org/details/per_microfilm-relating-to-north-american-indian_the-indians-of-puget-sound", "Hermann Haeberlin and Erna Gunther, The Indians of Puget Sound, 1930"],
  ["archive.org/details/notesonethnology00wate", "T. T. Waterman, Notes on the Ethnology of the Indians of Puget Sound"],
  ["archive.org/details/typesofcanoesonp00wate", "T. T. Waterman and Geraldine Coffin, Types of Canoes on Puget Sound, 1920"],
  ["archive.org/details/historyofseattle01bagl", "Clarence Bagley, History of Seattle, volume 1, 1916"],
  ["archive.org/details/historyofseattlew00gran", "Frederic James Grant, History of Seattle, 1891"],
  ["archive.org/details/pioneerdaysonpug00denn", "Arthur Denny, Pioneer Days on Puget Sound, 1888"],
  ["archive.org/details/blazingwayortrue00denn", "Emily Inez Denny, Blazing the Way, 1909"],
  ["content.lib.washington.edu/aipnw/buerge2", "David Buerge, Chief Seattle and Chief Joseph: From Indians to Icons"],
  ["pauldorpat.com/2015/02/21/seattle-now-then-the-stetson-and-post-block", "Paul Dorpat, The Stetson and Post Block, 2015"],
];
export function sourceName(url) {
  const { hostname, pathname } = new URL(url), host = hostname.replace("www.", "");
  const essay = host === "historylink.org" && pathname.match(/File\/(\d+)/);
  return titles.find(([start]) => (host + pathname).startsWith(start))?.[1] ?? (essay ? `HistoryLink, essay ${essay[1]}` : host);
}
