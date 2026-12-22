// The Indian scripts' faces (DESIGN.md 14.4, board G1; #263). Each face loads only when text needs it.
import "@datacrusade1999/riso-tape/css/fonts/anek-bangla-wdth.css";
import "@datacrusade1999/riso-tape/css/fonts/anek-devanagari-wdth.css";
import "@datacrusade1999/riso-tape/css/fonts/anek-gujarati-wdth.css";
import "@datacrusade1999/riso-tape/css/fonts/anek-gurmukhi-wdth.css";
import "@datacrusade1999/riso-tape/css/fonts/anek-kannada-wdth.css";
import "@datacrusade1999/riso-tape/css/fonts/anek-malayalam-wdth.css";
import "@datacrusade1999/riso-tape/css/fonts/anek-odia-wdth.css";
import "@datacrusade1999/riso-tape/css/fonts/anek-tamil-wdth.css";
import "@datacrusade1999/riso-tape/css/fonts/anek-telugu-wdth.css";
import "@datacrusade1999/riso-tape/css/fonts/noto-nastaliq-urdu.css";
import "@datacrusade1999/riso-tape/css/fonts/noto-sans-ol-chiki.css";
import { DataTable } from "@datacrusade1999/riso-tape/react";
import preview from "../.storybook/preview";

interface Script {
  lang: string;
  /** The language's own name for itself. */
  own: string;
  languages: string;
  face: string;
  /** KB of the file with weights alone, and with the width axis too. */
  kb: string;
  wide: string;
}

const SCRIPTS: Script[] = [
  { lang: "hi", own: "हिन्दी", languages: "Hindi, Marathi, Nepali, Sanskrit, Konkani, Maithili, Bodo, Dogri", face: "anek-devanagari", kb: "258", wide: "726" },
  { lang: "bn", own: "বাংলা", languages: "Bangla, Assamese", face: "anek-bangla", kb: "156", wide: "448" },
  { lang: "ta", own: "தமிழ்", languages: "Tamil", face: "anek-tamil", kb: "51", wide: "198" },
  { lang: "te", own: "తెలుగు", languages: "Telugu", face: "anek-telugu", kb: "140", wide: "402" },
  { lang: "gu", own: "ગુજરાતી", languages: "Gujarati", face: "anek-gujarati", kb: "159", wide: "450" },
  { lang: "pa", own: "ਪੰਜਾਬੀ", languages: "Punjabi", face: "anek-gurmukhi", kb: "32", wide: "76" },
  { lang: "kn", own: "ಕನ್ನಡ", languages: "Kannada", face: "anek-kannada", kb: "114", wide: "311" },
  { lang: "ml", own: "മലയാളം", languages: "Malayalam", face: "anek-malayalam", kb: "66", wide: "200" },
  { lang: "or", own: "ଓଡ଼ିଆ", languages: "Odia", face: "anek-odia", kb: "89", wide: "240" },
  { lang: "ur", own: "اردو", languages: "Urdu, Kashmiri", face: "noto-nastaliq-urdu", kb: "239", wide: "" },
  { lang: "sat", own: "ᱥᱟᱱᱛᱟᱲᱤ", languages: "Santali", face: "noto-sans-ol-chiki", kb: "15", wide: "" },
];

// Nastaliq hangs from the upper right, so its lines need more room.
const leading = (lang: string) => (lang === "ur" ? 2.2 : 1.5);

const meta = preview.meta({ title: "Foundations/Indian scripts", parameters: { layout: "padded" } });

/** Each language's own name: as a name (600), and as a condensed heading (800, width 75). Digits stay Bricolage. */
export const Faces = meta.story({
  render: () => (
    <DataTable
      caption="Indian scripts"
      rows={SCRIPTS}
      getRowId={(r) => r.lang}
      columns={[
        { id: "languages", header: "Languages", cell: (r) => r.languages },
        {
          id: "name",
          header: "Name",
          cell: (r) => (
            <span lang={r.lang} dir="auto" style={{ fontSize: 22, fontWeight: 600, lineHeight: leading(r.lang) }}>
              {r.own} 12,34,567
            </span>
          ),
        },
        {
          id: "heading",
          header: "Condensed heading",
          cell: (r) => (
            <span lang={r.lang} style={{ fontSize: 32, fontWeight: 800, fontStretch: "75%", lineHeight: leading(r.lang) }}>
              {r.own}
            </span>
          ),
        },
        { id: "face", header: "File", mono: true, cell: (r) => `${r.face}.css` },
        { id: "kb", header: "Weights, KB", numeric: true, cell: (r) => r.kb },
        { id: "wide", header: "With width, KB", numeric: true, cell: (r) => r.wide || "None" },
      ]}
    />
  ),
});
