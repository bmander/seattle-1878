// What a link to a page of the site shows in social media, in messages and in a search: its title,
// its description and a picture. The build puts these tags into every page.
//
// None of them tells the address of the page itself, og:url or a canonical link. Facebook would
// send whoever clicks to that address, and a link to a place, a year or a photograph would lose it.

// Those who fetch the picture take no relative address.
export const HOME = "https://seattletimemachine.com/";
export const NAME = "Seattle Time Machine";
export const SHARE = {
  file: "share.jpg", width: 1200, height: 630,
  alt: "Seattle in August 1885, seen from Denny Hill in the scene: wooden houses along Second Avenue, the bay and Mount Rainier",
};

// Both texts come from the page, where they are HTML already. Only an attribute needs its quotes escaped.
const titleOf = (html) => html.match(/<title[^>]*>([^<]*)/)?.[1].trim();
export const descriptionOf = (html) => html.match(/<meta name="description" content="([^"]*)">/)?.[1];

export function social(html, picture) {
  const title = titleOf(html), description = descriptionOf(html);
  if (!title || !description) throw Error("it needs a <title> and a <meta name=\"description\" content=\"…\">");
  const tags = {
    "og:type": "website", "og:site_name": NAME, "og:title": title.replaceAll('"', "&quot;"), "og:description": description,
    "og:image": HOME + picture, "og:image:type": "image/jpeg", "og:image:width": SHARE.width, "og:image:height": SHARE.height, "og:image:alt": SHARE.alt,
    // X takes the rest from those above.
    "twitter:card": "summary_large_image", "twitter:image:alt": SHARE.alt,
  };
  // A page may name one of them itself, such as a shorter title.
  return Object.entries(tags).filter(([key]) => !html.includes(`="${key}"`)).map(([key, value]) => `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${value}">`).join("");
}
