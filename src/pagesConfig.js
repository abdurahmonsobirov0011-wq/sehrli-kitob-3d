/**
 * Yagona sahifalar konfiguratsiyasi (1–12-sahifalar).
 *
 * Barcha 12 sahifa bitta umumiy shablon (`SHARED_STAGE_CONFIG`) va
 * bitta komponent (`createHdAsciiVideoStage`) asosida quriladi.
 * Har bir sahifa faqat o'zining unikal media fayli, nomi va `loop` holati bilan farq qiladi.
 */
export const SHARED_STAGE_CONFIG = Object.freeze({
  planeHeight: 5.05,
  targetY: 2.75,
  cropBottomUv: 0.055,
  defaultVolume: 0.85,
  cameraPreset: 'asciiFrame',
  transitionFadeOut: 0.35,
  transitionFadeIn: 0.55,
  cameraMoveDuration: 1.25,
  closeFadeDuration: 0.45,
  openBookDuration: 1.1,
  bookCameraPreset: 'bookApproach',
});

export const PAGES_CONFIG = Object.freeze([
  {
    id: 'page-1',
    name: 'Page1SnowGlobeStage',
    title: '1-sahifa · Sehrli qor shari',
    url: './media/page1_unified.mp4?v=7',
    aspect: 720 / 928,
    loop: false,
  },
  {
    id: 'page-2',
    name: 'Page2CarouselStage',
    title: '2-sahifa · Qirollik ot karuseli',
    url: './media/page2_unified.mp4?v=7',
    aspect: 720 / 928,
    loop: false,
  },
  {
    id: 'page-3',
    name: 'Page3NightShoreStage',
    title: '3-sahifa · Tungi sohil (4K)',
    url: './media/page3_unified.mp4?v=5',
    aspect: 720 / 928,
    loop: false,
  },
  {
    id: 'page-4',
    name: 'Page4StoryVideoStage',
    title: '4-sahifa · Sehrli hikoya videosi',
    url: './media/page4_unified.mp4?v=5',
    aspect: 720 / 928,
    loop: false,
  },
  {
    id: 'page-5',
    name: 'Page5AladdinStage',
    title: '5-sahifa · Oloviddin va Sehrli Chiroq',
    url: './media/page5_aladdin.mp4',
    aspect: 720 / 928,
    loop: false,
  },
  {
    id: 'page-6',
    name: 'Page6HogwartsStage',
    title: '6-sahifa · Hogwarts Express va Qasr',
    url: './media/page6_hogwarts.mp4',
    aspect: 720 / 928,
    loop: false,
  },
  {
    id: 'page-7',
    name: 'Page7LittlePrinceStage',
    title: '7-sahifa · Kichkina Shahzoda (B-612)',
    url: './media/page7_prince.mp4',
    aspect: 720 / 928,
    loop: false,
  },
  {
    id: 'page-8',
    name: 'Page8FrozenStage',
    title: '8-sahifa · Muz Qasri va Shimol Yog‘dusi',
    url: './media/page8_frozen.mp4',
    aspect: 720 / 928,
    loop: false,
  },
  {
    id: 'page-9',
    name: 'Page9SnowyWindowStage',
    title: '9-sahifa · Qorli Shahar Derazasi va Mushukcha',
    url: './media/page9_window.mp4',
    aspect: 720 / 928,
    loop: false,
  },
  {
    id: 'page-10',
    name: 'Page10OceanWaveStage',
    title: '10-sahifa · Hayqirayotgan Okean To‘lqini',
    url: './media/page10_wave.mp4',
    aspect: 720 / 932,
    loop: true,
  },
  {
    id: 'page-11',
    name: 'Page11BiowaveStage',
    title: '11-sahifa · Oydin Tungi Dengiz To‘lqinlari',
    url: './media/page11_biowave.mp4',
    aspect: 720 / 932,
    loop: true,
  },
  {
    id: 'page-12',
    name: 'Page12AuroraStage',
    title: '12-sahifa · Shimol Yog‘dusi va Ko‘l',
    url: './media/page12_aurora.mp4',
    aspect: 720 / 932,
    loop: true,
  },
  {
    id: 'page-13',
    name: 'Page13GargantuaStage',
    title: '13-sahifa · Oltin Qora Tuynuk va Koinot',
    url: './media/page13_gargantua.mp4',
    aspect: 720 / 928,
    loop: true,
  },
]);
