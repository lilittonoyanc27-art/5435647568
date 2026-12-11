import { SubtitleLine, VideoId, VideoMeta } from './types';

export const HERO_STADIUM_IMAGE =
  '/src/assets/images/hero_stadium_night_1796973691035.jpg';

export const VIDEOS: Record<VideoId, VideoMeta> = {
  video1: {
    id: 'video1',
    number: 1,
    title: 'Vídeo 1. Cristiano Ronaldo habla sobre España y Portugal.',
    shortTitle: 'España y Portugal',
    subtitle: 'Entrevista previa al duelo ibérico: historia, títulos y respeto mutuo.',
    youtubeId: 'g4yKraBjX2Q',
    youtubeUrl: 'https://www.youtube.com/watch?v=g4yKraBjX2Q',
    aspect: '16:9',
    defaultDuration: 76,
    coverImage: '/src/assets/images/card_spain_portugal_1796973692396.jpg',
    level: 'B1 · Entrevista',
    focusAreas: ['Pretérito perfecto', 'Futuro simple', 'Subjuntivo', 'Comparativos'],
  },
  video2: {
    id: 'video2',
    number: 2,
    title: 'Vídeo 2. ¿Es Cristiano Ronaldo el mejor jugador de la historia?',
    shortTitle: 'El jugador más completo',
    subtitle: 'Debate sobre el fútbol, cualidades físicas, confianza y respeto deportivo.',
    youtubeId: 'vGe8x0JcdwA',
    youtubeUrl: 'https://www.youtube.com/shorts/vGe8x0JcdwA',
    aspect: '9:16',
    defaultDuration: 42,
    coverImage: '/src/assets/images/card_vertical_champion_1796973692291.jpg',
    level: 'B1–B2 · Formato vertical',
    focusAreas: ['Superlativo relativo', 'Objeto directo', 'Expresiones de opinión'],
  },
};

export const VIDEO_1_SUBTITLES: SubtitleLine[] = [
  {
    id: 'v1-01',
    startTime: 0,
    endTime: 4,
    spanish: 'Bueno, tú sabes muy bien que tengo una especial afección por España.',
    armenian: 'Դե, դու շատ լավ գիտես, որ ես առանձնահատուկ համակրանք ունեմ Իսպանիայի նկատմամբ։',
  },
  {
    id: 'v1-02',
    startTime: 4,
    endTime: 6,
    spanish: 'Mi familia española prácticamente tiene una casa.',
    armenian: 'Իմ իսպանական ընտանիքը փաստորեն տուն ունի։',
  },
  {
    id: 'v1-03',
    startTime: 6,
    endTime: 9,
    spanish: 'Allí tengo negocios, tengo todo.',
    armenian: 'Այնտեղ ես բիզնես ունեմ, ամեն ինչ ունեմ։',
  },
  {
    id: 'v1-04',
    startTime: 9,
    endTime: 13,
    spanish: 'Mis mejores amigos son españoles. Algunos de ellos, digo,',
    armenian: 'Իմ լավագույն ընկերներն իսպանացիներ են։ Նրանցից ոմանք, նկատի ունեմ,',
  },
  {
    id: 'v1-05',
    startTime: 13,
    endTime: 17,
    spanish: 'Me dicen que España no está allí.',
    armenian: 'Ինձ ասում են, որ Իսպանիան այնտեղ չէ։',
    isDoubtfulASR: true,
    asrNoteArmenian:
      'Հավանական ավտոմատ ճանաչման (ASR) անճշտություն։ Կարող եք խմբագրել նախադասությունը կամ ժամանակը խմբագրիչի միջոցով։',
  },
  {
    id: 'v1-06',
    startTime: 17,
    endTime: 20,
    spanish: 'Mira, España siempre es un candidato para ganar nada.',
    armenian: 'Տես, Իսպանիան միշտ հաղթելու հավակնորդ է։',
    isDoubtfulASR: true,
    asrNoteArmenian:
      'Ավտոմատ ճանաչման (ASR) հնարավոր սխալ․ «ganar nada»-ի փոխարեն բնօրինակում հավանաբար ասվել է «ganar todo» կամ «ganar algo»։',
  },
  {
    id: 'v1-07',
    startTime: 20,
    endTime: 24,
    spanish: 'Copas Mundiales, Ecopas, Liga Confederacional.',
    armenian: 'Աշխարհի գավաթներ, եվրոպական գավաթներ, համադաշնությունների լիգա։',
    isDoubtfulASR: true,
    asrNoteArmenian:
      'Ավտոմատ ճանաչման (ASR) հնարավոր սխալ․ «Ecopas» → «Eurocopas», «Liga Confederacional» → «Copa Confederaciones / Liga de Naciones»։',
  },
  {
    id: 'v1-08',
    startTime: 24,
    endTime: 28,
    spanish: 'Sabemos que mañana ya han ganado esta competición.',
    armenian: 'Մենք գիտենք, որ նրանք արդեն հաղթել են այս մրցաշարում։',
    isDoubtfulASR: true,
    asrNoteArmenian:
      'Հավանական ավտոմատ ճանաչման (ASR) անճշտություն․ «mañana» բառը կարող է լինել բանավոր խոսքի սխալ ճանաչում։',
  },
  {
    id: 'v1-09',
    startTime: 28,
    endTime: 31,
    spanish: 'España es teóricamente el favorito porque',
    armenian: 'Տեսականորեն Իսպանիան ֆավորիտն է, որովհետև',
  },
  {
    id: 'v1-10',
    startTime: 31,
    endTime: 35,
    spanish: 'Ya han ganado y tienen más títulos que Portugal.',
    armenian: 'Նրանք արդեն հաղթել են և ավելի շատ տիտղոսներ ունեն, քան Պորտուգալիան։',
  },
  {
    id: 'v1-11',
    startTime: 35,
    endTime: 37,
    spanish: 'Pero es una competición diferente.',
    armenian: 'Բայց սա այլ մրցաշար է։',
  },
  {
    id: 'v1-12',
    startTime: 37,
    endTime: 39,
    spanish: 'Hay diferentes jugadores, hay cansado, hay heridas,',
    armenian: 'Կան տարբեր խաղացողներ, կա հոգնածություն, կան վնասվածքներ։',
    isDoubtfulASR: true,
    asrNoteArmenian:
      'Բանավոր խոսքի կամ ASR առանձնահատկություն․ գրական իսպաներենում կիրառվում է «hay cansancio, hay lesiones»։',
  },
  {
    id: 'v1-13',
    startTime: 39,
    endTime: 43,
    spanish: 'La atmósfera, el calor. Mañana será bueno,',
    armenian: 'Մթնոլորտը, շոգը։ Վաղը լավ կլինի,',
  },
  {
    id: 'v1-14',
    startTime: 43,
    endTime: 46,
    spanish: 'Será con aire acondicionado.',
    armenian: 'Օդորակիչ կլինի։',
    isDoubtfulASR: true,
    asrNoteArmenian:
      'Կարող է լինել ASR ճանաչման կամ խոսակցական արտահայտության տարբերակ․ ցանկության դեպքում կարող եք խմբագրել։',
  },
  {
    id: 'v1-15',
    startTime: 46,
    endTime: 49,
    spanish: 'Es un buen partido para jugar. Me encanta jugar contra España',
    armenian: 'Սա լավ հանդիպում է խաղալու համար։ Ես շատ եմ սիրում խաղալ Իսպանիայի դեմ,',
  },
  {
    id: 'v1-16',
    startTime: 49,
    endTime: 52,
    spanish: 'Porque mi récord contra España es bueno, bueno.',
    armenian: 'Որովհետև Իսպանիայի դեմ իմ արդյունքները շատ լավ են։',
  },
  {
    id: 'v1-17',
    startTime: 52,
    endTime: 54,
    spanish: 'He jugado alrededor de 10 o 11 veces contra España',
    armenian: 'Ես մոտավորապես 10 կամ 11 անգամ խաղացել եմ Իսպանիայի դեմ,',
  },
  {
    id: 'v1-18',
    startTime: 54,
    endTime: 57,
    spanish: 'Y es muy balanceado. Mañana será lo mismo.',
    armenian: 'Եվ ուժերը բավականին հավասար են։ Վաղը նույնը կլինի։',
  },
  {
    id: 'v1-19',
    startTime: 57,
    endTime: 59,
    spanish: '¿Quién lo hará?',
    armenian: 'Ո՞վ դա կանի։',
  },
  {
    id: 'v1-20',
    startTime: 59,
    endTime: 62,
    spanish: 'Quien haga los mejores pasos en el partido ganará.',
    armenian: 'Նա, ով խաղի ընթացքում ավելի ճիշտ քայլեր կանի, կհաղթի։',
  },
  {
    id: 'v1-21',
    startTime: 62,
    endTime: 66,
    spanish: 'Espero que sea Portugal. Creo que con esa sensación',
    armenian: 'Հուսով եմ, որ դա Պորտուգալիան կլինի։ Կարծում եմ՝ այդ զգացողությամբ,',
  },
  {
    id: 'v1-22',
    startTime: 66,
    endTime: 70,
    spanish: 'Que vamos a ganar,',
    armenian: 'Որ մենք հաղթելու ենք,',
  },
  {
    id: 'v1-23',
    startTime: 70,
    endTime: 76,
    spanish: 'Esperamos a ver mañana.',
    armenian: 'Կսպասենք և վաղը կտեսնենք։',
  },
];

export const VIDEO_2_SUBTITLES: SubtitleLine[] = [
  {
    id: 'v2-01',
    startTime: 0,
    endTime: 4,
    spanish: 'Yo creo que soy el jugador más completo que existió, en mi opinión.',
    armenian: 'Իմ կարծիքով՝ ես երբևէ եղած ամենաբազմակողմանի ֆուտբոլիստն եմ։',
  },
  {
    id: 'v2-02',
    startTime: 4,
    endTime: 7,
    spanish: 'Una cosa son gustos, yo creo que soy yo.',
    armenian: 'Ճաշակը մի բան է, բայց ես կարծում եմ, որ դա ես եմ։',
  },
  {
    id: 'v2-03',
    startTime: 7,
    endTime: 15,
    spanish:
      'Yo hago todo en el fútbol, juego bien de cabeza, tiro bien faltas, tiro bien de pie izquierdo,',
    armenian:
      'Ես ֆուտբոլում ամեն ինչ անում եմ, լավ եմ խաղում գլխով, լավ եմ իրացնում տուգանային հարվածները, լավ եմ հարվածում ձախ ոտքով։',
  },
  {
    id: 'v2-04',
    startTime: 15,
    endTime: 18,
    spanish: 'Soy rápido, soy fuerte, salto, sabes.',
    armenian: 'Ես արագ եմ, ուժեղ եմ, բարձր եմ ցատկում, գիտես։',
  },
  {
    id: 'v2-05',
    startTime: 18,
    endTime: 23,
    spanish:
      'O sea, una cosa son gustos, decir esto, esto, esto, le gusta más Messi o Pelé o Maradona,',
    armenian:
      'Այսինքն՝ ճաշակը մի բան է։ Ինչ-որ մեկին կարող է ավելի շատ դուր գալ Մեսսին, Պելեն կամ Մարադոնան։',
  },
  {
    id: 'v2-06',
    startTime: 23,
    endTime: 29,
    spanish:
      'Yo entiendo eso y lo respeto, pero decir que Cristiano no es completo es mentira,',
    armenian:
      'Ես դա հասկանում և հարգում եմ, բայց ասել, որ Կրիշտիանուն բազմակողմանի ֆուտբոլիստ չէ, սուտ է։',
  },
  {
    id: 'v2-07',
    startTime: 29,
    endTime: 30,
    spanish: 'Soy el más completo.',
    armenian: 'Ես ամենաբազմակողմանի ֆուտբոլիստն եմ։',
  },
  {
    id: 'v2-08',
    startTime: 30,
    endTime: 32,
    spanish: '¿Eres el mejor jugador de la historia?',
    armenian: 'Դու պատմության լավագույն ֆուտբոլի՞ստն ես։',
  },
  {
    id: 'v2-09',
    startTime: 32,
    endTime: 42,
    spanish:
      'Yo creo que sí, sinceramente, yo no vi a nadie mejor que yo, pero te digo de corazón.',
    armenian:
      'Կարծում եմ՝ այո։ Անկեղծ ասած՝ ես ինձնից ավելի լավ ֆուտբոլիստ չեմ տեսել, և դա քեզ ի սրտե եմ ասում։',
  },
];

export const DEFAULT_SUBTITLES_BY_VIDEO: Record<VideoId, SubtitleLine[]> = {
  video1: VIDEO_1_SUBTITLES,
  video2: VIDEO_2_SUBTITLES,
};

export function normalizeSubtitleEndTimes(
  lines: SubtitleLine[],
  videoDuration: number
): SubtitleLine[] {
  const sorted = [...lines].sort((a, b) => a.startTime - b.startTime);
  return sorted.map((line, index) => {
    const next = sorted[index + 1];
    const computedEnd = next
      ? Math.max(line.startTime + 0.5, next.startTime)
      : Math.max(line.startTime + 2, videoDuration || line.endTime);
    return {
      ...line,
      endTime: computedEnd,
    };
  });
}
