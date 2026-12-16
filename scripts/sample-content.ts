/**
 * Detailed sample content in Amharic and English. The people, dates and events
 * are made up to show how the pages look when they are full. They are seeded into
 * a local database only; the content desk marks them "Sample" until they are edited.
 */
import am from "../src/i18n/am";
import en from "../src/i18n/en";

/** Suggested names. The main admin renames, adds or archives them in the portal. */
export const DEPARTMENTS: [name: string, nameAm: string, en: string, am: string][] = [
  ["Education", "የትምህርት ክፍል", "Prepares lessons, trains teachers and follows the progress of every class.", "ትምህርት ያዘጋጃል፣ መምህራንን ያሠለጥናል፣ የየክፍሉን ዕድገት ይከታተላል።"],
  ["Hymn and choir", "የመዝሙር ክፍል", "Leads the choir at services, feasts and weddings, and looks after the drums and robes.", "በአገልግሎት፣ በበዓላትና በሠርግ መዘምራንን ይመራል፣ ከበሮና አልባሳትን ይጠብቃል።"],
  ["Children and teenagers", "የሕፃናትና አዳጊዎች ክፍል", "Cares for the youngest members with stories, hymns and games that teach the faith.", "ታናናሾችን በታሪክ፣ በመዝሙርና ሃይማኖትን በሚያስተምሩ ጨዋታዎች ይንከባከባል።"],
  ["Charity and visiting", "የበጎ አድራጎት ክፍል", "Visits the sick and the elderly, and gathers help for families in need.", "ሕሙማንንና አረጋውያንን ይጠይቃል፣ ለተቸገሩ ቤተሰቦች ድጋፍ ያሰባስባል።"],
  ["Literature and drama", "የሥነ ጽሑፍና ኪነ ጥበብ ክፍል", "Writes poems, plays and readings for the feasts and for the Sunday programme.", "ለበዓላትና ለሰንበት መርሐ ግብር ግጥም፣ ድራማና ጽሑፎችን ያዘጋጃል።"],
  ["Members' care", "የአባላት ጉዳይ ክፍል", "Welcomes new members, keeps in touch with those who stay away and arranges counselling.", "አዳዲስ አባላትን ይቀበላል፣ የራቁትን ያፈላልጋል፣ የምክር አገልግሎት ያመቻቻል።"],
  ["Public relations and media", "የሕዝብ ግንኙነትና ሚዲያ ክፍል", "Takes photographs, posts notices and looks after the website and social pages.", "ፎቶ ያነሣል፣ ማስታወቂያ ያወጣል፣ ድረ ገጹንና ማኅበራዊ ገጾችን ይከታተላል።"],
  ["Finance", "የሒሳብ ክፍል", "Records the monthly contributions and prepares the budget for each term.", "ወርኃዊ መዋጮን ይመዘግባል፣ የየወሰነ ትምህርቱን በጀት ያዘጋጃል።"],
  ["Property", "የንብረት ክፍል", "Keeps books, instruments and furniture in order and prepares the halls.", "መጻሕፍትን፣ ንዋያትንና ዕቃዎችን ይጠብቃል፣ አዳራሾችን ያዘጋጃል።"],
  ["Development", "የልማት ክፍል", "Plans small projects that support the Sunday school and the church compound.", "ሰንበት ትምህርት ቤቱንና ግቢውን የሚደግፉ አነስተኛ ሥራዎችን ያቅዳል።"],
  ["Pilgrimage and events", "የጉዞና ዝግጅት ክፍል", "Organises pilgrimages to monasteries, the yearly celebration and guest programmes.", "ወደ ገዳማት የሚደረጉ ጉዞዎችን፣ ዓመታዊ በዓሉንና የእንግዳ መርሐ ግብሮችን ያዘጋጃል።"],
];

export const ABINET_LEVELS: [name: string, nameAm: string, en: string, am: string][] = [
  ["Fidel (the letters)", "ፊደል", "Learning the 33 letters with their orders, and reading single words aloud.", "ሠላሳ ሦስቱን ፊደላት ከነርባታቸው መለየትና ቃላትን ድምፅ አውጥቶ ማንበብ።"],
  ["Nibab (reading)", "ንባብ", "Reading Ge'ez with the right stress and pauses, starting from the First Epistle of John.", "ከመልእክተ ዮሐንስ ጀምሮ ግእዝን በትክክለኛ ተነሽና ወዳቂ ንባብ ማንበብ።"],
  ["Dawit (the Psalter)", "ዳዊት", "Reading the Psalms of David, the songs of the prophets and the praises of St. Mary.", "መዝሙረ ዳዊትን፣ መኃልየ ነቢያትንና ውዳሴ ማርያምን ማንበብ።"],
  ["Zema (chant)", "ዜማ", "Learning the chant of St. Yared by ear, with the responses of the liturgy.", "የቅዱስ ያሬድን ዜማ በቃል ማጥናት፣ የቅዳሴ ተሰጥዎንም መማር።"],
  ["Kidase (the liturgy)", "ቅዳሴ", "Learning the service of the deacon in the liturgy and the meaning of each part.", "በቅዳሴ የዲያቆንን ተግባርና የየክፍሉን ትርጉም መማር።"],
  ["Qine (sacred poetry)", "ቅኔ", "Composing short Ge'ez poems and opening their hidden meaning, the wax and the gold.", "አጫጭር የግእዝ ቅኔዎችን መቀኘትና ሰሙንና ወርቁን መፍታት።"],
];

export const HYMN_GROUPS = {
  children: ["Short hymns with movement, the praises of St. Mary and the hymns of the great feasts.", "አጫጭር መዝሙራት ከእንቅስቃሴ ጋር፣ የእመቤታችን ምስጋናና የዐበይት በዓላት መዝሙራት።"],
  central: ["Hymns in two voices, drum and sistrum, and preparing to sing at the Sunday programme.", "በሁለት ድምፅ መዘመር፣ ከበሮና ጸናጽል፣ ለሰንበት መርሐ ግብር መዘጋጀት።"],
  youth: ["The choir that sings at feasts and weddings, and teaches the younger groups.", "በበዓላትና በሠርግ የሚያገለግሉ፣ ታናናሾቻቸውንም የሚያስተምሩ መዘምራን።"],
} as const;

const verse = (i: number) => ({ quoteEn: `${en.home.verses[i].text} (${en.home.verses[i].ref})`, quoteAm: `${am.home.verses[i].text} (${am.home.verses[i].ref})` });

/** Invented people. `dep` is a place in DEPARTMENTS; empty = the church as a whole. */
/** Keys for the four starting groups (see drizzle/0004): matched by their order. */
export const GROUP_ORDER = { merigeta: 1, priest: 2, deacon: 3, sunday: 4 } as const;
export const SERVANTS: { name: string; group: keyof typeof GROUP_ORDER; nameAm: string; role: string; roleAm: string; dep: number | null; standing: "current" | "former" | "memorial"; startYear: number; endYear: number | null; quoteEn: string; quoteAm: string; bioEn: string; bioAm: string }[] = [
  {
    name: "Merigeta Haile Gebriel Tadesse", group: "merigeta", nameAm: "መሪጌታ ኃይለ ገብርኤል ታደሰ", role: "Abinet teacher", roleAm: "የአብነት መምህር", dep: null, standing: "current" as const, startYear: 1994, endYear: null, ...verse(0),
    bioEn: "He learned his letters sitting on a sheepskin under a juniper tree, and has never stopped teaching them the same way: one letter, one breath, one child at a time.\n\nAfter years of study in the traditional schools he came to the parish to lead the evening office, and soon found a row of children waiting at the door. Today his class reads the Psalter together every Sunday afternoon. Former pupils, some of them now deacons, still come back to correct their reading with him.\n\n\"A child who can read Dawit,\" he says, \"is never alone.\"",
    bioAm: "ፊደልን የተማሩት በጽድ ዛፍ ሥር በአጎዛ ላይ ተቀምጠው ነው፤ ዛሬም የሚያስተምሩት በዚያው መንገድ ነው፦ አንድ ፊደል፣ አንድ ትንፋሽ፣ አንድ ልጅ በአንድ ጊዜ።\n\nበአብነት ትምህርት ቤቶች ለዓመታት ከተማሩ በኋላ የሠርክ ጸሎትን ለመምራት ወደ ደብሩ መጡ፤ ብዙም ሳይቆይ ልጆች በደጃፋቸው ተሰልፈው መጠበቅ ጀመሩ። ዛሬ ክፍላቸው በየእሑዱ ከሰዓት በኋላ ዳዊትን በኅብረት ይደግማል። ዲያቆናት የሆኑ የቀድሞ ተማሪዎቻቸው እንኳ ንባባቸውን ለማረም ይመለሳሉ።\n\n«ዳዊትን ማንበብ የሚችል ልጅ ብቻውን አይሆንም» ይላሉ።",
  },
  {
    name: "Sister Tsehay Wolde Mariam", group: "sunday", nameAm: "እኅት ፀሐይ ወልደ ማርያም", role: "Children's teacher", roleAm: "የሕፃናት መምህርት", dep: 2, standing: "current" as const, startYear: 2003, endYear: null, ...verse(1),
    bioEn: "Everyone under ten knows her bag: coloured chalk, dried beans for counting, and a small wooden cross that each child may hold while praying.\n\nShe began by helping with the coats at the door. When a teacher fell ill one Sunday she told the story of the Good Shepherd instead, and the children asked for her the week after. Since then she has prepared hundreds of lessons, most of them drawn by hand.\n\nShe keeps a notebook with the name of every child she has taught, and prays through one page each evening.",
    bioAm: "ከዐሥር ዓመት በታች ያሉ ሁሉ ቦርሳቸውን ያውቃሉ፦ ባለ ቀለም ጠመኔ፣ ለመቁጠሪያ የደረቀ ባቄላ፣ እያንዳንዱ ልጅ ሲጸልይ የሚይዘው ትንሽ የእንጨት መስቀል።\n\nአገልግሎትን የጀመሩት በበር ላይ ልብስ በመቀበል ነበር። አንድ እሑድ መምህሩ ሲታመሙ የቸሩን እረኛ ታሪክ ተረኩ፤ በሚቀጥለው ሳምንት ልጆቹ እርሳቸውን ጠየቁ። ከዚያ ወዲህ አብዛኞቹን በእጃቸው የሣሏቸውን በመቶ የሚቆጠሩ ትምህርቶች አዘጋጅተዋል።\n\nያስተማሯቸውን ልጆች ሁሉ ስም በማስታወሻ ደብተር ይይዛሉ፤ በየምሽቱም አንድ ገጽ እያነበቡ ይጸልያሉ።",
  },
  {
    name: "Deacon Yonas Bekele", group: "deacon", nameAm: "ዲያቆን ዮናስ በቀለ", role: "Choir leader", roleAm: "የመዘምራን መሪ", dep: 1, standing: "current" as const, startYear: 2012, endYear: null, ...verse(2),
    bioEn: "He first stood in the choir at eleven, hidden behind a drum almost as tall as he was.\n\nYonas now leads three groups and writes down the melodies that older singers carried only in memory, so that nothing is lost. Before each feast the choir meets every evening for two weeks; he arrives first to sweep the hall and leaves last to lock it.\n\nHe works as a nurse during the week and says that both callings teach the same thing: listen before you speak.",
    bioAm: "በዐሥራ አንድ ዓመታቸው መጀመሪያ ከመዘምራን ጋር ሲቆሙ ቁመታቸውን በሚያክል ከበሮ ተከልለው ነበር።\n\nዛሬ ሦስት ምድቦችን ይመራሉ፤ አረጋውያን መዘምራን በቃላቸው ብቻ የያዟቸውን ዜማዎችም እንዳይጠፉ ይመዘግባሉ። ከየበዓሉ በፊት ለሁለት ሳምንት በየምሽቱ ልምምድ አለ፤ አዳራሹን ለመጥረግ ቀድመው ይመጣሉ፣ ለመቆለፍም መጨረሻ ይወጣሉ።\n\nበሥራ ቀናት ነርስ ናቸው። ሁለቱም አገልግሎቶች አንድ ነገር ያስተምራሉ ይላሉ፦ ከመናገር በፊት ማድመጥን።",
  },
  {
    name: "Ato Girma Desta", group: "sunday", nameAm: "አቶ ግርማ ደስታ", role: "Coordinator", roleAm: "አስተባባሪ", dep: 0, standing: "former" as const, startYear: 1986, endYear: 2009, ...verse(3),
    bioEn: "For more than twenty years the Sunday school office was his small green table.\n\nHe wrote every name into the register by hand, rang the bell between lessons, and walked home with the children who lived farthest away. When the hall was too small he asked the families to bring benches, and they did.\n\nHe has handed the keys to younger people, but still sits in the second row each Sunday. The old registers he saved are the beginning of the records we keep today.",
    bioAm: "ከሃያ ዓመት በላይ የሰንበት ትምህርት ቤቱ ጽሕፈት ቤት የእርሳቸው ትንሽ አረንጓዴ ጠረጴዛ ነበረች።\n\nእያንዳንዱን ስም በእጃቸው በመዝገብ ይጽፉ፣ በትምህርቶች መካከል ደወል ይደውሉ፣ ራቅ ብለው የሚኖሩ ልጆችንም እስከ ቤታቸው ያደርሱ ነበር። አዳራሹ ሲጠብ ቤተሰቦች አግዳሚ ወንበር እንዲያመጡ ጠየቁ፤ አመጡም።\n\nቁልፉን ለወጣቶች አስረክበዋል፤ ግን ዛሬም በየእሑዱ በሁለተኛው ረድፍ ይቀመጣሉ። ያቆዩዋቸው የጥንት መዝገቦች የዛሬው መዝገባችን መጀመሪያ ናቸው።",
  },
  {
    name: "Woizero Almaz Kebede", group: "sunday", nameAm: "ወይዘሮ አልማዝ ከበደ", role: "Charity leader", roleAm: "የበጎ አድራጎት ኃላፊ", dep: 3, standing: "current" as const, startYear: 2008, endYear: null, ...verse(4),
    bioEn: "Her phone rings before sunrise, and she is glad of it.\n\nAlmaz keeps a list of elderly parishioners who live alone and makes sure that each is visited every fortnight by two young people, never the same pair twice in a row. During the great fasts the department cooks together and eats with those it serves.\n\nShe says the visits were meant to help the old, but it is the young who come back changed.",
    bioAm: "ስልካቸው ፀሐይ ሳትወጣ ይጮኻል፤ እርሳቸውም በዚህ ደስ ይላቸዋል።\n\nብቻቸውን የሚኖሩ አረጋውያን ምዕመናንን ዝርዝር ይይዛሉ፤ እያንዳንዳቸው በየሁለት ሳምንቱ በሁለት ወጣቶች እንዲጎበኙ ያደርጋሉ። በዐበይት አጽዋማት ክፍሉ በኅብረት ያበስላል፣ ከሚያገለግላቸው ጋርም አብሮ ይመገባል።\n\nጉብኝቱ አረጋውያንን ለመርዳት የታሰበ ነበር፤ ተለውጠው የሚመለሱት ግን ወጣቶቹ ናቸው ይላሉ።",
  },
  {
    name: "Hiwot Alemayehu", group: "sunday", nameAm: "ሕይወት ዓለማየሁ", role: "Writer and drama teacher", roleAm: "ጸሐፊና የድራማ አሠልጣኝ", dep: 4, standing: "current" as const, startYear: 2016, endYear: null, ...verse(0),
    bioEn: "She writes on the back of old timetables, in the minibus, in pencil.\n\nHer first play told the story of Joseph and had nine actors and one borrowed curtain. Now the yearly Christmas play fills the hall twice. She gives the quiet children the longest pauses, because, she says, they know how to use them.\n\nHiwot is collecting the poems of earlier members and hopes to print them as a small book.",
    bioAm: "የምትጽፈው በአሮጌ የትምህርት ሰሌዳ ጀርባ፣ በታክሲ ውስጥ፣ በእርሳስ ነው።\n\nየመጀመሪያ ድራማዋ የዮሴፍ ታሪክ ነበር፤ ዘጠኝ ተዋንያንና አንድ የተዋሱት መጋረጃ ነበራት። ዛሬ ዓመታዊው የልደት ድራማ አዳራሹን ሁለት ጊዜ ይሞላል። ዝምተኛ ለሆኑ ልጆች ረጅሙን ዝምታ ትሰጣቸዋለች፤ እንዴት እንደሚጠቀሙበት ያውቃሉ ትላለች።\n\nየቀድሞ አባላትን ግጥሞች እያሰባሰበች ነው፤ በትንሽ መጽሐፍ ለማሳተምም ተስፋ አላት።",
  },
  {
    name: "Abba Wolde Kidan", group: "priest", nameAm: "አባ ወልደ ኪዳን", role: "Spiritual father", roleAm: "የንስሐ አባት", dep: null, standing: "memorial" as const, startYear: 1979, endYear: 2015, ...verse(3),
    bioEn: "He spoke little, and people remembered every word.\n\nAbba Wolde Kidan heard the confessions of three generations. On cold mornings he could be found at the gate before anyone else, wrapped in his gabi, blessing the children one by one as they came in.\n\nHe asked for nothing to be named after him. The bench by the gate where he used to sit is still kept free on Sundays.",
    bioAm: "የሚናገሩት ጥቂት ነበር፤ ሰው ግን እያንዳንዱን ቃል ያስታውስ ነበር።\n\nአባ ወልደ ኪዳን የሦስት ትውልድ የንስሐ አባት ነበሩ። በብርድ ማለዳ ከሁሉ ቀድመው በጋቢያቸው ተጠቅልለው በደጁ ቆመው ልጆችን አንድ በአንድ ይባርኩ ነበር።\n\nበስማቸው ምንም እንዳይሰየም ጠይቀው ነበር። በደጁ አጠገብ ይቀመጡባት የነበረችው አግዳሚ ወንበር ዛሬም በእሑድ ባዶ ትተዋለች።",
  },
  {
    name: "Samuel Tesfaye", group: "sunday", nameAm: "ሳሙኤል ተስፋዬ", role: "Photographer and media leader", roleAm: "ፎቶ አንሺና የሚዲያ ኃላፊ", dep: 6, standing: "current" as const, startYear: 2019, endYear: null, ...verse(2),
    bioEn: "Samuel has a rule: first the prayer, then the picture.\n\nHe has photographed every feast since he joined and asks each family before a photo is shown to anyone. He also repairs old prints that members find in drawers, scanning them at night and writing down who is who while somebody still remembers.\n\nHe teaches a short course in photography for teenagers, which always begins with a lesson on respect.",
    bioAm: "ሳሙኤል አንድ ሕግ አለው፦ መጀመሪያ ጸሎት፣ ከዚያ ፎቶ።\n\nካገለገለበት ጊዜ ጀምሮ እያንዳንዱን በዓል አንሥቷል፤ ፎቶውን ለማንም ከማሳየቱ በፊትም ቤተሰቡን ያስፈቅዳል። አባላት በመሳቢያ የሚያገኟቸውን አሮጌ ፎቶዎችም ያድሳል፤ የሚያስታውስ ሰው እያለ ማን ማን እንደሆነ ይጽፋል።\n\nለታዳጊዎች አጭር የፎቶግራፍ ትምህርት ይሰጣል፤ ትምህርቱ ሁልጊዜ የሚጀምረው ስለ አክብሮት ነው።",
  },
  {
    name: "Engineer Mulugeta Assefa", group: "sunday", nameAm: "ኢንጂነር ሙሉጌታ አሰፋ", role: "Building committee member", roleAm: "የሕንፃ ኮሚቴ አባል", dep: 9, standing: "former" as const, startYear: 1998, endYear: 2013, ...verse(1),
    bioEn: "He drew the plans for the classrooms on his kitchen table and refused any payment.\n\nEvery Saturday for two years he stood on the site with a notebook, counting bags of cement and thanking the volunteers by name. When money ran out he suggested finishing one room completely rather than leaving four half done; the first class moved in the next week.\n\nToday his grandchildren learn in that room.",
    bioAm: "የመማሪያ ክፍሎቹን ንድፍ በወጥ ቤታቸው ጠረጴዛ ላይ ሠሩ፤ ክፍያም አልተቀበሉም።\n\nለሁለት ዓመት በየቅዳሜው በሥራው ቦታ ቆመው የሲሚንቶ ከረጢት እየቆጠሩ በጎ ፈቃደኞችን በየስማቸው ያመሰግኑ ነበር። ገንዘብ ሲያልቅ አራት ክፍል በግማሽ ከመተው አንዱን ሙሉ በሙሉ መጨረስ ይሻላል አሉ፤ በሚቀጥለው ሳምንት የመጀመሪያው ክፍል ገባበት።\n\nዛሬ የልጅ ልጆቻቸው በዚያ ክፍል ይማራሉ።",
  },
  {
    name: "Bethlehem Girma", group: "sunday", nameAm: "ቤተልሔም ግርማ", role: "Members' care leader", roleAm: "የአባላት ጉዳይ ኃላፊ", dep: 5, standing: "current" as const, startYear: 2018, endYear: null, ...verse(4),
    bioEn: "If you miss three Sundays, Bethlehem will call, not to scold but to ask how you are.\n\nShe started the welcome table, where new members get tea, a timetable and somebody to sit with. Twice a year she brings together parents and teachers for an evening of questions, and writes down each one until it has an answer.\n\nShe studied social work and believes that attendance lists are really prayer lists.",
    bioAm: "ሦስት እሑድ ከቀሩ ቤተልሔም ትደውላለች፤ ለመውቀስ ሳይሆን እንዴት እንዳሉ ለመጠየቅ።\n\nአዳዲስ አባላት ሻይ፣ መርሐ ግብርና አብሯቸው የሚቀመጥ ሰው የሚያገኙበትን የአቀባበል ጠረጴዛ የጀመረችው እርሷ ናት። በዓመት ሁለት ጊዜ ወላጆችንና መምህራንን ለጥያቄ ምሽት ታሰባስባለች፤ እያንዳንዱን ጥያቄም መልስ እስኪያገኝ ትይዘዋለች።\n\nማኅበራዊ ሥራ ያጠናች ናት። የመገኘት መዝገብ በእውነቱ የጸሎት መዝገብ ነው ብላ ታምናለች።",
  },
  {
    name: "Kesis Dawit Mekonnen", group: "priest", nameAm: "ቀሲስ ዳዊት መኮንን", role: "Parish priest", roleAm: "የደብሩ ካህን", dep: null, standing: "current" as const, startYear: 2001, endYear: null, ...verse(4),
    bioEn: "He begins each Sunday before dawn, and ends it at somebody's table.\n\nKesis Dawit serves at the altar and visits homes for blessings, for mourning and for quiet talks over coffee. He knows which family has a new baby and which one has an empty chair.\n\nTo the young people he gives one piece of advice: come as you are, and come again next week.",
    bioAm: "እሑዳቸውን ከንጋት በፊት ይጀምራሉ፤ የሚፈጽሙትም በአንዱ ቤት ማዕድ ነው።\n\nቀሲስ ዳዊት በመቅደስ ያገለግላሉ፤ ለቡራኬ፣ ለኀዘንና ለቡና ጨዋታ ቤት ለቤት ይጎበኛሉ። የትኛው ቤተሰብ ልጅ እንደተወለደለት፣ የትኛውም ወንበር ባዶ እንደሆነበት ያውቃሉ።\n\nለወጣቶች አንድ ምክር አላቸው፦ እንዳላችሁ ኑ፤ በሚቀጥለውም ሳምንት ተመለሱ።",
  },
];

/** Invented events, in order. Photos are the parish's own. */
export const HISTORY = [
  { year: 1975, label: "1967 ዓ.ም.", category: "founding" as const, photo: "/images/church-facade.jpg", titleEn: "Seventeen children under a tree", titleAm: "ዐሥራ ሰባት ልጆች በዛፍ ጥላ ሥር", en: "The Sunday school begins with seventeen children, one teacher and a borrowed blackboard. They meet after the liturgy in the shade of the big tree in the compound. When it rains, the priest opens the small store room and everyone moves in among the candles and the books.", am: "ሰንበት ትምህርት ቤቱ በዐሥራ ሰባት ልጆች፣ በአንድ መምህርና በተዋሱት ጥቁር ሰሌዳ ተጀመረ። ከቅዳሴ በኋላ በግቢው ትልቅ ዛፍ ጥላ ሥር ይሰበሰቡ ነበር። ዝናብ ሲዘንብ ካህኑ ትንሿን ዕቃ ቤት ይከፍታሉ፤ ሁሉም በሻማዎቹና በመጻሕፍቱ መካከል ይገባሉ።" },
  { year: 1982, label: "1974 ዓ.ም.", category: "program" as const, photo: null, titleEn: "The first choir", titleAm: "የመጀመሪያው መዘምራን", en: "Twelve young people form the first choir. Mothers of the parish sew the white robes with green, yellow and red borders. At the feast of the patron saint they sing three hymns, and the whole churchyard answers.", am: "ዐሥራ ሁለት ወጣቶች የመጀመሪያውን መዘምራን መሠረቱ። የደብሩ እናቶች አረንጓዴ፣ ቢጫና ቀይ ጥለት ያለው ነጭ ልብስ ሰፉላቸው። በደብሩ በዓል ሦስት መዝሙር ዘመሩ፤ ግቢው ሁሉ ተቀበላቸው።" },
  { year: 1991, label: "1983 ዓ.ም.", category: "milestone" as const, photo: null, titleEn: "Classes by grade", titleAm: "ትምህርት በክፍል ደረጃ", en: "With more than a hundred students, one class for everybody is no longer possible. The teachers divide the lessons by grade and write the first common curriculum by hand. Copies are made with carbon paper, four at a time.", am: "ተማሪዎች ከመቶ በላይ ሲሆኑ ሁሉም በአንድ ክፍል መማር አልቻሉም። መምህራኑ ትምህርቱን በክፍል ደረጃ ከፋፈሉ፤ የመጀመሪያውን የጋራ ሥርዓተ ትምህርትም በእጅ ጻፉ። ቅጂዎቹ በካርቦን ወረቀት አራት አራት ሆነው ተባዙ።" },
  { year: 2000, label: "1992 ዓ.ም.", category: "building" as const, photo: "/images/church-gate.jpg", titleEn: "Four classrooms", titleAm: "አራት መማሪያ ክፍሎች", en: "After two years of Saturday work by volunteers, four classrooms stand beside the gate. Families give one brick for each child. Some of the names scratched into the first row can still be read.", am: "በጎ ፈቃደኞች ለሁለት ዓመት በየቅዳሜው ከሠሩ በኋላ አራት መማሪያ ክፍሎች በደጁ አጠገብ ቆሙ። ቤተሰቦች በየልጃቸው አንድ አንድ ጡብ ሰጡ። በመጀመሪያው ረድፍ ላይ ከተጻፉት ስሞች አንዳንዶቹ ዛሬም ይነበባሉ።" },
  { year: 2006, label: "1998 ዓ.ም.", category: "milestone" as const, photo: null, titleEn: "Abinet lessons every Sunday", titleAm: "የአብነት ትምህርት በየእሑዱ", en: "Traditional church education joins the programme. Children learn the letters and the reading of Ge'ez in the afternoon, each at their own level and not by age. In the first year nine students finish the Psalter.", am: "የአብነት ትምህርት ከመርሐ ግብሩ ጋር ተቀላቀለ። ልጆች ከሰዓት በኋላ ፊደልና የግእዝ ንባብ ይማራሉ፤ በዕድሜ ሳይሆን እያንዳንዱ በደረጃው። በመጀመሪያው ዓመት ዘጠኝ ተማሪዎች ዳዊትን ጨረሱ።" },
  { year: 2010, label: "2002 ዓ.ም.", category: "feast" as const, photo: "/images/meskel-celebration.jpg", titleEn: "Meskel with the whole neighbourhood", titleAm: "መስቀል ከመላው ሰፈር ጋር", en: "For the first time the Sunday school leads the hymns around the Demera. Three hundred voices sing until the fire burns down, and neighbours bring bread and coffee to the gate.", am: "ሰንበት ትምህርት ቤቱ በደመራው ዙሪያ መዝሙሩን ለመጀመሪያ ጊዜ መራ። ሦስት መቶ ድምፆች እሳቱ እስኪበርድ ድረስ ዘመሩ፤ ጎረቤቶችም ዳቦና ቡና ወደ ደጁ አመጡ።" },
  { year: 2015, label: "2007 ዓ.ም.", category: "program" as const, photo: null, titleEn: "The service departments", titleAm: "የአገልግሎት ክፍሎች ተቋቋሙ", en: "Older students ask for more than lessons: they want to serve. Departments for charity, literature, media and members' care begin their work, and each student is invited to choose at least one.", am: "ከፍ ያሉ ተማሪዎች ከትምህርት በላይ ጠየቁ፤ ማገልገል ፈለጉ። የበጎ አድራጎት፣ የሥነ ጽሑፍ፣ የሚዲያና የአባላት ጉዳይ ክፍሎች ሥራ ጀመሩ፤ እያንዳንዱ ተማሪም ቢያንስ አንዱን እንዲመርጥ ተጋበዘ።" },
  { year: 2020, label: "2012 ዓ.ም.", category: "milestone" as const, photo: null, titleEn: "Lessons from home", titleAm: "ትምህርት ከቤት", en: "When the doors must stay closed, the teachers record lessons on their phones and send them to the families. Grandparents learn together with the children. The video lessons that began then are still part of the programme.", am: "በሮች መዘጋት ሲኖርባቸው መምህራን ትምህርቱን በስልካቸው ቀርጸው ለቤተሰቦች ላኩ። አያቶች ከልጆች ጋር አብረው ተማሩ። ያኔ የተጀመረው የቪዲዮ ትምህርት ዛሬም የመርሐ ግብሩ አካል ነው።" },
  { year: 2026, label: "2019 ዓ.ም.", category: "milestone" as const, photo: null, titleEn: "One student, one record", titleAm: "አንድ ተማሪ፣ አንድ መዝገብ", en: "The paper registers move into one system. Class, hymn group, Abinet level and service come together on a single page for every student, and the history of the Sunday school finds a place of its own on the website.", am: "የወረቀት መዝገቦች ወደ አንድ ሥርዓት ተዛወሩ። የእያንዳንዱ ተማሪ ክፍል፣ የመዝሙር ምድብ፣ የአብነት ደረጃና አገልግሎት በአንድ ገጽ ተሰባሰቡ፤ የሰንበት ትምህርት ቤቱም ታሪክ በድረ ገጹ ቦታ አገኘ።" },
];

/** Photos from the site's own, openly licensed collection (src/lib/gallery.ts). */
export const ALBUMS = [
  { category: "feast" as const, titleEn: "Timkat", titleAm: "ጥምቀት", en: "The Tabot goes out in procession, priests sing with staff and sistrum, and the faithful gather at the water.", am: "ታቦተ ሕጉ በዑደት ይወጣል፤ ካህናት በመቋሚያና በጸናጽል ይዘምራሉ፤ ምእመናን በውኃው ዳር ይሰበሰባሉ።", ids: ["timkat-priests-dancing", "timkat-tabot-procession", "timkat-icon-of-mary", "timkat-women-drums"] },
  { category: "feast" as const, titleEn: "Meskel and the Demera", titleAm: "መስቀልና ደመራ", en: "The bonfire, the yellow flowers and the hymns for the finding of the True Cross.", am: "ደመራው፣ አደይ አበባውና የመስቀሉ መገኘት መዝሙራት።", ids: ["demera-night", "meskel-celebration", "meskel-square"] },
  { category: "service" as const, titleEn: "Our church", titleAm: "ቤተ ክርስቲያናችን", en: "The church and its gate on ordinary days and on feast days.", am: "ቤተ ክርስቲያኑና ደጁ በአዘቦት ቀንና በበዓል።", ids: ["church-facade", "church-gate", "abune"] },
  { category: "historical" as const, titleEn: "Icons and sacred art", titleAm: "ቅዱሳት ሥዕላት", en: "Icons and paintings from churches and museums across Ethiopia and the world.", am: "በኢትዮጵያ አብያተ ክርስቲያናትና በዓለም ሙዚየሞች የሚገኙ ቅዱሳት ሥዕላት።", ids: ["icon-mary-triptych", "icon-george-mary", "fresco-mary-lalibela", "icon-mary-archangels", "ceiling-red", "kidist-mariam"] },
  { category: "other" as const, titleEn: "Churches and clergy of Ethiopia", titleAm: "አብያተ ክርስቲያናትና ካህናት", en: "Entoto Mariam, Lideta Mariam and the priests of Lalibela.", am: "እንጦጦ ማርያም፣ ልደታ ማርያምና የላሊበላ ካህናት።", ids: ["entoto-mariam", "lideta-mariam-gate", "priest-bete-giyorgis", "priest-processional-cross"] },
];

/** who: the admin who writes it; to: whom it reaches ("h" hymn group, "d" department, "a" Abinet level, by position; "g" grade). */
export const NOTICES = [
  { by: "hymn", to: "h1", en: "Extra hymn practice on Saturday", am: "ቅዳሜ ተጨማሪ የመዝሙር ልምምድ አለ", bodyEn: "We meet on Saturday at 10:00 in the hymn hall to prepare the hymns for Genna. Please bring your hymn book and come ten minutes early to warm up.", bodyAm: "ለገና መዝሙራት ለመዘጋጀት ቅዳሜ ከጠዋቱ 4፡00 በመዝሙር አዳራሽ እንገናኛለን። የመዝሙር ደብተራችሁን ይዛችሁ ከዐሥር ደቂቃ በፊት ድረሱ።" },
  { by: "hymn", to: "h0", en: "White clothes for the Genna programme", am: "ለገና መርሐ ግብር ነጭ ልብስ", bodyEn: "Parents, please prepare white clothes for the children's hymns at Genna. If you need help, speak to the hymn teachers after class.", bodyAm: "ወላጆች፣ ለሕፃናት የገና መዝሙር ነጭ ልብስ እንድታዘጋጁ በትሕትና እንጠይቃለን። እገዛ የሚያስፈልጋችሁ ከትምህርት በኋላ የመዝሙር መምህራንን አነጋግሩ።" },
  { by: "department1", to: "d0", en: "Department meeting after the liturgy", am: "ከቅዳሴ በኋላ የክፍሉ ስብሰባ አለ", bodyEn: "We will share the tasks for the next term and welcome three new members. The meeting takes about 45 minutes.", bodyAm: "የቀጣዩን ወሰነ ትምህርት ሥራ እንከፋፈላለን፤ ሦስት አዳዲስ አባላትንም እንቀበላለን። ስብሰባው 45 ደቂቃ ያህል ይወስዳል።" },
  { by: "abinet", to: "a2", en: "Psalter reading at four o'clock", am: "የዳዊት ንባብ ከቀኑ 10፡00", bodyEn: "This week we read Psalms 1 to 10 together. Practise the first three at home so that we can begin without stopping.", bodyAm: "በዚህ ሳምንት መዝሙር 1 እስከ 10 በኅብረት እናነባለን። ያለማቋረጥ እንድንጀምር የመጀመሪያዎቹን ሦስት በቤታችሁ ተለማመዱ።" },
  { by: "course", to: "g9", en: "Grade 9: test on church history", am: "9ኛ ክፍል፦ የቤተ ክርስቲያን ታሪክ ፈተና", bodyEn: "The test covers St. Frumentius and the Nine Saints. Read your notes and the two stories in the shared materials.", bodyAm: "ፈተናው ስለ አባ ሰላማ ከሣቴ ብርሃንና ስለ ተሰዓቱ ቅዱሳን ነው። ማስታወሻችሁንና በጋራ መርጃዎች ያሉትን ሁለት ታሪኮች አንብቡ።" },
  { by: "course", to: "all", en: "Parents' evening", am: "የወላጆች ምሽት", bodyEn: "Parents and guardians are warmly invited to meet the teachers, see the children's work and ask their questions. Tea will be served.", bodyAm: "ወላጆችና አሳዳጊዎች መምህራንን እንድትተዋወቁ፣ የልጆችን ሥራ እንድታዩና ጥያቄ እንድትጠይቁ በአክብሮት ተጋብዛችኋል። ሻይ ይቀርባል።" },
];

export const MATERIALS = [
  { to: "h1", title: "How to hold and play the sistrum", titleAm: "ጸናጽል አያያዝና አመታት", description: "Short guide for beginners: standing, grip and the slow beat.", descriptionAm: "ለጀማሪዎች አጭር መመሪያ፦ አቋቋም፣ አያያዝና ዝግ ያለ አመታት።", url: "https://en.wikipedia.org/wiki/Sistrum" },
  { to: "a0", title: "The Ethiopic letters", titleAm: "የግእዝ ፊደላት", description: "Table of the letters with their seven orders, for practice at home.", descriptionAm: "በቤት ለመለማመጃ የሚሆን ከሰባቱ ሆሄያት ጋር የፊደል ሰንጠረዥ።", url: "https://en.wikipedia.org/wiki/Ge%CA%BDez_script" },
  { to: "g9", title: "The Nine Saints", titleAm: "ተሰዓቱ ቅዱሳን", description: "Background reading for the church history test.", descriptionAm: "ለቤተ ክርስቲያን ታሪክ ፈተና የሚነበብ።", url: "https://en.wikipedia.org/wiki/Nine_Saints" },
  { to: "all", title: "Psalm 23", titleAm: "መዝሙረ ዳዊት 23", description: "Learn it by heart this month.", descriptionAm: "በዚህ ወር በቃላችሁ አጥኑት።", url: "https://www.biblegateway.com/passage/?search=Psalm%2023&version=KJV" },
];

export const AWARDS = [
  { category: "result" as const, by: "course", title: "Top result in the class", titleAm: "በክፍሉ ከፍተኛ ውጤት", reason: "The highest mid-term result, and patient help for classmates who found the lesson hard.", reasonAm: "በወሰነ ትምህርቱ አጋማሽ ከፍተኛውን ውጤት በማምጣትና ትምህርቱ የከበዳቸውን ጓደኞች በትዕግሥት በመርዳት።" },
  { category: "attendance" as const, by: "course", title: "Best attendance", titleAm: "የላቀ መገኘት", reason: "Present every Sunday since the beginning of the year, also in the rainy weeks.", reasonAm: "ከዓመቱ መጀመሪያ ጀምሮ በዝናብ ሳምንታትም ሳይቀር በየእሑዱ በመገኘት።" },
  { category: "hymn" as const, by: "hymn", title: "Hymn achievement", titleAm: "በመዝሙር የላቀ", reason: "Learned all twelve hymns of the season by heart and taught two of them to the little ones.", reasonAm: "የወቅቱን ዐሥራ ሁለት መዝሙራት በቃል በማጥናትና ሁለቱን ለሕፃናት በማስተማር።" },
  { category: "abinet" as const, by: "abinet", title: "Finished the Psalter", titleAm: "ዳዊትን ጨርሷል", reason: "Read all 150 Psalms aloud before the teacher and the class.", reasonAm: "መቶ ሃምሳውን መዝሙረ ዳዊት በመምህሩና በክፍሉ ፊት ድምፅ አውጥቶ በማንበብ።" },
  { category: "service" as const, by: "department1", title: "Faithful service", titleAm: "ትጉህ አገልጋይ", reason: "Prepared the lesson materials for three classes every week, quietly and on time.", reasonAm: "በየሳምንቱ ለሦስት ክፍሎች የትምህርት መርጃ በጸጥታና በሰዓቱ በማዘጋጀት።" },
];
