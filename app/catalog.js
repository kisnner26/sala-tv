const films = [
  {
    "id": 34,
    "title": "tizoc",
    "year": "1957",
    "minutes": 108,
    "url": "https://archive.org/download/tizoc-pelicula-remasterizada-en-hd.-pedro-infante-maria-felix/Tizoc%20Pelicula%20Remasterizada%20En%20HD.%20Pedro%20Infante%2C%20Maria%20Felix.mp4"
  },
  {
    "id": 26,
    "title": "el espíritu de la colmena",
    "year": "1973",
    "minutes": 98,
    "url": "https://archive.org/download/the-spirit-of-the-beehive-1973/The%20Spirit%20of%20the%20Beehive%20%281973%29.mp4"
  },
  {
    "id": 50,
    "title": "la otra –",
    "year": "1946",
    "minutes": 98,
    "url": "https://archive.org/download/la-otra-1946-hd/La%20Otra%20-%20%281946%29%20-%20HD.ia.mp4"
  },
  {
    "id": 97,
    "title": "romance musical",
    "year": "1947",
    "minutes": 89,
    "url": "https://archive.org/download/romance-musical-1947/Romance%20musical%20%281947%29.ia.mp4"
  },
  {
    "id": 49,
    "title": "santa claus",
    "year": "1959",
    "minutes": 95,
    "url": "https://archive.org/download/y-2-mate.is-santa-claus-1959-pelicula-completa-espanol-jr-2-j-2-h-7f-gd-y-480p-1638504949281/Y2Mate.is%20-%20Santa%20Claus%201959%20Pelicula%20Completa%20Espa%C3%B1ol-Jr2J2H7fGdY-480p-1638504949281.ia.mp4"
  },
  {
    "id": 58,
    "title": "viento negro",
    "year": "1965",
    "minutes": 106,
    "url": "https://archive.org/download/y-2-mate.is-viento-negro-1965-pelicula-completa-hd-ry-gcr-5-is-ly-720p-1639619097354/Y2Mate.is%20-%20Viento%20Negro%20%281965%29%20%20Pel%C3%ADcula%20completa%20HD-ryGcr5_IsLY-720p-1639619097354.mp4"
  },
  {
    "id": 85,
    "title": "que dios me perdone",
    "year": "1948",
    "minutes": 90,
    "url": "https://archive.org/download/que-dios-me-perdone-1948/Que%20Dios%20me%20perdone%20-%20%281948%29.ia.mp4"
  },
  {
    "id": 91,
    "title": "nobleza ranchera",
    "year": "1977",
    "minutes": 86,
    "url": "https://archive.org/download/y-2-mate.is-nobleza-ranchera-1977-pelicula-mexicana-u-bg-1ye-qdri-8-720p-1650422060856/Y2Mate.is%20-%20Nobleza%20Ranchera%20%281977%29%20Pel%C3%ADcula%20Mexicana-uBG1yeQDRI8-720p-1650422060856.mp4"
  },
  {
    "id": 170,
    "title": "el misterio de la puerta del sol",
    "year": 1930,
    "minutes": 71,
    "url": "https://archive.org/download/el-misterio-de-la-puerta-del-sol_1930/el-misterio-de-la-puerta-del-sol_1930.ia.mp4"
  },
  {
    "id": 8,
    "title": "la ley del monte",
    "year": "1976",
    "minutes": 117,
    "url": "https://archive.org/download/videoplayback_20211216_2303/videoplayback.mp4"
  },
  {
    "id": 10,
    "title": "el tahur",
    "year": "1979",
    "minutes": 118,
    "url": "https://archive.org/download/2954-el-tahur-1979-dvdrip-lat-mx-v.mkv/2954-El_Tahur_%281979%29_DVDRip_Lat_mx_v.mkv.mp4"
  },
  {
    "id": 13,
    "title": "entre monjas anda el diablo",
    "year": "1973",
    "minutes": 93,
    "url": "https://archive.org/download/y-2-mate.is-pelicula-entre-monjas-anda-el-diablo-hf-8e-py-apymc-480p-1639444135763/Y2Mate.is%20-%20Pel%C3%ADcula%20entre%20monjas%20anda%20el%20diablo-Hf8ePyAPymc-480p-1639444135763.ia.mp4"
  },
  {
    "id": 14,
    "title": "dios los cría",
    "year": "1977",
    "minutes": 90,
    "url": "https://archive.org/download/y-2-mate.is-dios-los-cri-a-vicente-ferna-ndez-2un-nusz-24-qy-480p-1639113956059/Y2Mate.is%20-%20%F0%9F%8E%AC%20DIOS%20LOS%20CR%C3%8DA%20%20%20%E2%AD%90%EF%B8%8F%20VICENTE%20FERN%C3%81NDEZ%20%E2%AD%90%EF%B8%8F-2unNusz24QY-480p-1639113956059.ia.mp4"
  },
  {
    "id": 15,
    "title": "golpe de estadio",
    "year": 1998,
    "minutes": 100,
    "url": "https://archive.org/download/GolpeDeEstadio/Golpe%20De%20Estadio.mp4"
  },
  {
    "id": 17,
    "title": "el arracadas",
    "year": "1978",
    "minutes": 109,
    "url": "https://archive.org/download/el-arracadas/el%20arracadas.mp4"
  },
  {
    "id": 19,
    "title": "el diablo, el santo y el tonto",
    "year": "1987",
    "minutes": 94,
    "url": "https://archive.org/download/el-diablo-el-santo-y-el-tonto-1987-widescreen-version/El%20Diablo%2C%20El%20Santo%20Y%20El%20Tonto%281987%29%20WIDESCREEN%20VERSION.mp4"
  },
  {
    "id": 20,
    "title": "fantoche",
    "year": "1977",
    "minutes": 91,
    "url": "https://archive.org/download/y-2-mate.is-pelicula-fantoche-con-joaquin-cordero-y-lilia-michel.-cine-mexicano-/Y2Mate.is%20-%20Pel%C3%ADcula%20Fantoche%20con%20Joaqu%C3%ADn%20Cordero%20y%20Lilia%20Michel.%20%20Cine%20Mexicano-bwwGbFK0TlE-720p-1629775979953%20%281%29.mp4"
  },
  {
    "id": 23,
    "title": "tacos al carbón",
    "year": "1972",
    "minutes": 98,
    "url": "https://archive.org/download/2953-tacos-al-carbon-1972-dvdrip-lat-v.mkv/2953-Tacos_Al_Carbon_%281972%29_DVDRip_Lat_v.mkv.mp4"
  },
  {
    "id": 30,
    "title": "jalisco nunca pierde",
    "year": "1974",
    "minutes": 90,
    "url": "https://archive.org/download/2952-jalisco-nunca-pierde-1974-dvdrip-lat-mx-v.mkv/2952-Jalisco_Nunca_Pierde_%281974%29_DVDRip_Lat_mx_v.mkv.mp4"
  },
  {
    "id": 40,
    "title": "la jungla de asfalto",
    "year": 1950,
    "minutes": 108,
    "url": "https://archive.org/download/lajungladeasfalto/La%20jungla%20de%20asfalto.mp4"
  },
  {
    "id": 44,
    "title": "el cuatrero",
    "year": "1989",
    "minutes": 88,
    "url": "https://archive.org/download/el-cuatrero/El%20Cuatrero.mp4"
  },
  {
    "id": 48,
    "title": "caminos de michoacan",
    "year": "1979",
    "minutes": 97,
    "url": "https://archive.org/download/y-2-mate.is-caminos-de-michoacan-pelicula-completa-1979-0v-zp-2i-sum-j-0-720p-1639973551399/Y2Mate.is%20-%20CAMINOS%20DE%20MICHOACAN%20PELICULA%20COMPLETA%281979%29-0vZP2iSumJ0-720p-1639973551399.mp4"
  },
  {
    "id": 53,
    "title": "ciclón",
    "year": "1978",
    "minutes": 119,
    "url": "https://archive.org/download/ciclo-n/CICL%C3%93N.ia.mp4"
  },
  {
    "id": 59,
    "title": "los hermanos del hierro",
    "year": "1961",
    "minutes": 97,
    "url": "https://archive.org/download/y-2-mate.is-los-hermanos-del-hierro-1961-pelicula-completa-hd-fj-2d-kr-nendo-720p-1639619224325/Y2Mate.is%20-%20Los%20Hermanos%20del%20Hierro%20%281961%29%20%20Pel%C3%ADcula%20completa%20HD-fj2dKrNENdo-720p-1639619224325.mp4"
  },
  {
    "id": 60,
    "title": "el hijo pródigo",
    "year": "1969",
    "minutes": 104,
    "url": "https://archive.org/download/y-2-mate.is-el-hijo-prodigo-1968-y-m-kvgra-ygu-720p-1642235441190/Y2Mate.is%20-%20El%20Hijo%20Pr%C3%B3digo%20%281968%29-y_mKvgraYGU-720p-1642235441190.mp4"
  },
  {
    "id": 66,
    "title": "los dos rivales",
    "year": "1966",
    "minutes": 83,
    "url": "https://archive.org/download/y-2-mate.is-antonio-aguilar-los-dos-rivales-pelicula-completa-en-hd-ra-40wbme-sa/Y2Mate.is%20-%20Antonio%20Aguilar%20Los%20Dos%20Rivales%20-%20Pel%C3%ADcula%20Completa%20en%20HD-ra40wbmeSas-1080p-1628386621221.ia.mp4"
  },
  {
    "id": 67,
    "title": "pero sigo siendo el rey",
    "year": "1988",
    "minutes": 106,
    "url": "https://archive.org/download/y-2-mate.is-pero-sigo-siendo-el-rey-1988-hd-la-vida-del-cantautor-mexicano-jose-/Y2Mate.is%20-%20Pero%20Sigo%20Siendo%20El%20Rey%C2%A0%20%281988%29%20HD%20La%20vida%20del%20cantautor%20mexicano%20Jos%C3%A9%20Alfredo%20Jim%C3%A9nez.-llqVLOekMcg-720p-1629307640804.mp4"
  },
  {
    "id": 68,
    "title": "¡mátenme porque me muero!",
    "year": "1991",
    "minutes": 93,
    "url": "https://archive.org/download/y-2-mate.is-matenme-porque-me-muero-1991-h-gp-26-twwj-20-720p-1642220384136/Y2Mate.is%20-%20M%C3%A1tenme%20Porque%20Me%20Muero%20%281991%29-hGp26TWWJ20-720p-1642220384136.mp4"
  },
  {
    "id": 75,
    "title": "me caíste del cielo",
    "year": "1975",
    "minutes": 87,
    "url": "https://archive.org/download/y-2-mate.is-me-caiste-del-cielo-1975-pelicula-completa-hd-ujvz-w-f-baw-720p-1628546979601/Y2Mate.is%20-%20Me%20Ca%C3%ADste%20del%20Cielo%20%281975%29-%20Pel%C3%ADcula%20completa%20HD-UJVzW_f_baw-720p-1628546979601.mp4"
  },
  {
    "id": 81,
    "title": "rosario",
    "year": "1971",
    "minutes": 111,
    "url": "https://archive.org/download/y-2-mate.is-rosario-pelicula-completa-q-ce-7-ps-dxqm-1080p-1628223476441/Y2Mate.is%20-%20Rosario%20-%20pel%C3%ADcula%20completa-qCe7-psDXQM-1080p-1628223476441.ia.mp4"
  },
  {
    "id": 83,
    "title": "la doncella de piedra",
    "year": "1956",
    "minutes": 96,
    "url": "https://archive.org/download/pelicula-restaurada-la-doncella-de-piedra-1955-elsa-aguirre-victor-manuel-mendoza-flor-silvestre.-1/Pel%C3%ADcula%28Restaurada%29%2CLa%20doncella%20de%20piedra%201955%2C%20Elsa%20Aguirre%2C%20V%C3%ADctor%20Manuel%20Mendoza%2CFlor%20Silvestre.%20%281%29.mp4"
  },
  {
    "id": 88,
    "title": "bromas s. a.",
    "year": "1967",
    "minutes": 102,
    "url": "https://archive.org/download/y-2-mate.is-bromas-s.-a.-1967-bopav-ajslfw-720p-1641879199146-1/Y2Mate.is%20-%20Bromas%20S.A.%20%20%281967%20%29-bopavAJSlfw-720p-1641879199146%20%281%29.mp4"
  },
  {
    "id": 89,
    "title": "el esqueleto de la señora morales –",
    "year": "1960",
    "minutes": 84,
    "url": "https://archive.org/download/el-esqueleto-de-la-senora-morales-1960/El%20esqueleto%20de%20la%20se%C3%B1ora%20Morales%20-%20%281960%29.mp4"
  },
  {
    "id": 92,
    "title": "los chicos de la guerra",
    "year": "1984",
    "minutes": 99,
    "url": "https://archive.org/download/los-chicos-de-la-guerra-1984-1080p/Los%20Chicos%20de%20la%20Guerra%20%281984%29%20%5B1080p%5D.mp4"
  },
  {
    "id": 93,
    "title": "la edad del sol",
    "year": "1999",
    "minutes": 86,
    "url": "https://archive.org/download/la-edad-del-sol-1999-1080p/La%20edad%20del%20sol%20%281999%29%20%5B1080p%5D.ia.mp4"
  },
  {
    "id": 95,
    "title": "la cumparsita",
    "year": "1947",
    "minutes": 74,
    "url": "https://archive.org/download/la-cumparsita-1947/La%20cumparsita%20%281947%29%20mejorado.mp4"
  },
  {
    "id": 96,
    "title": "espaldas mojadas",
    "year": "1955",
    "minutes": 112,
    "url": "https://archive.org/download/espaldas-mojadas-1955-pelicula-completa-hd/Espaldas%20Mojadas%20%281955%29%20_%20Pel%C3%ADcula%20completa%20HD.ia.mp4"
  },
  {
    "id": 103,
    "title": "el gran robo",
    "year": "1968",
    "minutes": 106,
    "url": "https://archive.org/download/el-gran-robo-1968-1080p/El%20gran%20robo%20%281968%29%20%5B1080p%5D.ia.mp4"
  },
  {
    "id": 105,
    "title": "que noche de casamiento",
    "year": "1969",
    "minutes": 79,
    "url": "https://archive.org/download/que-noche-de-casamiento-1969/Que%20noche%20de%20casamiento%20%281969%29.ia.mp4"
  },
  {
    "id": 106,
    "title": "juan colorado",
    "year": "1966",
    "minutes": 86,
    "url": "https://archive.org/download/juan-colorado-1966/Juan%20Colorado%281966%29.mp4"
  },
  {
    "id": 109,
    "title": "mi cielo de andalucia",
    "year": "1942",
    "minutes": 69,
    "url": "https://archive.org/download/mi-cielo-de-andalucia-1942/Mi%20cielo%20de%20Andalucia%20%281942%29.mp4"
  },
  {
    "id": 112,
    "title": "kermesse",
    "year": "1959",
    "minutes": 81,
    "url": "https://archive.org/download/kermesse_202108/KERMESSE.ia.mp4"
  },
  {
    "id": 113,
    "title": "el viento se llevó lo que",
    "year": "1999",
    "minutes": 80,
    "url": "https://archive.org/download/el-viento-se-llevo-lo-que-1999-1080p/El%20viento%20se%20llev%C3%B3%20lo%20que%20%281999%29%20%5B1080p%5D.ia.mp4"
  },
  {
    "id": 117,
    "title": "gitano",
    "year": "1970",
    "minutes": 89,
    "url": "https://archive.org/download/gitano-1970-480p/01.%20Gitano%20%281970%29%20%5B1080p%5D.ia.mp4"
  },
  {
    "id": 120,
    "title": "abuso de confianza",
    "year": "1950",
    "minutes": 72,
    "url": "https://archive.org/download/abuso-de-confianza-1950/Abuso%20de%20confianza%20%281950%29.ia.mp4"
  },
  {
    "id": 121,
    "title": "eva perón",
    "year": "1996",
    "minutes": 115,
    "url": "https://archive.org/download/eva-peron-1996-1080p/Eva%20Per%C3%B3n%20%281996%29%20%5B1080p%5D.ia.mp4"
  },
  {
    "id": 123,
    "title": "fuiste mía un verano",
    "year": "1969",
    "minutes": 71,
    "url": "https://archive.org/download/fuiste-mia-un-verano-1969-1080p/Fuiste%20m%C3%ADa%20un%20verano%20%281969%29%20%5B1080p%5D.ia.mp4"
  },
  {
    "id": 124,
    "title": "ángel, la diva y yo",
    "year": "1999",
    "minutes": 87,
    "url": "https://archive.org/download/angel-la-diva-y-yo-1999-1080p/%C3%81ngel%2C%20la%20diva%20y%20yo%20%281999%29%20%5B1080p%5D.mp4"
  },
  {
    "id": 125,
    "title": "una mascara para ana",
    "year": "1966",
    "minutes": 78,
    "url": "https://archive.org/download/una-mascara-para-ana-1966/Una%20mascara%20para%20Ana%20%281966%29.mp4"
  },
  {
    "id": 126,
    "title": "el mar de lucas",
    "year": "1999",
    "minutes": 85,
    "url": "https://archive.org/download/el-mar-de-lucas-2000-1080p/El%20mar%20de%20Lucas%20%282000%29%20%5B1080p%5D.ia.mp4"
  },
  {
    "id": 129,
    "title": "esperanza",
    "year": "1949",
    "minutes": 101,
    "url": "https://archive.org/download/esperanza-1949/Esperanza%20%281949%29.mp4"
  },
  {
    "id": 130,
    "title": "la boda",
    "year": "1964",
    "minutes": 86,
    "url": "https://archive.org/download/la-boda-1964/La%20boda%20%281964%29.MP4"
  },
  {
    "id": 133,
    "title": "fantasmas en la patagonia",
    "year": "1997",
    "minutes": 79,
    "url": "https://archive.org/download/fantasmas-en-la-patagonia-1997-1080p/Fantasmas%20en%20la%20Patagonia%20%281997%29%20%5B1080p%5D.mp4"
  },
  {
    "id": 135,
    "title": "sus ojos se cerraron",
    "year": "1998",
    "minutes": 81,
    "url": "https://archive.org/download/sus-ojos-se-cerraron-1998-1080p/Sus%20ojos%20se%20cerraron%20%281998%29%20%5B1080p%5D.mp4"
  },
  {
    "id": 137,
    "title": "tango, no me dejes nunca",
    "year": "1998",
    "minutes": 107,
    "url": "https://archive.org/download/tango-no-me-dejes-nunca-1998-1080p/Tango%2C%20no%20me%20dejes%20nunca%20%281998%29%20%5B1080p%5D.mp4"
  },
  {
    "id": 138,
    "title": "simplemente una rosa",
    "year": "1971",
    "minutes": 86,
    "url": "https://archive.org/download/simplemente-una-rosa-1971-1080p/Simplemente%20una%20rosa%20%281971%29%20%5B1080p%5D.ia.mp4"
  },
  {
    "id": 139,
    "title": "el hijo del barrio",
    "year": "1940",
    "minutes": 82,
    "url": "https://archive.org/download/el-hijo-del-barrio-1940/El%20hijo%20del%20barrio%20%281940%29.mp4"
  },
  {
    "id": 141,
    "title": "la importancia de ser ladron",
    "year": "1944",
    "minutes": 81,
    "url": "https://archive.org/download/la-importancia-de-ser-ladron-1944/La%20importancia%20de%20ser%20ladron%20%281944%29.mp4"
  },
  {
    "id": 142,
    "title": "el heroico bonifacio",
    "year": "1951",
    "minutes": 68,
    "url": "https://archive.org/download/el-heroico-bonifacio-1951/El%20heroico%20Bonifacio%20%281951%29.mp4"
  },
  {
    "id": 149,
    "title": "besos en la frente",
    "year": "1996",
    "minutes": 91,
    "url": "https://archive.org/download/besos-en-la-frente-1996-1080p/Besos%20en%20la%20frente%20%281996%29%20%5B1080p%5D.ia.mp4"
  },
  {
    "id": 151,
    "title": "volver a la vida",
    "year": "1951",
    "minutes": 79,
    "url": "https://archive.org/download/volver-a-la-vida-1951/Volver%20a%20la%20vida%20%281951%29.mp4"
  },
  {
    "id": 153,
    "title": "los extraterrestres",
    "year": "1983",
    "minutes": 76,
    "url": "https://archive.org/download/los-extraterrestres-1983-1080p/Los%20Extraterrestres%20%281983%29%20%5B1080p%5D.mp4"
  },
  {
    "id": 158,
    "title": "canuto cañete y los 40 ladrones",
    "year": "1964",
    "minutes": 76,
    "url": "https://archive.org/download/canuto-canete-y-los-40-ladrones-1964-1080p/Canuto%20Ca%C3%B1ete%20y%20los%2040%20Ladrones%20%281964%29%20%5B1080p%5D.ia.mp4"
  },
  {
    "id": 168,
    "title": "novio, marido y amante",
    "year": "1948",
    "minutes": 74,
    "url": "https://archive.org/download/novio-marido-y-amante-1948/Novio%2C%20marido%20y%20amante%20%281948%29.ia.mp4"
  },
  {
    "id": 174,
    "title": "mas pobre que una laucha",
    "year": "1955",
    "minutes": 93,
    "url": "https://archive.org/download/mas-pobre-que-una-laucha-1955/Mas%20pobre%20que%20una%20laucha%20%281955%29.mp4"
  },
  {
    "id": 178,
    "title": "el cabo rivero",
    "year": "1938",
    "minutes": 76,
    "url": "https://archive.org/download/el-cabo-rivero-1938/El%20cabo%20Rivero%20%281938%29.mp4"
  },
  {
    "id": 179,
    "title": "busco un marido para mi mujer",
    "year": "1938",
    "minutes": 66,
    "url": "https://archive.org/download/busco-un-marido-para-mi-mujer-1938/Busco%20un%20marido%20para%20mi%20mujer%20%281938%29.mp4"
  },
  {
    "id": 184,
    "title": "pajaros sin nido",
    "year": "1940",
    "minutes": 68,
    "url": "https://archive.org/download/pajaros-sin-nido-1940/Pajaros%20sin%20nido%20%281940%29.ia.mp4"
  },
  {
    "id": 188,
    "title": "son cartas de amor",
    "year": "1943",
    "minutes": 94,
    "url": "https://archive.org/download/son-cartas-de-amor-1943/Son%20cartas%20de%20amor%20%281943%29.mp4"
  },
  {
    "id": 189,
    "title": "una atrevida aventurita",
    "year": "1948",
    "minutes": 79,
    "url": "https://archive.org/download/una-atrevida-aventurita-1948/Una%20atrevida%20aventurita%20%281948%29.mp4"
  },
  {
    "id": 192,
    "title": "un tipo de sangre",
    "year": "1960",
    "minutes": 79,
    "url": "https://archive.org/download/un-tipo-de-sangre-1960/Un%20tipo%20de%20sangre%20%281960%29.mp4"
  },
  {
    "id": 193,
    "title": "luna park",
    "year": "1960",
    "minutes": 81,
    "url": "https://archive.org/download/luna-park-1960/Luna%20Park%20%281960%29.ia.mp4"
  }
]
