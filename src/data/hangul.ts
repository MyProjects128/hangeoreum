import type { Letter, Note } from '../shared/types'

// Hangul, grouped the way it is usually taught: consonants, vowels, then the
// compound letters and finally batchim (final consonants).

export const CONSONANTS: Letter[] = [
  { glyph: 'ㄱ', rom: 'g', name: '기역', example: '가', exampleRom: 'ga', tip: 'между «к» и «г»' },
  { glyph: 'ㄴ', rom: 'n', name: '니은', example: '나', exampleRom: 'na' },
  { glyph: 'ㄷ', rom: 'd', name: '디귿', example: '다', exampleRom: 'da', tip: 'между «т» и «д»' },
  { glyph: 'ㄹ', rom: 'r', name: '리을', example: '라', exampleRom: 'ra', tip: 'между «р» и «л»' },
  { glyph: 'ㅁ', rom: 'm', name: '미음', example: '마', exampleRom: 'ma' },
  { glyph: 'ㅂ', rom: 'b', name: '비읍', example: '바', exampleRom: 'ba', tip: 'между «п» и «б»' },
  { glyph: 'ㅅ', rom: 's', name: '시옷', example: '사', exampleRom: 'sa' },
  { glyph: 'ㅇ', rom: 'ng', name: '이응', example: '아', exampleRom: 'a', tip: 'в начале слога не читается' },
  { glyph: 'ㅈ', rom: 'j', name: '지읒', example: '자', exampleRom: 'ja', tip: 'между «ч» и «дж»' },
  { glyph: 'ㅊ', rom: 'ch', name: '치읓', example: '차', exampleRom: 'cha', tip: 'с придыханием' },
  { glyph: 'ㅋ', rom: 'k', name: '키읔', example: '카', exampleRom: 'ka', tip: 'с придыханием' },
  { glyph: 'ㅌ', rom: 't', name: '티읕', example: '타', exampleRom: 'ta', tip: 'с придыханием' },
  { glyph: 'ㅍ', rom: 'p', name: '피읖', example: '파', exampleRom: 'pa', tip: 'с придыханием' },
  { glyph: 'ㅎ', rom: 'h', name: '히읗', example: '하', exampleRom: 'ha' },
]

export const VOWELS: Letter[] = [
  { glyph: 'ㅏ', rom: 'a', name: '아', example: '아', exampleRom: 'a' },
  { glyph: 'ㅑ', rom: 'ya', name: '야', example: '야', exampleRom: 'ya' },
  { glyph: 'ㅓ', rom: 'eo', name: '어', example: '어', exampleRom: 'eo', tip: 'как «о» с широко открытым ртом' },
  { glyph: 'ㅕ', rom: 'yeo', name: '여', example: '여', exampleRom: 'yeo' },
  { glyph: 'ㅗ', rom: 'o', name: '오', example: '오', exampleRom: 'o', tip: 'губы округлены' },
  { glyph: 'ㅛ', rom: 'yo', name: '요', example: '요', exampleRom: 'yo' },
  { glyph: 'ㅜ', rom: 'u', name: '우', example: '우', exampleRom: 'u' },
  { glyph: 'ㅠ', rom: 'yu', name: '유', example: '유', exampleRom: 'yu' },
  { glyph: 'ㅡ', rom: 'eu', name: '으', example: '으', exampleRom: 'eu', tip: 'губы растянуты, звук между «ы» и «у»' },
  { glyph: 'ㅣ', rom: 'i', name: '이', example: '이', exampleRom: 'i' },
]

export const COMPOUND_VOWELS: Letter[] = [
  { glyph: 'ㅐ', rom: 'ae', name: '애', example: '개', exampleRom: 'gae' },
  { glyph: 'ㅒ', rom: 'yae', name: '얘', example: '얘', exampleRom: 'yae' },
  { glyph: 'ㅔ', rom: 'e', name: '에', example: '네', exampleRom: 'ne' },
  { glyph: 'ㅖ', rom: 'ye', name: '예', example: '예', exampleRom: 'ye' },
  { glyph: 'ㅘ', rom: 'wa', name: '와', example: '과', exampleRom: 'gwa' },
  { glyph: 'ㅙ', rom: 'wae', name: '왜', example: '왜', exampleRom: 'wae' },
  { glyph: 'ㅚ', rom: 'oe', name: '외', example: '외', exampleRom: 'oe' },
  { glyph: 'ㅝ', rom: 'wo', name: '워', example: '워', exampleRom: 'wo' },
  { glyph: 'ㅞ', rom: 'we', name: '웨', example: '웨', exampleRom: 'we' },
  { glyph: 'ㅟ', rom: 'wi', name: '위', example: '위', exampleRom: 'wi' },
  { glyph: 'ㅢ', rom: 'ui', name: '의', example: '의', exampleRom: 'ui' },
]

export const DOUBLE_CONSONANTS: Letter[] = [
  { glyph: 'ㄲ', rom: 'kk', name: '쌍기역', example: '까', exampleRom: 'kka', tip: 'напряжённо, без придыхания' },
  { glyph: 'ㄸ', rom: 'tt', name: '쌍디귿', example: '따', exampleRom: 'tta', tip: 'напряжённо, без придыхания' },
  { glyph: 'ㅃ', rom: 'pp', name: '쌍비읍', example: '빠', exampleRom: 'ppa', tip: 'напряжённо, без придыхания' },
  { glyph: 'ㅆ', rom: 'ss', name: '쌍시옷', example: '싸', exampleRom: 'ssa', tip: 'напряжённо, без придыхания' },
  { glyph: 'ㅉ', rom: 'jj', name: '쌍지읒', example: '짜', exampleRom: 'jja', tip: 'напряжённо, без придыхания' },
]

// Seven representative final sounds, each with a syllable that uses it.
export const BATCHIM: Letter[] = [
  { glyph: 'ㄱ', rom: 'k', name: '받침 ㄱ', example: '각', exampleRom: 'gak' },
  { glyph: 'ㄴ', rom: 'n', name: '받침 ㄴ', example: '간', exampleRom: 'gan' },
  { glyph: 'ㄷ', rom: 't', name: '받침 ㄷ', example: '갇', exampleRom: 'gat' },
  { glyph: 'ㄹ', rom: 'l', name: '받침 ㄹ', example: '갈', exampleRom: 'gal' },
  { glyph: 'ㅁ', rom: 'm', name: '받침 ㅁ', example: '감', exampleRom: 'gam' },
  { glyph: 'ㅂ', rom: 'p', name: '받침 ㅂ', example: '갑', exampleRom: 'gap' },
  { glyph: 'ㅇ', rom: 'ng', name: '받침 ㅇ', example: '강', exampleRom: 'gang' },
]

export const HANGUL_GROUPS = [
  { id: 'consonants', ko: '자음', ru: 'Согласные', hint: '14 букв', letters: CONSONANTS },
  { id: 'vowels', ko: '모음', ru: 'Гласные', hint: '10 букв', letters: VOWELS },
  { id: 'compound', ko: '복합 모음', ru: 'Составные гласные', hint: '11 букв', letters: COMPOUND_VOWELS },
  { id: 'double', ko: '쌍자음', ru: 'Сдвоенные согласные', hint: '5 букв', letters: DOUBLE_CONSONANTS },
  { id: 'batchim', ko: '받침', ru: 'Конечные согласные', hint: '7 звуков', letters: BATCHIM },
]

export const READING_RULES: Note[] = [
  {
    title: 'Слог — это квадрат',
    text: 'Буквы собираются в блок: согласная + гласная (+ 받침). Поэтому «хан» пишется как 한, а не как три отдельные буквы.',
  },
  {
    title: '받침 звучит как один из семи',
    text: 'На конце слога все согласные сводятся к семи звукам: ㄱ, ㄴ, ㄷ, ㄹ, ㅁ, ㅂ, ㅇ. Например, 있다 читается [읻따], 국 — [국].',
  },
  {
    title: 'Конечная согласная переезжает',
    text: 'Если следующий слог начинается с гласной, 받침 переносится: 한국어 → [한구거], 음악 → [으막].',
  },
  {
    title: 'Придыхание и напряжение',
    text: 'ㅋ ㅌ ㅍ ㅊ произносятся с выдохом, а ㄲ ㄸ ㅃ ㅆ ㅉ — напряжённо, без выдоха. На слух это важнее, чем кажется.',
  },
]

export const HANGUL_NOTES: Record<string, Note[]> = {
  u0l1: [
    {
      title: 'Слог с гласной начинается с ㅇ',
      text: 'Сам по себе ㅇ не звучит. Он нужен как место для гласной: ㅏ → 아, ㅓ → 어, ㅣ → 이.',
    },
    {
      title: 'Гласные делятся на две группы',
      text: 'Светлые ㅏ ㅗ ㅑ ㅛ и тёмные ㅓ ㅜ ㅕ ㅠ. Это пригодится позже, когда будем выбирать окончание -아요 или -어요.',
    },
  ],
  u0l2: [
    {
      title: 'Мягче, чем в русском',
      text: 'ㄱ, ㄷ, ㅂ, ㅈ между гласными звучат ближе к g, d, b, j. В начале слова — ближе к к, т, п, ч.',
    },
    {
      title: 'Имена букв',
      text: '기역, 니은, 디귿 — так корейцы диктуют слова по буквам. Достаточно узнавать их на слух.',
    },
  ],
  u0l3: [
    {
      title: 'ㅐ и ㅔ почти не различаются',
      text: 'В современном языке они звучат одинаково — как «э». Различайте по написанию: 개 (собака) и 게 (краб).',
    },
    {
      title: 'Сдвоенные — это про энергию',
      text: 'ㄲ ㄸ ㅃ ㅆ ㅉ не тянутся, а произносятся резко и напряжённо. Потренируйтесь на 까, 따, 빠, 싸, 짜.',
    },
  ],
  u0l4: [
    {
      title: 'Семь звуков 받침',
      text: 'ㄱ ㅋ ㄲ → [ㄱ], ㄷ ㅌ ㅆ ㅈ ㅊ ㅎ → [ㄷ], ㅂ ㅍ → [ㅂ]. Остальные читаются как пишутся: ㄴ, ㄹ, ㅁ, ㅇ.',
    },
    {
      title: 'Сразу читайте целыми слогами',
      text: 'Не «к + а + н», а «кан». Так быстрее появляется настоящее чтение — и не придётся переучиваться.',
    },
  ],
}
