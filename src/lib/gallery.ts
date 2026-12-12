/**
 * Photos for the home page gallery board. Our own parish photos plus freely
 * licensed photos from Wikimedia Commons (credited as their licenses require).
 */
export type GalleryPhoto = {
  id: string;
  src: string;
  w: number;
  h: number;
  en: string;
  am: string;
  credit?: { author: string; license: string; licenseUrl: string; source: string };
};

export const GALLERY: GalleryPhoto[] = [
  {
    "id": "church-gate",
    "src": "/images/church-gate.jpg",
    "w": 720,
    "h": 540,
    "en": "Our church gate on a feast day",
    "am": "የቤተ ክርስቲያናችን ደጅ በበዓል ቀን"
  },
  {
    "id": "timkat-priests-dancing",
    "src": "/images/gallery/timkat-priests-dancing.jpg",
    "w": 1000,
    "h": 563,
    "en": "Priests praise God at Timkat",
    "am": "ካህናት በጥምቀት በዓል ሲያመሰግኑ",
    "credit": {
      "author": "Jean Rebiffé",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:01_-_Priests_dancing_for_Timkat.jpg"
    }
  },
  {
    "id": "icon-mary-triptych",
    "src": "/images/art/icon-mary-triptych.jpg",
    "w": 1400,
    "h": 1156,
    "en": "Traditional Ethiopian icon of St. Mary with her Son",
    "am": "የእመቤታችንና የልጇ ጥንታዊ የኢትዮጵያ ሥዕል",
    "credit": {
      "author": "Unknown Ethiopian artist · Detroit Institute of Arts",
      "license": "Public domain",
      "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Ethiopian_-_Triptych,_Icon_of_the_Virgin_Mary_-_2002.3_-_Detroit_Institute_of_Arts.jpg"
    }
  },
  {
    "id": "timkat-tabot-procession",
    "src": "/images/gallery/timkat-tabot-procession.jpg",
    "w": 785,
    "h": 1000,
    "en": "The Tabot carried in procession",
    "am": "ታቦተ ሕጉ በዑደት ሲወጣ",
    "credit": {
      "author": "Jean Rebiffé",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:01_-_priests_carring_Tabots.jpg"
    }
  },
  {
    "id": "meskel-celebration",
    "src": "/images/meskel-celebration.jpg",
    "w": 1152,
    "h": 864,
    "en": "Clergy in gold vestments at Meskel",
    "am": "ካህናት በወርቅ አልባሳት በመስቀል በዓል"
  },
  {
    "id": "priest-bete-giyorgis",
    "src": "/images/art/priest-bete-giyorgis.jpg",
    "w": 1050,
    "h": 1400,
    "en": "A priest with his hand cross at Bete Giyorgis, Lalibela",
    "am": "ካህን በእጅ መስቀላቸው በቤተ ጊዮርጊስ፣ ላሊበላ",
    "credit": {
      "author": "Ji-Elle",
      "license": "CC BY-SA 3.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
      "source": "https://commons.wikimedia.org/wiki/File:Bete_Giyorgis-Lalibela-Pr%C3%AAtre_(2).jpg"
    }
  },
  {
    "id": "timkat-icon-of-mary",
    "src": "/images/gallery/timkat-icon-of-mary.jpg",
    "w": 1000,
    "h": 563,
    "en": "An icon of St. Mary at Timkat",
    "am": "የእመቤታችን ሥዕል በጥምቀት በዓል",
    "credit": {
      "author": "Jean Rebiffé",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Celebrating_Timkat_in_Ethiopia.jpg"
    }
  },
  {
    "id": "abune",
    "src": "/images/abune-gebre-menfes-kidus.jpg",
    "w": 516,
    "h": 720,
    "en": "Icon of Abune Gebre Menfes Kidus",
    "am": "የአቡነ ገብረ መንፈስ ቅዱስ ሥዕል"
  },
  {
    "id": "icon-george-mary",
    "src": "/images/art/icon-george-mary.jpg",
    "w": 1400,
    "h": 987,
    "en": "St. George and St. Mary, an Ethiopian diptych",
    "am": "ቅዱስ ጊዮርጊስና እመቤታችን፣ የኢትዮጵያ ባለ ሁለት ገጽ ሥዕል",
    "credit": {
      "author": "Unknown Ethiopian artist · Walters Art Museum",
      "license": "Public domain",
      "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Ethiopian_-_Diptych_Icon_with_Saint_George,_and_Mary_and_the_Infant_Christ_-_Walters_3616_-_Open.jpg"
    }
  },
  {
    "id": "timkat-women-drums",
    "src": "/images/gallery/timkat-women-drums.jpg",
    "w": 1000,
    "h": 666,
    "en": "Mothers singing with the kebero",
    "am": "እናቶች በከበሮ ሲያመሰግኑ",
    "credit": {
      "author": "Eyob Reta",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Epiphany_photo_in_Ethiopia.jpg"
    }
  },
  {
    "id": "entoto-mariam",
    "src": "/images/gallery/entoto-mariam.jpg",
    "w": 1000,
    "h": 625,
    "en": "Entoto Mariam Church",
    "am": "እንጦጦ ማርያም ቤተ ክርስቲያን",
    "credit": {
      "author": "A.Savin",
      "license": "FAL",
      "licenseUrl": "http://artlibre.org/licence/lal/en",
      "source": "https://commons.wikimedia.org/wiki/File:ET_Addis_asv2018-01_img14_Entoto.jpg"
    }
  },
  {
    "id": "fresco-mary-lalibela",
    "src": "/images/art/fresco-mary-lalibela.jpg",
    "w": 1292,
    "h": 1400,
    "en": "St. Mary and her Son, painted in Debre Sina church, Lalibela",
    "am": "እመቤታችንና ልጇ በደብረ ሲና ቤተ ክርስቲያን፣ ላሊበላ",
    "credit": {
      "author": "A. Davey",
      "license": "CC BY 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
      "source": "https://commons.wikimedia.org/wiki/File:The_Virgin_Mary_and_Jesus,_Church_of_Debre_Sina,_Lalibela,_Ethiopia_(3237181576).jpg"
    }
  },
  {
    "id": "church-facade",
    "src": "/images/church-facade.jpg",
    "w": 720,
    "h": 540,
    "en": "Debre Genet Abune Gebre Menfes Kidus",
    "am": "ደብረ ገነት አቡነ ገብረ መንፈስ ቅዱስ"
  },
  {
    "id": "timkat-crowd",
    "src": "/images/gallery/timkat-crowd.jpg",
    "w": 1000,
    "h": 563,
    "en": "The faithful gather for Timkat",
    "am": "ምእመናን ለጥምቀት በዓል ሲሰበሰቡ",
    "credit": {
      "author": "Khajitdadddy",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Ethiopian_Timket_Celebration.jpg"
    }
  },
  {
    "id": "ceiling-red",
    "src": "/images/art/ceiling-red.jpg",
    "w": 1400,
    "h": 931,
    "en": "The angels of Debre Birhan Selassie, Gondar",
    "am": "የደብረ ብርሃን ሥላሴ መላእክት፣ ጎንደር",
    "credit": {
      "author": "Katie Hunt",
      "license": "CC BY 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
      "source": "https://commons.wikimedia.org/wiki/File:Debre_Birhan_Selassie_church,_Gondar_(5495130810).jpg"
    }
  },
  {
    "id": "lideta-mariam-gate",
    "src": "/images/gallery/lideta-mariam-gate.jpg",
    "w": 1000,
    "h": 625,
    "en": "Lideta Mariam Church, Addis Ababa",
    "am": "ልደታ ማርያም ቤተ ክርስቲያን፣ አዲስ አበባ",
    "credit": {
      "author": "A.Savin",
      "license": "FAL",
      "licenseUrl": "http://artlibre.org/licence/lal/en",
      "source": "https://commons.wikimedia.org/wiki/File:ET_Addis_asv2018-01_img05_StMary_Church.jpg"
    }
  },
  {
    "id": "kidist-mariam",
    "src": "/images/kidist-mariam-icon.jpg",
    "w": 564,
    "h": 503,
    "en": "Icon of St. Mary with the Christ Child",
    "am": "የእመቤታችን ቅድስት ድንግል ማርያም ሥዕል"
  },
  {
    "id": "priest-processional-cross",
    "src": "/images/art/priest-processional-cross.jpg",
    "w": 1050,
    "h": 1400,
    "en": "A priest holding a processional cross",
    "am": "ካህን የመስቀል ሰልፍ መስቀል ይዘው",
    "credit": {
      "author": "Giustino",
      "license": "CC BY 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
      "source": "https://commons.wikimedia.org/wiki/File:Priest_with_processional_cross.jpg"
    }
  },
  {
    "id": "meskel-square",
    "src": "/images/gallery/meskel-square.jpg",
    "w": 1000,
    "h": 563,
    "en": "Meskel at Meskel Square",
    "am": "የመስቀል በዓል በመስቀል አደባባይ",
    "credit": {
      "author": "DanielGirmaTsige",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Meskel_Celebration_Addis.jpg"
    }
  },
  {
    "id": "demera-night",
    "src": "/images/gallery/demera-night.jpg",
    "w": 1000,
    "h": 750,
    "en": "The Demera awaits the Meskel fire",
    "am": "ደመራው የመስቀልን እሳት ሲጠብቅ",
    "credit": {
      "author": "Mamed077",
      "license": "CC0",
      "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en",
      "source": "https://commons.wikimedia.org/wiki/File:Meskel,_Efiopiya_bayram%C4%B1_26-Sep-2024_01.jpg"
    }
  },
  {
    "id": "icon-mary-archangels",
    "src": "/images/art/icon-mary-archangels.jpg",
    "w": 1400,
    "h": 1367,
    "en": "St. Mary and her Son with the archangels",
    "am": "እመቤታችንና ልጇ ከሊቃነ መላእክት ጋር",
    "credit": {
      "author": "Unknown Ethiopian artist · Walters Art Museum",
      "license": "Public domain",
      "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Ethiopian_-_Right_Diptych_Panel_with_Virgin_and_Child_Flanked_by_Archangels_-_Walters_363_-_Open.jpg"
    }
  }
];
