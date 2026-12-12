/**
 * The memorial page for Deacon Dr. Mesfin Ayalew (baptismal name Haile Mariam).
 *
 * PHOTOS: these are placeholders from the parish gallery. Replace them with his
 * own photographs, put the files in /public/images/memorial/ and list them here
 * (src, width, height and a short caption in both languages).
 */
export type MemorialPhoto = { src: string; w: number; h: number; en: string; am: string };

export const MEMORIAL_PHOTOS: MemorialPhoto[] = [
  { src: "/images/church-facade.jpg", w: 720, h: 540, en: "Saris Abo, the church he served", am: "ያገለገሉባት ሳሪስ አቦ ቤተ ክርስቲያን" },
  { src: "/images/abune-gebre-menfes-kidus.jpg", w: 516, h: 720, en: "Abune Gebre Menfes Kidus", am: "አቡነ ገብረ መንፈስ ቅዱስ" },
  { src: "/images/meskel-celebration.jpg", w: 1152, h: 864, en: "Feast day at the parish", am: "በደብሩ የበዓል ቀን" },
  { src: "/images/kidist-mariam-icon.jpg", w: 564, h: 503, en: "St. Mary", am: "ቅድስት ድንግል ማርያም" },
  { src: "/images/gallery/entoto-mariam.jpg", w: 1000, h: 625, en: "In the house of the Lord", am: "በእግዚአብሔር ቤት" },
  { src: "/images/church-gate.jpg", w: 720, h: 540, en: "The church gate", am: "የቤተ ክርስቲያኑ ደጅ" },
  { src: "/images/gallery/timkat-icon-of-mary.jpg", w: 1000, h: 563, en: "Timkat", am: "ጥምቀት" },
  { src: "/images/art/priest-bete-giyorgis.jpg", w: 1050, h: 1400, en: "Prayer", am: "ጸሎት" },
  { src: "/images/gallery/demera-night.jpg", w: 1000, h: 750, en: "Light in the night", am: "በሌሊት ያበራ ብርሃን" },
  { src: "/images/gallery/lideta-mariam-gate.jpg", w: 1000, h: 625, en: "Service", am: "አገልግሎት" },
  { src: "/images/art/icon-mary-archangels.jpg", w: 1400, h: 1367, en: "With the angels", am: "ከመላእክት ጋር" },
  { src: "/images/gallery/meskel-square.jpg", w: 1000, h: 563, en: "Meskel", am: "መስቀል" },
];

/** His short life story, as written by the family and the parish (Amharic). */
export const BIOGRAPHY_AM = {
  title: "የዲ/ን ዶ/ር መስፍን አያሌው አጭር የሕይወት ታሪክ",
  paragraphs: [
    "ዲ/ን ዶ/ር መስፍን አያሌው የክርስትና ስማቸው ኃይለ ማርያም ከአባታቸው ሊቀ ብርሃናት አያሌው ጸጋዬና ከእናታቸው ወ/ሮ ሙሉወርቅ ካሕሳይ ሰኔ 12 1990 ዓ/ም በትግራይ ክልል ደቡባዊ ዞን ተወለዱ። እድሜያቸው ለትምህርት እንደ ደረሱ በ6 ዓመታቸው በአቅራቢያው በሚገኘው ሥምረት አንደኛ ደረጃ ት/ቤት እስከ 5ተኛ ክፍል በመማር ቤተሰባቸውን የሚያኮራ ውጤት በማምጣት አንደኛ ደረጃ በመውጣት ተሸላሚ ነበሩ።",
    "ዶ/ር መስፍን ከ2000 ዓ/ም ጀምሮ ከቤተሰቦቻቸው ጋር አ/አ በመምጣት ቃሊቲ ቡልቡላ የመጀመሪያ ደረጃ ት/ቤት እስከ 8ኛ ክፍል ድረስ ተማሩ። በትምህርታቸውም ሁልጊዜ አንደኛ በመውጣት ተሸላሚ ነበሩ። ዶ/ር መስፍን በ8ኛ ክፍል ከፍተኛ ውጤት ማለትም 99.6% በማስመዝገብ ወደ ቅዱስ ዮሴፍ ት/ቤት ተወዳድረው በመግባት ከ9ኛ -12ኛ ክፍል ተሸላሚ በመኾን አጠናቀቁ። 10ኛ ክፍል ማትሪክ ሙሉ በሙሉ A ያመጡ ሲኾን የ12 ክፍል የብሔራዊ ፈተና 610/700 በማምጣት በጥቁር አንበሳ ሆስፒታል የአዲስ አበባ ዩኒቨርስቲ የጤና ሳይንስ ኮሌጅ የሕክምና ትምህርት ክፍልን ገብተው 7 ዓመት ተኩል የፈጀውን የሕክምና ትምህርት በማጠናቀቅ የካቲት 9 2016 ዓ/ም 3.72 በማምጣት በከፍተኛ ማዕረግ ተመርቀዋል።",
    "ዶ/ር መስፍን ከዘመናዊ ትምህርታቸው ጎን ለጎን በሐመረ ወርቅ ቅድስት ድንግል ማርያም ቤ/ክና በምዕራፈ ቅዱሳን ሳሪስ አቦ ቤ/ክ በሰንበት ትምህርትና በመቅደስ ውስጥ በልዩ ልዩ አገልግሎቶች በማገልገል የተለያዩ መንፈሳዊ ትምህርቶችን ብሉያትንና ሐዲሳትን እንዲሁም ብዙ መጻሕፍትን በማንበብ የዕውቀት ማኅደርና የሊቃውንት ዘር መኾኑን ያረጋገጡ ታላቅ መምህር ነበሩ። ዶ/ር መስፍን መማርን በቃኝ የማይሉ ባለ ብሩህ አእምሮ በመኾናቸው በጽርሐ ጽዮን ሐዋርያት ጎላ ቅዱስ ሚካኤል ከየኔታ ኮከበ ጽባሕ ብዙ ጊዜ የሚፈጀውን ቅኔ ከነአገባቡ እጅግ በሳል በኾነ መንገድ በአጭር ጊዜ ውስጥ አጠናቀዋል። በመቀጠል ከብፁዕ አቡነ ፊልጶስ መስከረም 28 2014 ዓ/ም የዲቁና ማዕረግን ተቀብለዋል። በዚህም ቤተ መቅደሱን፣ ግቢ ጉባኤውንና ሰንበት ት/ቤቱን በቅኔና ተማሪዎችን በማስተማር ሲያገለግሉ ቆይተዋል።",
    "ዶ/ር መስፍን አያሌው የሕክምና ትምህርታቸውን እንዳጠናቀቁ በዲላ ዩኒቨርስቲ በውድድር አልፈው በዩኒቨርሲቲው መምህርነትና በሐኪምነት ለሕዝባቸው አገልግሎት ሲሰጡ ቆይተዋል። በዚያም በጌቴሴማኒ በአታ ለማርያም ቤ/ክ የአብነት ትምህርታቸውን አጠናክረው በመቀጠል በቅዳሴ ቤተ ክርስቲያንን ያገለግሉ ነበር። በተጨማሪም ቤተሰባቸውንና ራሳቸውን የተሻለ ቦታ ለማድረስ እጅግ ከባድ የሆነና ብዙ ንባብና ገንዘብ የሚጠይቀውን በዓለም ዓቀፍ ደረጃ የታወቀውን USMLE የህክምና ፈተና ወስደው 267 በማምጣት በኢትዮጵያ ብቻ ሳይኾን በየትኛውም ዓለም ብቁ ሐኪም መኾናቸውን በማዕከሉ አስመስክረዋል። በሕክምና ተማሪነታቸውም ሆነ በስራቸው ወቅት በተወዳደሩበት ሁሉ ቀዳሚ፣ ብዙ መጻሕፍትን አንባቢ፣ በሁሉ ዘንድ ተወዳጅና ተግባቢ፣ ሰውን ሁሉ አክባሪና በአስተዋይነታቸውና በእርጋታቸው በአጠቃላይ ሁለንተናቸው ማራኪ የኾኑ እጅግ ድንቅ ሰው ነበሩ።",
    "ዶ/ር መስፍን አያሌው ምንም ሳይታመሙ በድንገት በተወለዱ በ28 ዓመታቸው ኅዳር 24 2019 ዓ/ም ከዚህ ዓለም ድካም ዐረፉ። ሕልማቸው ሳይሳካ በአጭር ተቀጥፈው ቢለዩንም በምድር ላይ በነበራቸው አጭር የሕይወት ዘመን በሰሯቸው ትሩፋቶች ሁልጊዜም በልባችን አብረውን ይኖራሉ። አሁንም ከልጅነት ጀምሮ ያገለገሉት አምላክ እቅፍ ውስጥ መኾናቸውን በጽኑ እናምናለን። ሥርዐተ ቀብራቸው ቤተሰቦቻቸው፣ ወዳጅ ዘመዶቻቸው፣ የስራ ባልደረቦች በተገኙበት ኅዳር 25 2019 ዓ/ም ከቀኑ 9፥00 ላይ በሐመረ ወርቅ ቅድስት ድንግል ማርያም ቤ/ክ ተፈፅሟል።",
  ],
  prayer: "የኃይለ ማርያምን ነፍስ በደጋጎቹ ቅዱሳን እቅፍ ያኑርልን!",
};
