// How a typed country is folded before it is looked up: the app's CountryNames.fold, shared by the generator of
// country-currency.generated.ts and by the lookup, so the two cannot differ.
const ACCENTED = "áàâãäåçéèêëíìîïñóòôõöúùûü";
const PLAIN = "aaaaaaceeeeiiiinooooouuuu";

export function foldCountry(text: string): string {
  const folded = Array.from(text.toLowerCase(), (c) => {
    const i = ACCENTED.indexOf(c);
    return i < 0 ? c : PLAIN[i];
  })
    .join("")
    .replaceAll("&", " and ")
    .replaceAll(".", "")
    .replace(/[\s\-,'’()]+/g, " ")
    .trim()
    .replace(/^the /, "");
  return folded.replace(/^st /, "saint ");
}
