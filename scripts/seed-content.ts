/**
 * Starter content for the public pages: blog categories, posts and upcoming
 * daily programmes, in English and Amharic. Edit or delete any of it in the
 * portal. Each part is skipped when its table already has rows, so it never
 * touches real content.
 *
 *   pnpm db:seed:content
 */
import "dotenv/config";
import { count } from "drizzle-orm";
import { db, schema } from "../src/db";
import type { ProgramStep } from "../src/db/schema";
import { cleanHtml, readingMinutes } from "../src/lib/blog";
import { GALLERY } from "../src/lib/gallery";
import { addisToday } from "../src/lib/programs";

const CATEGORIES = [
  { slug: "feasts-and-fasts", nameEn: "Feasts & Fasts", nameAm: "በዓላትና አጽዋማት", sortOrder: 1 },
  { slug: "saints", nameEn: "Lives of the Saints", nameAm: "ገድለ ቅዱሳን", sortOrder: 2 },
  { slug: "teaching", nameEn: "Teaching", nameAm: "ትምህርት", sortOrder: 3 },
  { slug: "school-life", nameEn: "School Life", nameAm: "የሰንበት ትምህርት ቤት ሕይወት", sortOrder: 4 },
];

type Post = {
  slug: string; category: string; cover: string; date: string; featured?: boolean; tags: string[];
  titleEn: string; titleAm: string; excerptEn: string; excerptAm: string; en: string; am: string;
};

const POSTS: Post[] = [
  {
    slug: "the-fast-of-the-prophets",
    category: "feasts-and-fasts",
    cover: "/images/art/icon-mary-triptych.jpg",
    date: "2026-12-11T06:00:00Z",
    featured: true,
    tags: ["fasting", "genna", "prayer"],
    titleEn: "The Fast of the Prophets: preparing for the birth of Christ",
    titleAm: "ጾመ ነቢያት፦ ለጌታ ልደት መዘጋጀት",
    excerptEn: "From Hidar 15 until Christmas, the Church fasts with the prophets who waited for the Saviour. Here is what the fast means and how a family can keep it.",
    excerptAm: "ከኅዳር 15 ጀምሮ እስከ ልደት ድረስ ቤተ ክርስቲያን የመድኃኒትን መምጣት ከጠበቁት ነቢያት ጋር ትጾማለች። የጾሙን ትርጉምና ቤተሰብ እንዴት እንደሚጾመው እነሆ።",
    en: `<p>For centuries the prophets looked for the day when God would come to save His people. They prayed, they fasted and they waited. Tsome Nebiyat, the Fast of the Prophets, lets us stand beside them.</p>
<h2>When is it?</h2><p>The fast begins on Hidar 15 and ends with Christmas, Genna, at the close of the month of Tahsas. During this time we abstain from meat, eggs and dairy foods.</p>
<blockquote><p>"For unto us a child is born, unto us a son is given." Isaiah 9:6</p></blockquote>
<h2>More than food</h2><p>The Church has always taught that fasting is joined to prayer and to mercy. A fast that changes only our plate has missed its purpose.</p>
<ul><li><strong>Pray.</strong> Choose one fixed time each day, even if it is short.</li><li><strong>Read.</strong> Read a little from Isaiah each evening as a family.</li><li><strong>Give.</strong> Put aside what you save and share it with someone in need.</li><li><strong>Forgive.</strong> Make peace before the feast.</li></ul>
<h2>With children</h2><p>Children learn the fast by living it with us. Explain why the table looks different, let them help to prepare the food, and let them choose one kind deed for each week. For questions about health and fasting, speak with your father confessor.</p>`,
    am: `<p>ነቢያት እግዚአብሔር ሕዝቡን ለማዳን የሚመጣበትን ቀን ለብዙ ዘመናት በጸሎትና በጾም ጠበቁ። ጾመ ነቢያት ከእነርሱ ጋር በተስፋ እንድንቆም ያደርገናል።</p>
<h2>መቼ ይጾማል?</h2><p>ጾሙ ኅዳር 15 ቀን ተጀምሮ በታኅሣሥ ወር መጨረሻ በልደት በዓል ይፈጸማል። በዚህ ጊዜ ከሥጋ፣ ከእንቁላልና ከወተት ተዋጽኦ እንከለከላለን።</p>
<blockquote><p>"ሕፃን ተወልዶልናልና፥ ወንድ ልጅም ተሰጥቶናልና።" ኢሳይያስ 9፥6</p></blockquote>
<h2>ከምግብ በላይ</h2><p>ጾም ከጸሎትና ከምጽዋት ጋር የተያያዘ መሆኑን ቤተ ክርስቲያን ታስተምራለች።</p>
<ul><li><strong>ጸልዩ።</strong> አጭር ቢሆንም በየቀኑ የተወሰነ የጸሎት ጊዜ ይኑራችሁ።</li><li><strong>አንብቡ።</strong> በየምሽቱ ከትንቢተ ኢሳይያስ ጥቂት በቤተሰብ አንብቡ።</li><li><strong>ስጡ።</strong> ያላችሁን ለተቸገሩ አካፍሉ።</li><li><strong>ይቅር በሉ።</strong> ከበዓሉ በፊት እርቅ አድርጉ።</li></ul>
<h2>ከልጆች ጋር</h2><p>ልጆች ጾምን የሚማሩት ከእኛ ጋር ሲኖሩት ነው። ምክንያቱን አስረዷቸው፤ በየሳምንቱም አንድ መልካም ሥራ እንዲመርጡ አድርጉ። ጤናን በተመለከተ ላላችሁ ጥያቄ የንስሐ አባታችሁን አማክሩ።</p>`,
  },
  {
    slug: "abune-gebre-menfes-kidus",
    category: "saints",
    cover: "/images/abune-gebre-menfes-kidus.jpg",
    date: "2026-12-08T06:00:00Z",
    tags: ["saints", "abo", "prayer"],
    titleEn: "Abune Gebre Menfes Kidus, the saint we call Abo",
    titleAm: "አቡነ ገብረ መንፈስ ቅዱስ",
    excerptEn: "Who is the holy father whose name our parish carries, and why do we see lions and leopards beside him in the icons?",
    excerptAm: "ደብራችን በስሙ የተሰየመለት ጻድቅ ማን ነው? በሥዕሉስ ላይ አንበሶችና ነብሮች ለምን ይታያሉ?",
    en: `<p>Many people in Addis Ababa simply say "Abo". The name belongs to Abune Gebre Menfes Kidus, whose name means "servant of the Holy Spirit".</p>
<h2>A life given to prayer</h2><p>Church tradition tells that he came from Egypt, lived as a hermit in the wilderness, and later came to Ethiopia, where he prayed for its people. He is especially remembered at Mount Zuquala.</p>
<h2>The lions and the leopards</h2><p>In the icons he stands among wild animals that do him no harm. Tradition says that lions and leopards kept him company in the desert. The picture teaches us that holiness brings peace, even to the wild creation.</p>
<h2>When we remember him</h2><p>The Church commemorates him on the 5th day of every Ethiopian month. The greatest of these days are Megabit 5 and Tikimt 5.</p>
<h2>What can we learn?</h2><ul><li>To love silence and prayer.</li><li>To pray for others, and not only for ourselves.</li><li>To live gently with everything God has made.</li></ul><p>May his prayer and blessing be with us all. Amen.</p>`,
    am: `<p>ብዙዎች በአጭሩ "አቦ" ብለው የሚጠሩት ጻድቅ አቡነ ገብረ መንፈስ ቅዱስ ነው። ስሙም "የመንፈስ ቅዱስ አገልጋይ" ማለት ነው።</p>
<h2>በጸሎት የተሰጠ ሕይወት</h2><p>የቤተ ክርስቲያን ትውፊት ከግብፅ እንደመጣ፣ በበረሃ በምናኔ እንደኖረና በኋላም ወደ ኢትዮጵያ መጥቶ ስለ ሕዝቧ እንደጸለየ ይነግረናል። በተለይም በዝቋላ ተራራ ይታወሳል።</p>
<h2>አንበሶችና ነብሮች</h2><p>በሥዕሉ ላይ በማይጎዱት አራዊት መካከል ቆሞ እናየዋለን። ይህም ቅድስና ሰላምን እንደሚያመጣ ያስተምረናል።</p>
<h2>የመታሰቢያው ቀናት</h2><p>ቤተ ክርስቲያን በየወሩ በ5ኛው ቀን ታስበዋለች። ታላላቆቹ በዓላት መጋቢት 5 እና ጥቅምት 5 ናቸው።</p>
<h2>ምን እንማራለን?</h2><ul><li>ጸጥታንና ጸሎትን መውደድ።</li><li>ስለ ሌሎችም መጸለይ።</li><li>ከእግዚአብሔር ፍጥረት ጋር በሰላም መኖር።</li></ul><p>ጸሎቱና በረከቱ ከሁላችን ጋር ይሁን። አሜን።</p>`,
  },
  {
    slug: "your-first-day-at-sunday-school",
    category: "school-life",
    cover: "/images/church-facade.jpg",
    date: "2026-12-05T06:00:00Z",
    tags: ["families", "new students"],
    titleEn: "Your first day at Sunday School: a short guide for families",
    titleAm: "በሰንበት ትምህርት ቤት የመጀመሪያ ቀን፦ ለቤተሰቦች አጭር መመሪያ",
    excerptEn: "What to bring, what to wear and what your child will do. Everything a new family needs before the first Sunday.",
    excerptAm: "ምን ይዛችሁ እንደምትመጡ፣ ምን እንደሚለበስና ልጃችሁ ምን እንደሚማር የሚገልጽ አጭር መመሪያ።",
    en: `<p>Welcome! Coming to a new class can feel big for a child, and for parents too. These few notes will help.</p>
<h2>Before you come</h2><ul><li>Dress modestly. Many families wear white, with a netela.</li><li>Bring a notebook, a pen and, if you have one, a Bible.</li><li>Come a little early, so your child can meet the teacher.</li></ul>
<h2>What children learn</h2><p>Lessons are grouped by age. They include Bible stories, the teaching of the Church, prayers, hymns, and the Amharic and Ge'ez letters.</p>
<h2>After class</h2><p>Ask your child one question on the way home: "What was the most beautiful thing you heard today?" It is the simplest way to continue the lesson.</p>
<h2>How to register</h2><p>Speak with the Sunday School office after the liturgy. The school gives each student an account for the learning portal, where families can follow lessons and results.</p>`,
    am: `<p>እንኳን ደህና መጣችሁ! አዲስ ክፍል መጀመር ለልጅም ለወላጅም ትልቅ ነገር ነው። እነዚህ አጭር ማስታወሻዎች ይረዷችኋል።</p>
<h2>ከመምጣታችሁ በፊት</h2><ul><li>ሥርዓታዊ ልብስ ልበሱ፤ ብዙዎች ነጭ ልብስና ነጠላ ይለብሳሉ።</li><li>ደብተር፣ እስክሪብቶና ካላችሁ መጽሐፍ ቅዱስ ያዙ።</li><li>ልጃችሁ ከመምህሩ ጋር እንዲተዋወቅ ትንሽ ቀደም ብላችሁ ኑ።</li></ul>
<h2>ልጆች ምን ይማራሉ?</h2><p>ትምህርቱ በዕድሜ የተከፋፈለ ነው። የመጽሐፍ ቅዱስ ታሪኮችን፣ የቤተ ክርስቲያንን ትምህርት፣ ጸሎትን፣ መዝሙርን እንዲሁም የአማርኛና የግእዝ ፊደላትን ያካትታል።</p>
<h2>ከትምህርት በኋላ</h2><p>ወደ ቤት ስትሄዱ "ዛሬ ከሰማኸው ሁሉ የሚያምረው ምን ነበር?" ብላችሁ ጠይቁ።</p>
<h2>ለመመዝገብ</h2><p>ከቅዳሴ በኋላ የሰንበት ትምህርት ቤቱን ጽሕፈት ቤት አነጋግሩ። ለእያንዳንዱ ተማሪ የመማሪያ ፖርታል መለያ ይሰጣል።</p>`,
  },
  {
    slug: "why-we-learn-geez",
    category: "teaching",
    cover: "/images/art/fresco-mary-lalibela.jpg",
    date: "2026-12-01T06:00:00Z",
    tags: ["geez", "liturgy", "learning"],
    titleEn: "Why we learn Ge'ez",
    titleAm: "ግእዝን ለምን እንማራለን?",
    excerptEn: "Ge'ez is the language of our liturgy, our hymns and our oldest books. Learning even a little opens the prayers of the Church.",
    excerptAm: "ግእዝ የቅዳሴያችን፣ የዜማችንና የጥንት መጻሕፍታችን ቋንቋ ነው። ጥቂት መማር እንኳ የቤተ ክርስቲያንን ጸሎት ይከፍትልናል።",
    en: `<p>When we stand in the liturgy we hear words that Ethiopian Christians have prayed for many centuries. Those words are in Ge'ez.</p>
<h2>A key to the liturgy</h2><p>You do not need to be a scholar to begin. A few phrases already change how you pray:</p>
<table><tbody><tr><th>Ge'ez</th><th>Meaning</th></tr><tr><td>እግዚኦ ተሣሃለነ</td><td>Lord, have mercy on us</td></tr><tr><td>ሰላም ለኩልክሙ</td><td>Peace be with you all</td></tr><tr><td>ምስለ መንፈስከ</td><td>And with your spirit</td></tr></tbody></table>
<h2>A door to our heritage</h2><p>The Scriptures, the hymns of St. Yared and the lives of the saints were passed on to us in Ge'ez. Whoever learns the language can read what our fathers wrote in their own words.</p>
<h2>How to start</h2><ol><li>Learn the letters well.</li><li>Follow the liturgy with a service book that has both languages.</li><li>Learn one new phrase each week.</li><li>Join the Ge'ez class at the Sunday School.</li></ol>`,
    am: `<p>በቅዳሴ ስንቆም ኢትዮጵያውያን ክርስቲያኖች ለብዙ ዘመናት የጸለዩባቸውን ቃላት እንሰማለን። እነዚህ ቃላት የግእዝ ናቸው።</p>
<h2>የቅዳሴ ቁልፍ</h2><p>ለመጀመር ሊቅ መሆን አያስፈልግም። ጥቂት ቃላት ብቻ ጸሎታችንን ይለውጣሉ፦</p>
<table><tbody><tr><th>ግእዝ</th><th>ትርጉም</th></tr><tr><td>እግዚኦ ተሣሃለነ</td><td>አቤቱ ይቅር በለን</td></tr><tr><td>ሰላም ለኩልክሙ</td><td>ሰላም ለሁላችሁ ይሁን</td></tr><tr><td>ምስለ መንፈስከ</td><td>ከመንፈስህ ጋር</td></tr></tbody></table>
<h2>የቅርሳችን በር</h2><p>ቅዱሳት መጻሕፍት፣ የቅዱስ ያሬድ ዜማና ገድለ ቅዱሳን በግእዝ ተላልፈውልናል።</p>
<h2>እንዴት እንጀምር?</h2><ol><li>ፊደላቱን በሚገባ ማወቅ።</li><li>ሁለቱንም ቋንቋ በያዘ መጽሐፍ ቅዳሴን መከታተል።</li><li>በየሳምንቱ አንድ አዲስ ቃል መማር።</li><li>በሰንበት ትምህርት ቤቱ የግእዝ ክፍል መሳተፍ።</li></ol>`,
  },
  {
    slug: "timkat-the-feast-of-baptism",
    category: "feasts-and-fasts",
    cover: "/images/gallery/timkat-tabot-procession.jpg",
    date: "2026-11-27T06:00:00Z",
    tags: ["timkat", "feasts"],
    titleEn: "Timkat: the feast of our Lord's baptism",
    titleAm: "ጥምቀት፦ የጌታችን የጥምቀት በዓል",
    excerptEn: "Processions, white garments and blessed water. What the Church celebrates at Timkat, and how to prepare for it.",
    excerptAm: "ታቦታት፣ ነጭ ልብስና የተባረከ ውኃ። በጥምቀት ቤተ ክርስቲያን ምን እንደምታከብርና እንዴት እንደምንዘጋጅ።",
    en: `<p>On Tir 11 the Church remembers the day our Lord Jesus Christ was baptized by John in the river Jordan. It is one of the great feasts of the year.</p>
<blockquote><p>"This is my beloved Son, in whom I am well pleased." Matthew 3:17</p></blockquote>
<h2>Ketera, the eve</h2><p>On Tir 10 the tabots leave their churches in procession, with clergy, choirs and the faithful, and rest for the night near the water. The night is spent in prayer.</p>
<h2>The morning of the feast</h2><p>After the prayers, the water is blessed and sprinkled on the people. It is a joyful reminder of our own baptism. Then the tabots return home with singing.</p>
<h2>How to prepare</h2><ul><li>Read Matthew 3 together at home.</li><li>Tell your children about the day of their baptism.</li><li>Learn the hymns before the feast, so that you can sing with everyone.</li><li>Stay close to your children in the crowds, and bring water and a hat.</li></ul>`,
    am: `<p>ጥር 11 ቀን ጌታችን ኢየሱስ ክርስቶስ በዮርዳኖስ ወንዝ በዮሐንስ እጅ የተጠመቀበትን ቀን እናከብራለን።</p>
<blockquote><p>"በእርሱ ደስ የሚለኝ የምወደው ልጄ ይህ ነው።" ማቴዎስ 3፥17</p></blockquote>
<h2>ከተራ</h2><p>ጥር 10 ቀን ታቦታት በካህናት፣ በመዘምራንና በምእመናን ታጅበው ወደ ጥምቀተ ባሕር ይወርዳሉ። ሌሊቱም በጸሎት ያልፋል።</p>
<h2>የበዓሉ ጠዋት</h2><p>ከጸሎት በኋላ ውኃው ተባርኮ በሕዝቡ ላይ ይረጫል። ይህም የራሳችንን ጥምቀት ያስታውሰናል። ታቦታቱም በዝማሬ ወደ መንበራቸው ይመለሳሉ።</p>
<h2>እንዴት እንዘጋጅ?</h2><ul><li>ማቴዎስ ምዕራፍ 3ን በቤተሰብ አንብቡ።</li><li>ለልጆቻችሁ ስለ ጥምቀታቸው ቀን ንገሯቸው።</li><li>መዝሙሮቹን ቀድማችሁ ተማሩ።</li><li>በሕዝብ መካከል ልጆቻችሁን አትራቁ።</li></ul>`,
  },
  {
    slug: "a-simple-family-prayer-rule",
    category: "teaching",
    cover: "/images/art/icon-mary-archangels.jpg",
    date: "2026-11-22T06:00:00Z",
    tags: ["prayer", "families"],
    titleEn: "Praying at home: a simple rule for busy families",
    titleAm: "በቤት ውስጥ መጸለይ፦ ለቤተሰብ ቀላል ሥርዓት",
    excerptEn: "Ten quiet minutes a day can change a home. A gentle order of prayer that even small children can follow.",
    excerptAm: "በቀን አሥር ደቂቃ ቤትን ይለውጣል። ትናንሽ ልጆችም ሊከተሉት የሚችሉት የጸሎት ሥርዓት።",
    en: `<p>The home is the first church a child knows. A short prayer said every day is worth more than a long prayer said once a month.</p>
<h2>Prepare a place</h2><p>Choose a clean corner facing east. Put an icon and a Bible there, and keep the place for prayer only.</p>
<h2>A ten-minute order</h2><ol><li>Make the sign of the cross: in the name of the Father, and of the Son, and of the Holy Spirit, one God. Amen.</li><li>Say the Our Father together.</li><li>Read one psalm. Let a different person read each day.</li><li>Thank God for one thing from the day.</li><li>Pray for someone by name.</li></ol>
<blockquote><p>"Where two or three are gathered together in my name, there am I in the midst of them." Matthew 18:20</p></blockquote>
<h2>When it is difficult</h2><p>Some evenings the children will be tired, and so will you. Say the Our Father and go to sleep in peace. Begin again tomorrow.</p>`,
    am: `<p>ልጅ መጀመሪያ የሚያውቃት ቤተ ክርስቲያን ቤቱ ናት። በየቀኑ የሚጸለይ አጭር ጸሎት በወር አንዴ ከሚጸለይ ረጅም ጸሎት ይበልጣል።</p>
<h2>ቦታ አዘጋጁ</h2><p>ወደ ምሥራቅ የሚያይ ንጹሕ ቦታ ምረጡ። ቅዱስ ሥዕልና መጽሐፍ ቅዱስ አኑሩበት።</p>
<h2>የአሥር ደቂቃ ሥርዓት</h2><ol><li>በስመ አብ ወወልድ ወመንፈስ ቅዱስ አሐዱ አምላክ አሜን ብላችሁ አማትቡ።</li><li>አባታችን ሆይን በአንድነት ጸልዩ።</li><li>አንድ መዝሙረ ዳዊት አንብቡ።</li><li>ስለ ዕለቱ እግዚአብሔርን አመስግኑ።</li><li>ስለ አንድ ሰው በስም ጸልዩ።</li></ol>
<blockquote><p>"ሁለት ወይም ሦስት በስሜ በሚሰበሰቡበት በዚያ በመካከላቸው እሆናለሁ።" ማቴዎስ 18፥20</p></blockquote>
<h2>ሲከብዳችሁ</h2><p>አንዳንድ ምሽት ሁላችሁም ትደክማላችሁ። አባታችን ሆይን ብላችሁ በሰላም ተኙ፤ ነገ እንደገና ጀምሩ።</p>`,
  },
];

/* ── Texts behind the "Content" links: Scripture and the Lord's Prayer ── */
const PSALM_23 = {
  contentEn: `Psalm 23

The LORD is my shepherd; I shall not want.
He maketh me to lie down in green pastures: he leadeth me beside the still waters.
He restoreth my soul: he leadeth me in the paths of righteousness for his name's sake.
Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.
Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over.
Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.`,
  contentAm: `መዝሙረ ዳዊት 22 (23)

እግዚአብሔር እረኛዬ ነው፥ የሚያሳጣኝም የለም።
በለመለመ መስክ ያሳድረኛል፤ በዕረፍት ውኃ ዘንድ ይመራኛል።
ነፍሴን መለሳት፥ ስለ ስሙም በጽድቅ መንገድ መራኝ።
በሞት ጥላ መካከል እንኳ ብሄድ አንተ ከእኔ ጋር ነህና ክፉን አልፈራም፤ በትርህና ምርኩዝህ እነርሱ ያጸናኑኛል።
በፊቴ ገበታን አዘጋጀህልኝ በጠላቶቼ ፊት ለፊት፤ ራሴን በዘይት ቀባህ፥ ጽዋዬም የተረፈ ነው።
ቸርነትህና ምሕረትህ በሕይወቴ ዘመን ሁሉ ይከተሉኛል፥ በእግዚአብሔርም ቤት ለዘላለም እኖራለሁ።`,
};
const OUR_FATHER = {
  contentEn: `Our Father which art in heaven, Hallowed be thy name.
Thy kingdom come. Thy will be done in earth, as it is in heaven.
Give us this day our daily bread.
And forgive us our debts, as we forgive our debtors.
And lead us not into temptation, but deliver us from evil:
For thine is the kingdom, and the power, and the glory, for ever. Amen.

Matthew 6:9-13`,
  contentAm: `አባታችን ሆይ በሰማያት የምትኖር፥ ስምህ ይቀደስ።
መንግሥትህ ትምጣ።
ፈቃድህ በሰማይ እንደሆነች እንዲሁም በምድር ትሁን።
የዕለት እንጀራችንን ስጠን ዛሬ።
በደላችንንም ይቅር በለን፥ እኛም የበደሉንን ይቅር እንደምንል።
አቤቱ ወደ ፈተና አታግባን፥ ከክፉ ሁሉ አድነን እንጂ።
መንግሥት ያንተ ናትና፥ ኃይል፥ ክብር፥ ምስጋና ለዘለዓለሙ። አሜን።`,
};
const NATIVITY = {
  contentEn: `Luke 2:10-14

And the angel said unto them, Fear not: for, behold, I bring you good tidings of great joy, which shall be to all people.
For unto you is born this day in the city of David a Saviour, which is Christ the Lord.
And this shall be a sign unto you; Ye shall find the babe wrapped in swaddling clothes, lying in a manger.
And suddenly there was with the angel a multitude of the heavenly host praising God, and saying,
Glory to God in the highest, and on earth peace, good will toward men.`,
  contentAm: `ሉቃስ 2፥14

ክብር ለእግዚአብሔር በአርያም ይሁን ሰላምም በምድር ለሰውም በጎ ፈቃድ።

ሙሉውን ንባብ ከሉቃስ ወንጌል ምዕራፍ 2 ከቁጥር 8 እስከ 14 ያንብቡ።`,
};
const ANGEL = {
  contentEn: `Psalm 34:7

The angel of the LORD encampeth round about them that fear him, and delivereth them.

Read the whole story of the three young men in Daniel, chapter 3.`,
  contentAm: `መዝሙረ ዳዊት 33 (34)፥7

የእግዚአብሔር መልአክ በሚፈሩት ሰዎች ዙሪያ ይሰፍራል፥ ያድናቸውማል።

የሦስቱን ወጣቶች ታሪክ ከትንቢተ ዳንኤል ምዕራፍ 3 ያንብቡ።`,
};

const NOTE = {
  noteEn: "Times can change. Please confirm with the Sunday School office.",
  noteAm: "ሰዓቱ ሊቀየር ስለሚችል እባክዎ ከሰንበት ትምህርት ቤቱ ጽሕፈት ቤት ያረጋግጡ።",
};
const sunday = (lessonEn: string, lessonAm: string, reading: Partial<ProgramStep>): ProgramStep[] => [
  { start: "06:00", end: "09:00", titleEn: "Divine Liturgy (Kidase)", titleAm: "ቅዳሴ" },
  { start: "09:30", end: "09:45", titleEn: "Opening prayer", titleAm: "የመክፈቻ ጸሎት", ...OUR_FATHER },
  { start: "09:45", end: "10:15", titleEn: "Psalm reading and hymns", titleAm: "የመዝሙረ ዳዊት ንባብና መዝሙር", ...reading },
  { start: "10:15", end: "11:15", titleEn: "Lessons by age group", titleAm: "ትምህርት በየዕድሜ ክፍል", detailsEn: lessonEn, detailsAm: lessonAm },
  { start: "11:15", end: "11:30", titleEn: "Announcements and closing prayer", titleAm: "ማስታወቂያና የመዝጊያ ጸሎት" },
];

const PROGRAMS: { date: string; titleEn: string; titleAm: string; steps: ProgramStep[] }[] = [
  {
    date: "2026-12-13",
    titleEn: "Sunday School programme",
    titleAm: "የሰንበት መርሐ ግብር",
    steps: sunday("Topic: the Fast of the Prophets. Why did the prophets wait for the Saviour?", "ርዕስ፦ ጾመ ነቢያት። ነቢያት መድኃኒትን ለምን ጠበቁ?", PSALM_23),
  },
  {
    date: "2026-12-16",
    titleEn: "Mezmur and Zema practice",
    titleAm: "የመዝሙርና የዜማ ልምምድ",
    steps: [
      { start: "17:30", end: "17:40", titleEn: "Opening prayer", titleAm: "የመክፈቻ ጸሎት", ...OUR_FATHER },
      { start: "17:40", end: "18:40", titleEn: "Hymn practice for Genna", titleAm: "ለልደት በዓል የመዝሙር ልምምድ", detailsEn: "All choir members. Please bring your hymn book.", detailsAm: "ሁሉም መዘምራን የመዝሙር መጽሐፋቸውን ይዘው ይምጡ።" },
      { start: "18:40", end: "19:00", titleEn: "Reading and closing prayer", titleAm: "ንባብና የመዝጊያ ጸሎት", ...NATIVITY },
    ],
  },
  {
    date: "2026-12-18",
    titleEn: "Bible study and youth fellowship",
    titleAm: "የመጽሐፍ ቅዱስ ጥናትና የወጣቶች ኅብረት",
    steps: [
      { start: "17:30", end: "17:40", titleEn: "Opening prayer", titleAm: "የመክፈቻ ጸሎት", ...OUR_FATHER },
      { start: "17:40", end: "18:30", titleEn: "Bible study: Isaiah chapter 9", titleAm: "ጥናት፦ ትንቢተ ኢሳይያስ ምዕራፍ 9", detailsEn: "Read the chapter at home before you come.", detailsAm: "ከመምጣታችሁ በፊት ምዕራፉን በቤታችሁ አንብቡ።" },
      { start: "18:30", end: "19:00", titleEn: "Questions and discussion", titleAm: "ጥያቄና ውይይት" },
    ],
  },
  {
    date: "2026-12-20",
    titleEn: "Sunday School programme",
    titleAm: "የሰንበት መርሐ ግብር",
    steps: sunday("Topic: the three young men and the angel (Daniel 3), before the feast of St. Gabriel.", "ርዕስ፦ ሦስቱ ወጣቶችና መልአኩ (ዳንኤል 3)፣ ከቅዱስ ገብርኤል በዓል በፊት።", ANGEL),
  },
  {
    date: "2026-12-28",
    titleEn: "Feast of St. Gabriel (Tahsas 19)",
    titleAm: "የቅዱስ ገብርኤል በዓል (ታኅሣሥ 19)",
    steps: [
      { start: "06:00", end: "09:00", titleEn: "Feast day liturgy", titleAm: "የበዓሉ ቅዳሴ" },
      { start: "09:30", end: "10:00", titleEn: "Reading: the angel who protects", titleAm: "ንባብ፦ የሚጠብቀው መልአክ", ...ANGEL },
      { start: "10:00", end: "10:45", titleEn: "Hymns by the Sunday School choir", titleAm: "በሰንበት ትምህርት ቤት መዘምራን መዝሙር" },
    ],
  },
  {
    date: "2027-01-06",
    titleEn: "Eve of Genna, the Nativity of our Lord",
    titleAm: "የልደት በዓል ዋዜማ",
    steps: [
      { start: "18:00", end: "19:00", titleEn: "Children's Nativity reading and hymns", titleAm: "የሕፃናት የልደት ንባብና መዝሙር", ...NATIVITY },
      { start: "20:00", titleEn: "Night prayers and hymns", titleAm: "ማኅሌት", detailsEn: "The service continues through the night with the Nativity liturgy.", detailsAm: "አገልግሎቱ ሌሊቱን ቀጥሎ በልደት ቅዳሴ ይፈጸማል።" },
    ],
  },
];

/** Freely licensed covers keep their credit at the end of the post. */
function credit(src: string, am: boolean) {
  const c = GALLERY.find((g) => g.src === src)?.credit;
  if (!c) return "";
  return `<hr><p><em>${am ? "የሽፋን ሥዕል" : "Cover image"}: <a href="${c.source}">${c.author}</a>, <a href="${c.licenseUrl}">${c.license}</a></em></p>`;
}

async function main() {
  const [{ n: posts }] = await db.select({ n: count() }).from(schema.blogPost);
  if (posts > 0) console.log(`Blog already has ${posts} posts, skipping.`);
  else {
    await db.insert(schema.blogCategory).values(CATEGORIES).onConflictDoNothing();
    const cats = new Map((await db.select().from(schema.blogCategory)).map((c) => [c.slug, c.id]));
    await db.insert(schema.blogPost).values(
      POSTS.map((p) => {
        const contentEn = cleanHtml(p.en + credit(p.cover, false));
        return {
          slug: p.slug, titleEn: p.titleEn, titleAm: p.titleAm, excerptEn: p.excerptEn, excerptAm: p.excerptAm,
          contentEn, contentAm: cleanHtml(p.am + credit(p.cover, true)), coverUrl: p.cover,
          categoryId: cats.get(p.category) ?? null, tags: p.tags, status: "published" as const,
          featured: p.featured ?? false, readingMinutes: readingMinutes(contentEn), publishedAt: new Date(p.date),
        };
      }),
    );
    console.log(`Added ${POSTS.length} blog posts.`);
  }

  const [{ n: programs }] = await db.select({ n: count() }).from(schema.dayProgram);
  const upcoming = PROGRAMS.filter((p) => p.date >= addisToday(Date.now()));
  if (programs > 0) console.log(`Schedule already has ${programs} programmes, skipping.`);
  else if (upcoming.length) {
    await db.insert(schema.dayProgram).values(upcoming.map((p) => ({ ...p, ...NOTE, published: true })));
    console.log(`Added ${upcoming.length} programmes.`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
