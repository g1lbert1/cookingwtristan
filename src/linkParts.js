//Splits plain text into words and web links, so a pasted address can be
//shown as a link. Only http(s) addresses and ones starting with "www." count,
//which also means a javascript: address can never become a link.
const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"]+/gi;

//Punctuation that ends the sentence, not the address: "see https://a.com."
//A closing bracket stays when the address itself opened one, as Wikipedia's do.
const trimEnd = (address) => {
  let end = address;
  for (;;) {
    const last = end.at(-1);
    const strayBracket = last === ")" && end.split(")").length > end.split("(").length;
    if (!strayBracket && !/[.,!?;:'’”\]]/.test(last)) return end;
    end = end.slice(0, -1);
  }
};

//Returns [{ text, href? }]; joining every text gives back the original.
export const linkParts = (text) => {
  const parts = [];
  let from = 0;
  for (const match of text.matchAll(LINK)) {
    const address = trimEnd(match[0]);
    const href = /^www\./i.test(address) ? `https://${address}` : address;
    //"https://" with nothing usable after it stays as words.
    if (!URL.canParse(href)) continue;
    if (match.index > from) parts.push({ text: text.slice(from, match.index) });
    parts.push({ text: address, href });
    from = match.index + address.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return parts;
};
