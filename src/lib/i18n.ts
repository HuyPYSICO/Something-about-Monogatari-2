import { STORY_ARCS, type WatchOrderId } from '../data/monogatari-catalog';

export type UiLanguage = 'vi' | 'en';

export interface ArcTranslation {
  summary: string;
  chronologyEra: string;
}

export const ARC_TRANSLATIONS_EN: Record<string, ArcTranslation> = {
  'hitagi-crab': {
    chronologyEra: 'May · 3rd Year High School',
    summary:
      'Koyomi catches Hitagi Senjougahara falling down the school spiral staircase and discovers her body has virtually zero weight.',
  },
  'mayoi-snail': {
    chronologyEra: "Mother's Day · May",
    summary:
      'An elementary school girl carrying an oversized backpack wanders lost through Namiko Park — visible only to Koyomi.',
  },
  'suruga-monkey': {
    chronologyEra: 'Late May',
    summary:
      'Basketball ace Suruga Kanbaru hides a bandaged left arm tied to a ruthless wish made upon the Rainy Devil.',
  },
  'nadeko-snake': {
    chronologyEra: 'Early June',
    summary:
      'At the mountain Kitashirahebi Shrine, the Snake Constricting curse tightens its coils around shy Nadeko Sengoku.',
  },
  'tsubasa-cat': {
    chronologyEra: 'Mid-June',
    summary:
      'Class president Tsubasa Hanekawa’s migraines awaken Black Hanekawa alongside a memorable starry-night date.',
  },
  'koyomi-vamp': {
    chronologyEra: 'Spring Break · Mar 25 – Apr 07',
    summary:
      'The film trilogy recounting the fateful subway encounter where Koyomi gives his blood to save Kiss-Shot Acerola-Orion Heart-Under-Blade.',
  },
  'karen-bee': {
    chronologyEra: 'Summer Break · Late Jul – Early Aug',
    summary:
      'Conman Deishuu Kaiki arrives in town, challenging whether a "fake" trying to be real carries greater value than the original.',
  },
  'tsubasa-family': {
    chronologyEra: 'Golden Week · Apr 29 – May 07',
    summary:
      'The suppressed Golden Week incident where Koyomi uncovers the harsh truth behind Hanekawa’s flawless smile.',
  },
  'tsubasa-tiger': {
    chronologyEra: '2nd Term · Aug 21 – Aug 24',
    summary:
      'Stepping away from Koyomi’s narration, Hanekawa confronts the giant white Tiger born from her own suppressed envy.',
  },
  'mayoi-jiangshi': {
    chronologyEra: 'Aug 20 – Aug 23',
    summary:
      'An 11-year leap into the past reveals an apocalyptic timeline and forces an unforgettable farewell with Mayoi Hachikuji.',
  },
  'shinobu-time': {
    chronologyEra: 'Aug 21 – Aug 23',
    summary:
      'An invisible darkness pursues Koyomi and Hachikuji as they return from a trip through time, bringing Shinobu’s past into focus.',
  },
  'suruga-devil': {
    chronologyEra: 'April · After Koyomi’s Graduation',
    summary:
      'After Araragi graduates, Kanbaru confronts the mysterious "Devil" Rouka Numachi who collects other people’s misfortunes.',
  },
  'nadeko-medusa': {
    chronologyEra: 'Halloween · Oct 31 – Nov 02',
    summary:
      'The white snake apparition Kuchinawa guides Nadeko to shed her timid facade and ascend as the shrine’s new deity.',
  },
  'hitagi-end': {
    chronologyEra: 'New Year · Jan 01 – Feb 01',
    summary:
      'Masterpiece narration through conman Deishuu Kaiki, hired by Senjougahara to deceive a god and save Koyomi.',
  },
  'yotsugi-doll': {
    chronologyEra: 'Feb 13 · Eve of Valentine’s Day',
    summary:
      'Koyomi’s reflection vanishes from mirrors — the irreversible toll of abusing vampiric powers for months.',
  },
  'ougi-formula': {
    chronologyEra: 'Late October',
    summary:
      'Locked inside a mysterious classroom by Ougi Oshino, Koyomi must solve a freshman class trial built around the Monty Hall problem.',
  },
  'ougi-dark': {
    chronologyEra: 'Mar 13 – Mar 14 · University Exam Morning',
    summary:
      'Returning from the afterlife, Koyomi faces the final truth of Ougi Oshino — resolving the core arc of the Final Season.',
  },
  'koyomi-reverse': {
    chronologyEra: 'Mar 15 · Morning After Graduation',
    summary:
      'The day after graduation, Koyomi steps through his bathroom mirror into an inverted world of reversed personalities.',
  },
  'tsukihi-undo': {
    chronologyEra: 'Off Season · Post-Graduation',
    summary:
      'With Koyomi off at university, living doll Yotsugi Ononoki watches over the Araragi home and manages Tsukihi’s chaotic routine.',
  },
  'nadeko-draw': {
    chronologyEra: 'Off Season · Summer Post-Graduation',
    summary:
      'Aspiring manga artist Nadeko Sengoku enlists Yotsugi to split four past-self shikigami clones — only for all four to scatter across town.',
  },
  'acerola-bon-appetit': {
    chronologyEra: '600 Years Ago · Ancient European Kingdom',
    summary:
      'A cruel fairy tale of Princess Fair whose beauty doomed a kingdom, leading to her fateful rebirth under vampire lord Suicide-Master.',
  },
  'shinobu-mustard': {
    chronologyEra: 'Monster Season · Freshman University Year',
    summary:
      'A string of mysterious energy-draining attacks drags college student Koyomi into a confrontation tied to Kiss-Shot’s ancient past.',
  },
};

export const EPISODE_TRANSLATIONS_EN: Record<string, { title: string; synopsis: string }> = {
  'bake-01': {
    title: 'Hitagi Crab — Part I',
    synopsis: 'A fateful catch on the spiral staircase and a stapler threat lead Koyomi and Hitagi to Meme Oshino.',
  },
  'bake-02': {
    title: 'Hitagi Crab — Part II',
    synopsis: 'Confronting the Weight Crab aberration and the family secret Senjougahara traded away.',
  },
  'bake-03': {
    title: 'Mayoi Snail — Part I',
    synopsis: 'Rapid-fire banter between Koyomi and the lost elementary school girl Hachikuji Mayoi.',
  },
  'bake-04': {
    title: 'Mayoi Snail — Part II',
    synopsis: 'Senjougahara uncovers the truth of the Lost Snail and delivers a quiet confession under the stars.',
  },
  'bake-06': {
    title: 'Suruga Monkey — Part I',
    synopsis: 'Koyomi is ambushed on a rainy night by a figure wielding inhuman strength.',
  },
  'bake-09': {
    title: 'Nadeko Snake — Part I',
    synopsis: 'Koyomi and Suruga climb the shrine steps to undo a two-layered curse.',
  },
  'bake-12': {
    title: 'Tsubasa Cat — Part II (Starry Sky)',
    synopsis: 'Senjougahara gifts Koyomi the Summer Triangle beneath a clear night sky.',
  },
  'kizu-01': {
    title: 'Part I: Tekketsu-hen (Iron Blood)',
    synopsis: 'Spring break opens with blood on an abandoned subway platform and a pact with the King of Apparitions.',
  },
  'kizu-02': {
    title: 'Part II: Nekketsu-hen (Hot Blood)',
    synopsis: 'Facing Dramaturgy, Episode, and Guillotinecutter beneath the blazing sun of Eikou High.',
  },
  'kizu-03': {
    title: 'Part III: Reiketsu-hen (Cold Blood)',
    synopsis: 'A cruel decision leaves both master and thrall scarred forever.',
  },
  'nise-01': {
    title: 'Karen Bee — Part I',
    synopsis: 'The Fire Sisters and Kaiki’s provocation over the true worth of justice.',
  },
  'nise-08': {
    title: 'Tsukihi Phoenix — Part I',
    synopsis: 'Yozuru Kagenui and Yotsugi Ononoki arrive at the Araragi residence.',
  },
  'nekob-01': {
    title: 'Tsubasa Family — Part I',
    synopsis: 'A Golden Week stroll interrupted by a tailless white cat beneath car tires.',
  },
  'ss-01': {
    title: 'Tsubasa Tiger — Part I',
    synopsis: 'A colossal white tiger glides past Hanekawa on her morning walk to school.',
  },
  'ss-07': {
    title: 'Mayoi Jiangshi — Part I',
    synopsis: 'The shrine torii opens onto a ruined alternate timeline where humanity perished.',
  },
  'ss-17': {
    title: 'Shinobu Time — Part I',
    synopsis: 'An unseen darkness pursues Koyomi and Hachikuji immediately after returning from the past.',
  },
  'hana-01': {
    title: 'Suruga Devil — Part I',
    synopsis: 'Rumors of a Devil who collects misfortunes draw Kanbaru back to an old basketball rival.',
  },
  'ss-12': {
    title: 'Nadeko Medusa — Part I',
    synopsis: 'Nadeko’s harmless facade fractures in front of Ougi and Kuchinawa.',
  },
  'ss-21': {
    title: 'Hitagi End — Part I',
    synopsis: 'A midnight phone call in snowy Okinawa from a conman’s past.',
  },
  'tsuki-01': {
    title: 'Yotsugi Doll — Part I',
    synopsis: 'Yotsugi Ononoki and Yozuru Kagenui warn Koyomi of the point of no return.',
  },
  'owari1-01': {
    title: 'Ougi Formula — Special Episode (~47m)',
    synopsis: 'The Monty Hall problem unlocks memories Koyomi deliberately buried.',
  },
  'owari1-04': {
    title: 'Sodachi Lost — Part I',
    synopsis: 'Sodachi Oikura’s vanished letter and a visit to an abandoned house with Hanekawa.',
  },
  'owari2-05': {
    title: 'Ougi Dark — Part I',
    synopsis: 'Meme Oshino’s unexpected return inside the ruined classroom.',
  },
  'zoku-01': {
    title: 'Koyomi Reverse — Part I',
    synopsis: 'A mirror world where Tsukihi speaks softly, Hachikuji has grown up, and regrets take form.',
  },
  'om-01': {
    title: 'Tsukihi Undo',
    synopsis: 'Living doll Yotsugi Ononoki’s deadpan perspective on a chaotic day watching over Tsukihi.',
  },
  'om-02': {
    title: 'Nadeko Draw — Part I',
    synopsis: 'Nadeko chooses manga over school and separates four shikigami clones of her past.',
  },
  'om-03': {
    title: 'Nadeko Draw — Part II',
    synopsis: 'Tracking down timid "Otonashiko" across the town library and riverside.',
  },
  'om-04': {
    title: 'Nadeko Draw — Part III',
    synopsis: 'Confronting "Kawaiko" and "Kibishiko" with unexpected guidance from Ougi.',
  },
  'om-05': {
    title: 'Nadeko Draw — Part IV',
    synopsis: 'Standing against the Snake God persona "Kamiko" atop Kitashirahebi Shrine.',
  },
  'om-06': {
    title: 'Nadeko Draw — Part V',
    synopsis: 'Reconciling every facet of her past to move forward with her family and art.',
  },
  'om-07': {
    title: 'Acerola Bon Appétit — Part I',
    synopsis: 'The cruel fairy tale of Princess Fair, whose beauty drove an entire kingdom to ruin.',
  },
  'om-08': {
    title: 'Acerola Bon Appétit — Part II',
    synopsis: 'The fateful night Kiss-Shot Acerola-Orion Heart-Under-Blade is reborn by Suicide-Master.',
  },
  'om-09': {
    title: 'Shinobu Mustard — Part I',
    synopsis: 'A series of energy-draining incidents brings college student Koyomi back to Naoetsu High.',
  },
  'om-10': {
    title: 'Shinobu Mustard — Part II',
    synopsis: 'Vampiric bite marks point toward the mysterious presence known as Tropicalescence.',
  },
  'om-11': {
    title: 'Shinobu Mustard — Part III',
    synopsis: 'Yotsugi Ononoki and Izuko Gaen trace the mummified vampire remains to Kiss-Shot’s origin.',
  },
  'om-12': {
    title: 'Shinobu Mustard — Part IV',
    synopsis: 'Koyomi faces Kiss-Shot’s original sire — Deathtopia Virtuoso Suicide-Master.',
  },
  'om-13': {
    title: 'Shinobu Mustard — Part V',
    synopsis: 'A tense midnight negotiation between two masters bound to the same legendary vampire.',
  },
  'om-14': {
    title: 'Shinobu Mustard — Part VI',
    synopsis: 'The finale of Off & Monster Season seals a renewed pact beneath the moonlit sky.',
  },
};

for (const arc of STORY_ARCS) {
  if (!ARC_TRANSLATIONS_EN[arc.id]) {
    ARC_TRANSLATIONS_EN[arc.id] = {
      chronologyEra: 'Monogatari timeline',
      summary: `${arc.title} is a story arc in the Monogatari series.`,
    };
  }

  for (const episode of arc.episodes) {
    if (!EPISODE_TRANSLATIONS_EN[episode.id]) {
      const episodeNumber = Number.isInteger(episode.episodeNumber)
        ? String(episode.episodeNumber).padStart(2, '0')
        : episode.episodeNumber.toFixed(1).padStart(4, '0');
      EPISODE_TRANSLATIONS_EN[episode.id] = {
        title: `${arc.title} — Episode ${episodeNumber}`,
        synopsis:
          episode.r2VideoKey || episode.r2HlsKey
            ? 'Episode details have not been translated yet.'
            : 'Video link not added yet. Add an MP4 or HLS link in Admin Studio.',
      };
    }
  }
}

export const WATCH_ORDER_TRANSLATIONS_EN: Record<
  WatchOrderId,
  { name: string; shortName: string; badge: string; description: string }
> = {
  'light-novel': {
    name: 'Light Novel Order (Nisio Isin)',
    shortName: 'Light Novel',
    badge: 'Recommended',
    description:
      'Nisio Isin’s original publication order — preserving mystery pacing and pivotal reveals for Shinobu, Hanekawa, and Ougi.',
  },
  broadcast: {
    name: 'Anime Broadcast Order (Shaft)',
    shortName: 'Broadcast',
    badge: 'TV Release',
    description:
      'Studio Shaft’s original release order from 2009 to 2024, placing the Kizumonogatari film trilogy between Koyomi and Owari II.',
  },
  chronological: {
    name: 'Chronological Timeline Order',
    shortName: 'Chronology',
    badge: 'Rewatch',
    description:
      'Follows in-universe calendar chronology — from Kiss-Shot’s past and Spring Break in Kizumonogatari to Off & Monster Season.',
  },
};

export function getUiText(lang: UiLanguage) {
  if (lang === 'en') {
    return {
      brand: 'Something about Monogatari',
      nav: {
        library: 'Library',
        watchOrder: 'Watch Order',
        player: 'Player',
        admin: 'Admin Studio',
      },
      langSwitch: {
        label: 'Language',
        vi: 'Tiếng Việt',
        en: 'English',
      },
      hero: {
        openingTag: 'Entry 01',
        narrator: 'Narrator',
        arcHeroine: 'Arc Heroine',
        playBtn: 'Play',
        statArcs: 'Total Story Arcs',
        statArcsVal: (arcs: number, eps: number) => `${arcs} Arcs · ${eps} Episodes`,
        statOrder: 'Active Watch Order',
        statProgress: 'Archive Progress',
        statProgressVal: (done: number, total: number) => `${done}/${total} Watched`,
      },
      orderSection: {
        kicker: 'Narrative Navigation System',
        title: 'Watch Order Switcher',
        autoNextTitle: 'Auto-Next Order',
        active: 'Active',
        select: 'Select',
      },
      catalog: {
        kickerPrefix: 'Catalog sorted by',
        title: 'Saga · Installment · Arc Archive',
        searchLabel: 'Search Arcs or characters',
        searchPlaceholder: 'Search Arc, character, Kanji...',
        heroineFilterLabel: 'Filter by Arc Heroine',
        allHeroines: 'All Arc Heroines',
        allInstallments: 'All Installments',
        emptyTitle: 'No matching Story Arcs found',
        emptyDesc: 'Try clearing the heroine filter or switching back to all Installments.',
        resetFilters: 'Reset Filters',
        completedLabel: 'Completed',
        watchingLabel: 'Watching',
        watchedBadge: 'Watched',
        watchBtn: 'Watch',
      },
      player: {
        backToLibrary: 'Back to Library',
        loadingStream: 'Initializing stream...',
        switchToMp4: 'Switch to Direct MP4',
        resumeFrom: 'Resume from',
        jumpTo: 'Seek',
        dismiss: 'Dismiss',
        play: 'Play',
        pause: 'Pause',
        seekBack5Title: 'Rewind 5 seconds (Left Arrow)',
        seekFwd5Title: 'Forward 5 seconds (Right Arrow)',
        subtitles: 'Subtitles',
        subOff: 'Off',
        subLangLabel: 'Language (.ass)',
        subOffsetLabel: 'Sync Offset',
        fullscreen: 'Fullscreen',
        theaterEnter: 'Theater Mode',
        theaterExit: 'Exit Theater Mode',
        markWatched: 'Mark as Watched',
        markedWatched: 'Marked Watched',
        synopsisTitle: 'Episode Synopsis',
        openingOfOrder: (name: string) => `Opening episode of ${name}`,
        prevPrefix: 'Previous',
        nextPrefix: 'Next',
        queueTitle: 'Auto-Next Queue',
        episodesUnit: 'episodes',
        nowPlaying: 'Now Playing',
        upNext: 'Up Next',
        speedLabel: 'Playback Speed',
      },
      admin: {
        zoneTag: 'ADMINISTRATOR CONSOLE · RESTRICTED',
        setupTitle: 'Initialize Console Passcode',
        loginTitle: 'Restricted Media Manager',
        setupDesc:
          'Set a private administrator passcode to unlock Episode & Cloudflare R2 Media Manager.',
        loginDesc: 'Enter your private administrator passcode to manage streams, covers, and episode data.',
        passwordLabel: 'Administrator Passcode',
        passwordPlaceholder: 'Minimum 6 characters...',
        confirmLabel: 'Confirm Passcode',
        confirmPlaceholder: 'Re-enter passcode...',
        unlockBtn: 'Unlock Console',
        saveUnlockBtn: 'Save Passcode & Unlock',
        verifying: 'Verifying...',
        studioTag: 'ADMINISTRATOR CONSOLE · CTRL+SHIFT+A',
        studioTitle: 'Episode & R2 Media Manager',
        uploadModalBtn: 'Upload File to R2',
        lockSession: 'Lock Session',
        selectEpisodeLabel: 'SELECT EPISODE',
        allArcsOption: (count: number) => `All Story Arcs (${count} eps)`,
        searchEpPlaceholder: 'Search code or title...',
        openInPlayer: 'Open in Player',
        tabLinks: 'R2 Video Links',
        tabImages: 'Images & Cover',
        tabInfo: 'Episode Info',
        hlsUrlLabel: 'R2 HLS Playlist (.m3u8) — Key or Full https:// URL',
        mp4UrlLabel: 'R2 Direct Video (.mp4) — Key or Full https:// URL',
        subTrackHeading: 'R2 SUBTITLE TRACK',
        subLang: 'Subtitle Language',
        subKey: 'R2 Subtitle Key or https:// URL',
        epThumbTitle: 'EPISODE THUMBNAIL URL',
        epThumbHint: 'Leave blank to use the Story Arc cover image.',
        arcCoverTitle: (arcName: string) => `STORY ARC COVER (${arcName.toUpperCase()})`,
        arcCoverHint: 'Updates the main card banner for this entire Arc on the home catalog.',
        pickFileBtn: 'Upload Image File',
        codeLabel: 'Episode Code',
        titleLabel: 'Episode Title',
        jpTitleLabel: 'Japanese Title',
        heroineLabel: 'Heroine',
        narratorLabel: 'Narrator',
        synopsisLabel: 'Synopsis',
        durationLabel: 'Duration',
        opStartLabel: 'OP Start',
        opEndLabel: 'OP End',
        edStartLabel: 'ED Start',
        edEndLabel: 'ED End',
        saveSettingsBtn: 'Save Episode Settings',
        savingBtn: 'Saving...',
        savedToast: 'Episode & media settings saved successfully.',
        uploadTitle: 'Multipart Upload to R2 Bucket',
        prefixLabel: 'Target Bucket Prefix',
        pickFiles: 'Select media files (.mp4, .ass)',
        pickFolder: 'Select HLS folder (.m3u8 + .ts)',
        uploadBtn: (n: number) => `Upload ${n} file(s) to R2`,
        uploadingBtn: 'Uploading to R2...',
      },
      footer: {
        tagline: 'Dedicated Monogatari Series Archive · Something about Monogatari',
      },
    };
  }

  return {
    brand: 'Something about Monogatari',
    nav: {
      library: 'Thư viện',
      watchOrder: 'Thứ tự xem',
      player: 'Trình phát',
      admin: 'Admin Studio',
    },
    langSwitch: {
      label: 'Ngôn ngữ',
      vi: 'Tiếng Việt',
      en: 'English',
    },
    hero: {
      openingTag: 'Khởi đầu số 01',
      narrator: 'Nhân vật dẫn chuyện',
      arcHeroine: 'Nữ chính Arc',
      playBtn: 'Phát',
      statArcs: 'Tổng số Story Arc',
      statArcsVal: (arcs: number, eps: number) => `${arcs} Arc · ${eps} Tập phim`,
      statOrder: 'Thứ tự đang kích hoạt',
      statProgress: 'Tiến độ lưu trữ',
      statProgressVal: (done: number, total: number) => `${done}/${total} Đã xem`,
    },
    orderSection: {
      kicker: 'Hệ thống điều hướng cốt truyện',
      title: 'Bộ chuyển đổi Thứ tự xem',
      autoNextTitle: 'Thứ tự phát Auto-Next',
      active: 'Đang kích hoạt',
      select: 'Chọn',
    },
    catalog: {
      kickerPrefix: 'Danh mục theo',
      title: 'Lưu trữ Saga · Installment · Arc',
      searchLabel: 'Tìm kiếm Arc hoặc nhân vật',
      searchPlaceholder: 'Tìm Arc, nhân vật, Kanji...',
      heroineFilterLabel: 'Lọc theo Nữ chính của Arc',
      allHeroines: 'Mọi nữ chính Arc',
      allInstallments: 'Tất cả các phần',
      emptyTitle: 'Không tìm thấy Story Arc phù hợp',
      emptyDesc: 'Thử xóa bộ lọc nữ chính hoặc chuyển về toàn bộ các phần.',
      resetFilters: 'Đặt lại bộ lọc',
      completedLabel: 'Hoàn thành',
      watchingLabel: 'Đang xem',
      watchedBadge: 'Đã xem',
      watchBtn: 'Xem',
    },
    player: {
      backToLibrary: 'Quay lại Thư viện',
      loadingStream: 'Đang khởi tạo luồng phát...',
      switchToMp4: 'Chuyển sang MP4 trực tiếp',
      resumeFrom: 'Tiếp tục từ',
      jumpTo: 'Tua tới',
      dismiss: 'Bỏ qua',
      play: 'Phát',
      pause: 'Tạm dừng',
      seekBack5Title: 'Tua lùi 5 giây (Mũi tên trái)',
      seekFwd5Title: 'Tua tới 5 giây (Mũi tên phải)',
      subtitles: 'Phụ đề',
      subOff: 'Tắt',
      subLangLabel: 'Ngôn ngữ (.ass)',
      subOffsetLabel: 'Độ trễ đồng bộ',
      fullscreen: 'Toàn màn hình',
      theaterEnter: 'Chế độ rạp hát',
      theaterExit: 'Thoát chế độ rạp hát',
      markWatched: 'Đánh dấu đã xem',
      markedWatched: 'Đã đánh dấu xem xong',
      synopsisTitle: 'Nội dung tập phim',
      openingOfOrder: (name: string) => `Tập mở đầu của thứ tự ${name}`,
      prevPrefix: 'Trước',
      nextPrefix: 'Tiếp theo',
      queueTitle: 'Hàng đợi Auto-Next',
      episodesUnit: 'tập',
      nowPlaying: 'Đang phát',
      upNext: 'Tiếp theo',
      speedLabel: 'Tốc độ phát',
    },
    admin: {
      zoneTag: 'BẢNG ĐIỀU KHIỂN NỘI BỘ · GIỚI HẠN TRUY CẬP',
      setupTitle: 'Khởi tạo mật khẩu Quản trị',
      loginTitle: 'Mở khóa Quản trị Media',
      setupDesc:
        'Thiết lập mật khẩu quản trị riêng để mở khóa trình quản lý link R2, ảnh bìa và thông tin tập phim.',
      loginDesc: 'Nhập mật khẩu quản trị để chỉnh sửa luồng phát, hình ảnh và metadata tập phim.',
      passwordLabel: 'Mật khẩu quản trị',
      passwordPlaceholder: 'Nhập tối thiểu 6 ký tự...',
      confirmLabel: 'Xác nhận mật khẩu',
      confirmPlaceholder: 'Nhập lại mật khẩu...',
      unlockBtn: 'Mở khóa Bảng điều khiển',
      saveUnlockBtn: 'Lưu mật khẩu & Mở khóa',
      verifying: 'Đang xác thực...',
      studioTag: 'BẢNG QUẢN TRỊ · CTRL+SHIFT+A',
      studioTitle: 'Quản lý Tập phim & Link R2',
      uploadModalBtn: 'Tải file lên R2',
      lockSession: 'Khóa phiên',
      selectEpisodeLabel: 'CHỌN TẬP PHIM',
      allArcsOption: (count: number) => `Tất cả Story Arc (${count} tập)`,
      searchEpPlaceholder: 'Tìm mã hoặc tên tập...',
      openInPlayer: 'Mở trình phát',
      tabLinks: 'Link Video R2',
      tabImages: 'Hình ảnh & Bìa Arc',
      tabInfo: 'Thông tin tập',
      hlsUrlLabel: 'R2 HLS Playlist (.m3u8) — Key hoặc Link https:// đầy đủ',
      mp4UrlLabel: 'R2 Direct Video (.mp4) — Key hoặc Link https:// đầy đủ',
      subTrackHeading: 'PHỤ ĐỀ TRÊN R2',
      subLang: 'Ngôn ngữ phụ đề',
      subKey: 'R2 Subtitle Key hoặc Link https://',
      epThumbTitle: 'LINK ẢNH ĐẠI DIỆN TẬP (THUMBNAIL)',
      epThumbHint: 'Để trống nếu muốn dùng ảnh bìa của Story Arc.',
      arcCoverTitle: (arcName: string) => `ẢNH BÌA STORY ARC (${arcName.toUpperCase()})`,
      arcCoverHint: 'Cập nhật ảnh banner cho toàn bộ Arc này ở trang thư viện.',
      pickFileBtn: 'Chọn ảnh từ máy',
      codeLabel: 'Mã tập phim',
      titleLabel: 'Tiêu đề tập phim',
      jpTitleLabel: 'Tiêu đề tiếng Nhật',
      heroineLabel: 'Nữ chính',
      narratorLabel: 'Người dẫn chuyện',
      synopsisLabel: 'Tóm tắt nội dung',
      durationLabel: 'Thời lượng',
      opStartLabel: 'OP đầu',
      opEndLabel: 'OP cuối',
      edStartLabel: 'ED đầu',
      edEndLabel: 'ED cuối',
      saveSettingsBtn: 'Lưu cấu hình tập phim',
      savingBtn: 'Đang lưu...',
      savedToast: 'Đã lưu cấu hình tập phim và liên kết R2.',
      uploadTitle: 'Tải file trực tiếp lên R2 Bucket',
      prefixLabel: 'Thư mục đích trên Bucket',
      pickFiles: 'Chọn nhiều tệp (.mp4, .ass)',
      pickFolder: 'Chọn thư mục HLS (.m3u8 + .ts)',
      uploadBtn: (n: number) => `Tải ${n} tệp lên R2`,
      uploadingBtn: 'Đang tải lên R2...',
    },
    footer: {
      tagline: 'Lưu trữ độc bản Monogatari Series · Something about Monogatari',
    },
  };
}
