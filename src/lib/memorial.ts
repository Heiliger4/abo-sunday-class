/**
 * The memorial page for Deacon Dr. Mesfin Ayalew (baptismal name Haile Mariam).
 *
 * PHOTOS: web-sized copies (1600 px, WebP) in /public/images/memorial/. To add
 * one, put an optimized copy there and list it here with its width, height and a
 * short caption in both languages.
 */
export type MemorialPhoto = { src: string; w: number; h: number; en: string; am: string };

export const MEMORIAL_PHOTOS: MemorialPhoto[] = [
  { src: "/images/memorial/graduation.webp", w: 1067, h: 1600, en: "Graduation day", am: "የምረቃ ቀን" },
  { src: "/images/memorial/studio-smile.webp", w: 1600, h: 1067, en: "A quiet smile", am: "ፈገግታ" },
  { src: "/images/memorial/doctor-scrubs.webp", w: 1067, h: 1600, en: "Dr. Mesfin in his scrubs", am: "ዶ/ር መስፍን በሥራ ልብሳቸው" },
  { src: "/images/memorial/doctor-white-coat.webp", w: 1067, h: 1600, en: "In his white coat", am: "በነጭ የሕክምና ካፖርታቸው" },
  { src: "/images/memorial/studio-portrait.webp", w: 1600, h: 1067, en: "In thought", am: "በሐሳብ ውስጥ" },
  { src: "/images/memorial/graduation-cap.webp", w: 1067, h: 1600, en: "In cap and gown", am: "በምረቃ ልብስ" },
];

/** The portrait at the top of the page. */
export const MEMORIAL_PORTRAIT = MEMORIAL_PHOTOS[0];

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

/** The same life story in English: a translation of BIOGRAPHY_AM, with dates in the Gregorian calendar. */
export const BIOGRAPHY_EN = {
  title: "A short life story of Deacon Dr. Mesfin Ayalew",
  paragraphs: [
    "Deacon Dr. Mesfin Ayalew, whose baptismal name was Haile Mariam, was born on June 19, 1998 (Sene 12, 1990 E.C.) in the Southern Zone of Tigray to his father, Like Birhanat Ayalew Tsegaye, and his mother, Mrs. Muluwork Kahsay. When he reached school age, at six, he entered the nearby Simret Primary School and studied there until grade 5. His results made his family proud: he ranked first and received awards.",
    "From 2000 E.C. (2007/08) he lived in Addis Ababa with his family and studied at Kality Bulbula Primary School until grade 8, again always first in his class. In grade 8 he earned the outstanding result of 99.6%, won a place at St. Joseph School by competition, and completed grades 9 to 12 there as an award-winning student. He earned straight A's in the grade 10 national examination and scored 610 out of 700 in the grade 12 national examination. He then joined the medical school of Addis Ababa University's College of Health Sciences at Tikur Anbessa (Black Lion) Hospital. After seven and a half years of medical study he graduated with great distinction, with a grade of 3.72, on February 17, 2024 (Yekatit 9, 2016 E.C.).",
    "Alongside his modern education, Dr. Mesfin served at Hamere Work St. Mary Church and at Mierafe Kidusan Saris Abo Church, in the Sunday School and in many services within the sanctuary. He studied the Old and New Testaments and read a great many books, and proved himself a great teacher, a dwelling place of knowledge and an heir of the church scholars. With a bright mind that never had enough of learning, he studied qine (Ge'ez poetry) and its grammar under Yeneta Kokebe Tsibah at Tsirha Tsion Hawariyat Gola St. Michael, and mastered in a short time, and with great maturity, what usually takes very long. On October 8, 2021 (Meskerem 28, 2014 E.C.) he was ordained a deacon by His Grace Abune Filippos. From then on he served the sanctuary, the campus fellowship and the Sunday School with his qine and by teaching students.",
    "After completing his medical studies, Dr. Mesfin won a post at Dilla University by competition, and served his people there as a university lecturer and a physician. In Dilla he continued his traditional church studies at Gethsemane Beata LeMariam Church and served the Church in the liturgy. To bring his family and himself to a better place, he also sat the USMLE, the internationally recognised medical examination that is very difficult and demands much reading and expense. His score of 267 showed that he was a doctor qualified to serve not only in Ethiopia but anywhere in the world. As a student and in his work he was first wherever he competed. He was a reader of many books, loved by all and easy to be with, respectful to everyone, and in his wisdom and his calm a truly wonderful person.",
    "Dr. Mesfin Ayalew, without any illness, rested suddenly from the toil of this world on December 3, 2026 (Hidar 24, 2019 E.C.), at the age of 28. Though he was taken from us early, before his dreams were fulfilled, he will live with us always in our hearts through the good he did in his short life on earth. We firmly believe that he is now in the embrace of the God he served from his childhood. His funeral was held on December 4, 2026 (Hidar 25, 2019 E.C.) at 3:00 in the afternoon at Hamere Work St. Mary Church, in the presence of his family, relatives, friends and colleagues.",
  ],
  prayer: "May God rest the soul of Haile Mariam in the embrace of His righteous saints!",
};
