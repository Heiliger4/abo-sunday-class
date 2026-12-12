/**
 * The Ten Commandments as taught in the Ethiopian Orthodox Tewahedo Church
 * (the tenth given as "love your neighbour", Lev 19:18 / Matt 22:39-40).
 * English from the King James Version.
 */
export type Commandment = { am: string; en: string; refAm: string; refEn: string };

export const COMMANDMENTS: Commandment[] = [
  { am: "ከእኔ በቀር ሌሎች አማልክት አይሁኑልህ።", en: "Thou shalt have no other gods before me.", refAm: "ዘፀአት 20፡3 ወይም ዘዳግም 5፡7", refEn: "Exodus 20:3 · Deuteronomy 5:7" },
  { am: "የእግዚአብሔርን የአምላክህን ስም በከንቱ አትጥራ።", en: "Thou shalt not take the name of the Lord thy God in vain.", refAm: "ዘፀአት 20፡7 ወይም ዘዳግም 5፡11", refEn: "Exodus 20:7 · Deuteronomy 5:11" },
  { am: "የሰንበትን ቀን ትቀድሰው ዘንድ አስብ።", en: "Remember the sabbath day, to keep it holy.", refAm: "ዘፀአት 20፡8-11 ወይም ዘዳግም 5፡12", refEn: "Exodus 20:8–11 · Deuteronomy 5:12" },
  { am: "አባትህንና እናትህን አክብር።", en: "Honour thy father and thy mother.", refAm: "ዘፀአት 20፡12 ወይም ዘዳግም 5፡16", refEn: "Exodus 20:12 · Deuteronomy 5:16" },
  { am: "አትግደል።", en: "Thou shalt not kill.", refAm: "ዘፀአት 20፡13 ወይም ዘዳግም 5፡17", refEn: "Exodus 20:13 · Deuteronomy 5:17" },
  { am: "አታመንዝር።", en: "Thou shalt not commit adultery.", refAm: "ዘፀአት 20፡14 ወይም ዘዳግም 5፡18", refEn: "Exodus 20:14 · Deuteronomy 5:18" },
  { am: "አትስረቅ።", en: "Thou shalt not steal.", refAm: "ዘፀአት 20፡15 ወይም ዘዳግም 5፡19", refEn: "Exodus 20:15 · Deuteronomy 5:19" },
  { am: "በባልንጀራህ ላይ በሐሰት አትመስክር።", en: "Thou shalt not bear false witness against thy neighbour.", refAm: "ዘፀአት 20፡16 ወይም ዘዳግም 5፡20", refEn: "Exodus 20:16 · Deuteronomy 5:20" },
  { am: "የባልንጀራህን ቤት አትመኝ።", en: "Thou shalt not covet thy neighbour's house.", refAm: "ዘፀአት 20፡17 ወይም ዘዳግም 5፡21", refEn: "Exodus 20:17 · Deuteronomy 5:21" },
  { am: "ባልንጀራህን እንደ ራስህ ውደድ።", en: "Thou shalt love thy neighbour as thyself.", refAm: "ዘሌዋውያን 19፡18 ወይም ማቴዎስ 22፡39-40", refEn: "Leviticus 19:18 · Matthew 22:39–40" },
];
