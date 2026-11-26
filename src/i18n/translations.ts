import type {
  PatternStrengthReason,
  PinStrengthLevel,
  PinStrengthReason,
} from '../types/pinlab'

export type Language = 'uz' | 'en'

export interface Translations {
  appSubtitle: string
  footerDisclaimer: string
  lightMode: string
  darkMode: string
  tabs: {
    pin: string
    pattern: string
    compare: string
  }
  timeUnits: {
    sec: string
    min: string
    hr: string
    day: string
    yr: string
  }
  vault: {
    title: string
    subtitle: string
    statusLocked: string
    statusUnlocked: string
    statusSetup: string
    statusWiped: string
    setPinLabel: string
    randomize: string
    pinPlaceholder: string
    showPinAria: string
    hidePinAria: string
    combinationsCount: (len: number, total: string) => string
    digitsProgress: (len: number) => string
    pinLengthError: string
    strengthLevels: Record<PinStrengthLevel, string>
    strengthReasons: Record<PinStrengthReason, string>
    phoneProtectionLabel: string
    phoneProtectionHint: string
    autoWipeLabel: string
    autoWipeHint: string
    secretNoteLabel: string
    secretNotePlaceholder: string
    defaultSecretNote: string
    lockVault: string
    sealedTitle: (len: number) => string
    sealedProtectedSubtitle: (remaining: number | null) => string
    sealedOpenSubtitle: string
    lockoutTitle: (timeText: string) => string
    lockoutFastForward: string
    manualInputPlaceholder: (len: number) => string
    manualInputAria: string
    manualIncompleteError: (len: number) => string
    manualWrongError: string
    unlockBtn: string
    clearBtn: string
    deleteDigitAria: string
    resetToSetup: string
    wipedTitle: string
    wipedSubtitle: string
    restoreVault: string
    unlockedByRunner: string
    unlockedManually: string
    revealedNoteLabel: string
    emptyNoteFallback: string
    editPinAndNote: string
    lockAgain: string
  }
  runner: {
    title: string
    subtitle: string
    strategyLabel: string
    strategySequential: string
    strategyDictionary: string
    speedLabel: string
    speedLive: string
    speedMax: string
    speedEnclave: string
    targetLength: string
    autoLabel: string
    digitsShort: (len: number) => string
    sixDigitWarningStart: string
    sixDigitWarningMax: string
    sixDigitWarningPaced: (modeLabel: string) => string
    statusReady: string
    statusRunning: string
    statusPaused: string
    statusMatched: string
    statusExhausted: string
    statusWiped: string
    statusRateLimited: string
    statusStopped: string
    phaseDictionary: string
    phaseMainRange: (minStr: string, maxStr: string) => string
    phaseLeadingZero: (maxZeroStr: string) => string
    phaseSequential: string
    attemptsLabel: string
    rateLabel: string
    elapsedLabel: string
    simLockoutLabel: string
    runScript: string
    pause: string
    resume: string
    stop: string
    reset: string
    lockFirstHint: string
    matchedTitle: string
    foundPin: string
    totalAttempts: string
    timeTaken: string
    simPhoneDelay: string
    wipedCardTitle: string
    wipedCardBody: (attempts: string, simTime: string) => string
    rateLimitedCardTitle: string
    rateLimitedCardBody: (attempts: string, simTime: string, estFull: string) => string
    exhaustedMessage: (total: string, len: number) => string
    executionLogTitle: string
    awaitingExecution: string
    logVaultLocked: (len: number, protectedMode: boolean) => string
    logManualUnlock: string
    logVaultWipedManual: string
    logStarted: (len: number, strategy: string, mode: string) => string
    logPaused: (guess: string, attempts: string) => string
    logResumed: string
    logStopped: (attempts: string, ms: string) => string
    logExhausted: (attempts: string) => string
    logWiped: (attempts: string, simTime: string) => string
    logRateLimited: (attempts: string, simTime: string) => string
    logMatched: (pin: string, attempts: string, ms: string) => string
  }
  patternVault: {
    title: string
    subtitle: string
    drawHint: string
    hideLines: string
    showLines: string
    presetL: string
    presetZ: string
    randomBtn: string
    dotsCount: (len: number, space: string) => string
    minDotsError: string
    strengthReasons: Record<PatternStrengthReason, string>
    lockPatternBtn: string
    sealedTitle: string
    sealedOpenSubtitle: string
    wrongPatternError: string
    tooShortManualError: string
    foundLabel: string
  }
  patternRunner: {
    title: string
    subtitle: string
    targetAll: string
    nodesShort: (len: number) => string
    phaseSmart: string
    phaseDfs: string
    foundPatternLabel: string
    exhaustedPatternMsg: (total: string) => string
    lockFirstHint: string
  }
  compare: {
    title: string
    subtitle: string
    variantA: string
    variantB: string
    typePin: string
    typePattern: string
    pinPlaceholder: string
    patternPresetLabel: string
    strategyLabel: string
    runBenchmark: string
    running: string
    keyspaceLabel: string
    attemptsLabel: string
    realTimeLabel: string
    enclaveLabel: string
    strongerBadge: (mult: string, winner: string) => string
    equalBadge: string
    exportPng: string
    auditTitle: string
    auditEmpty: string
    exportJson: string
    exportMd: string
    clearHistory: string
    colTime: string
    colTarget: string
    colSpace: string
    colOutcome: string
    colAttempts: string
    colDuration: string
  }
  combinatorics: {
    title: string
    descPrefix: string
    descMiddle: string
    descCurrentLength: string
    descSuffix: string
    formulaPrefix: string
    enclaveEstimateLabel: string
    tierNumeric: string
    tierNumericCharset: string
    tierLowercase: string
    tierLowercaseCharset: string
    tierAlphanumeric: string
    tierAlphanumericCharset: string
    tierSymbols: string
    tierSymbolsCharset: string
    trillion: string
    billion: string
  }
}

export const TRANSLATIONS: Record<Language, Translations> = {
  uz: {
    appSubtitle: 'Kombinatorika va smartfon xavfsizligi simulyatori',
    footerDisclaimer:
      '100% mahalliy brauzer simulyatori · Faqat ta’limiy maqsadda · Ma’lumotlar qurilmangizdan tashqariga chiqmaydi',
    lightMode: 'Yorug‘',
    darkMode: 'Tungi',
    tabs: {
      pin: 'PIN Lab',
      pattern: 'Grafik kalit',
      compare: 'Taqqoslash & Audit',
    },
    timeUnits: {
      sec: 'son',
      min: 'daq',
      hr: 'soat',
      day: 'kun',
      yr: 'yil',
    },
    vault: {
      title: 'Qulflangan Seyf',
      subtitle: 'Smartfon qulf ekrani va himoya siyosati',
      statusLocked: 'Qulflangan',
      statusUnlocked: 'Ochilgan',
      statusSetup: 'Sozlash',
      statusWiped: 'O‘chirildi',
      setPinLabel: 'PIN-kod (2–6 ta raqam)',
      randomize: 'Tasodifiy',
      pinPlaceholder: 'masalan, 0429',
      showPinAria: 'PIN raqamlarini ko‘rsatish',
      hidePinAria: 'PIN raqamlarini yashirish',
      combinationsCount: (len, total) => `${len} raqam · ${total} variant`,
      digitsProgress: (len) => `${len} / 2–6 raqam`,
      pinLengthError: '2 tadan 6 tagacha raqam kiriting.',
      strengthLevels: {
        weak: 'Zaif',
        predictable: 'Taxminiy',
        strong: 'Yaxshi',
      },
      strengthReasons: {
        top_common: 'Eng ko‘p ishlatiladigan PIN',
        repeated_digits: 'Bir xil raqamlar takrori',
        sequential_run: 'Ketma-ket raqamlar',
        keypad_pattern: 'Klaviatura chizig‘i',
        paired_pattern: 'Takrorlanuvchi juftlik',
        year_pattern: 'Yil / sana shakli',
        good_entropy: 'Tasodifiy taqsimot',
      },
      phoneProtectionLabel: 'Telefon qulflash himoyasi',
      phoneProtectionHint: '5-xatodan keyin eksponensial kutish (1d → 5d → 15d → 1s)',
      autoWipeLabel: '10 ta xatoda ma’lumotni o‘chirish',
      autoWipeHint: 'iOS uslubi: 10-urinishda maxfiy eslatma o‘chiriladi',
      secretNoteLabel: 'Maxfiy eslatma',
      secretNotePlaceholder: 'Faqat qulf ochilganda ko‘rinadigan matn...',
      defaultSecretNote:
        'Tiklash kaliti: cedar-prism-4821\nSmartfon himoyasi: 5-urinishdan keyingi kutish va KDF oddiy raqamli PIN ni ham himoya qiladi.',
      lockVault: 'Seyfni qulflash',
      sealedTitle: (len) => `${len} xonali PIN kiriting`,
      sealedProtectedSubtitle: (remaining) =>
        remaining !== null
          ? `Telefon himoyasi faol · o‘chirilishigacha ${remaining} ta urinish`
          : 'Telefon himoyasi faol · progressiv kutish yoqilgan',
      sealedOpenSubtitle: 'Qo‘lda oching yoki o‘ng paneldagi skriptni ishlating',
      lockoutTitle: (timeText) => `Telefon bloklandi · ${timeText} kuting`,
      lockoutFastForward: 'Kutishni o‘tkazish',
      manualInputPlaceholder: (len) => `${len} xonali PIN`,
      manualInputAria: 'Qo‘lda PIN kiritish',
      manualIncompleteError: (len) => `Barcha ${len} ta raqamni kiriting.`,
      manualWrongError: 'PIN noto‘g‘ri.',
      unlockBtn: 'Ochish',
      clearBtn: 'Tozalash',
      deleteDigitAria: 'O‘chirish',
      resetToSetup: 'Qayta sozlash',
      wipedTitle: 'Ma’lumotlar o‘chirildi',
      wipedSubtitle:
        '10 ta muvaffaqiyatsiz urinishdan so‘ng maxfiy eslatma xotiradan butunlay o‘chirildi.',
      restoreVault: 'Seyfni tiklash',
      unlockedByRunner: 'Skript orqali ochildi',
      unlockedManually: 'Qo‘lda ochildi',
      revealedNoteLabel: 'Ochilgan maxfiy eslatma',
      emptyNoteFallback: 'Maxfiy eslatma kiritilmagan.',
      editPinAndNote: 'Tahrirlash',
      lockAgain: 'Qayta qulflash',
    },
    runner: {
      title: 'Kombinatsiya ijrochisi',
      subtitle: 'Web Worker da mahalliy tiklash konsoli',
      strategyLabel: 'Strategiya',
      strategySequential: 'Ketma-ket',
      strategyDictionary: 'Aqlli qidiruv',
      speedLabel: 'Tezlik',
      speedLive: 'Jonli',
      speedMax: 'Maks',
      speedEnclave: 'Enclave 80ms',
      targetLength: 'Uzunlik',
      autoLabel: 'Avto',
      digitsShort: (len) => `${len}x`,
      sixDigitWarningStart: '6 xonali qidiruv ',
      sixDigitWarningMax:
        ' ta variant — cheklovsiz Web Worker tezligida ishlaydi.',
      sixDigitWarningPaced: (modeLabel) =>
        ` ta variant — «${modeLabel}» rejimida uzoqroq vaqt oladi. Tez natija uchun «Maks» ni tanlang.`,
      statusReady: 'TAYYOR',
      statusRunning: 'ISHLAMOQDA',
      statusPaused: 'PAUZA',
      statusMatched: 'TOPILDI',
      statusExhausted: 'TUGADI',
      statusWiped: 'O‘CHIRILDI',
      statusRateLimited: 'BLOKLANDI',
      statusStopped: 'TO‘XTATILDI',
      phaseDictionary: '1-bosqich · Mashhur va sanalar',
      phaseMainRange: (minStr, maxStr) => `2-bosqich · ${minStr}–${maxStr}`,
      phaseLeadingZero: (maxZeroStr) => `3-bosqich · 00…–${maxZeroStr}`,
      phaseSequential: 'Ketma-ket bosqich',
      attemptsLabel: 'Urinishlar',
      rateLabel: 'Tezlik',
      elapsedLabel: 'Haqiqiy vaqt',
      simLockoutLabel: 'Simulyatsiya vaqti',
      runScript: 'Skriptni boshlash',
      pause: 'Pauza',
      resume: 'Davom etish',
      stop: 'To‘xtatish',
      reset: 'Tozalash',
      lockFirstHint: 'Ishga tushirish uchun avval chap tomondan Seyfni qulflang.',
      matchedTitle: 'PIN topildi va Seyf ochildi',
      foundPin: 'Topilgan PIN',
      totalAttempts: 'Urinishlar',
      timeTaken: 'Haqiqiy vaqt',
      simPhoneDelay: 'Telefon kechikishi',
      wipedCardTitle: 'Hujum to‘xtatildi: Seyf o‘chirildi',
      wipedCardBody: (attempts, simTime) =>
        `${attempts} ta urinishdan so‘ng telefon ma’lumotlarni o‘chirdi (${simTime} virtual kutish bilan).`,
      rateLimitedCardTitle: 'Apparat blokirovkasi tufayli to‘xtatildi',
      rateLimitedCardBody: (attempts, simTime, estFull) =>
        `Dastlabki ${attempts} ta urinish ${simTime} virtual vaqt oldi. To‘liq qidiruv uchun taxminan ${estFull} kerak bo‘ladi.`,
      exhaustedMessage: (total, len) =>
        `${len} xonali barcha ${total} ta variant tekshirildi, moslik topilmadi.`,
      executionLogTitle: 'Konsol jurnali',
      awaitingExecution: 'Ishga tushirish kutilmoqda…',
      logVaultLocked: (len, protectedMode) =>
        `Seyf qulflandi (${len}x · ${protectedMode ? 'Telefon himoyasi' : 'Himoyasiz'}).`,
      logManualUnlock: 'Seyf qo‘lda ochildi.',
      logVaultWipedManual: '10 ta xatodan so‘ng Seyf o‘chirildi.',
      logStarted: (len, strategy, mode) =>
        `Boshlandi (${len}x · ${strategy} · ${mode})`,
      logPaused: (guess, attempts) => `${guess} da pauza (${attempts} urinish)`,
      logResumed: 'Davom ettirildi.',
      logStopped: (attempts, ms) => `${attempts} urinishda to‘xtatildi (${ms} ms)`,
      logExhausted: (attempts) => `${attempts} variant tugadi, moslik yo‘q.`,
      logWiped: (attempts, simTime) =>
        `BLOKLANDI: ${attempts} urinishda ma’lumot o‘chirildi (${simTime}).`,
      logRateLimited: (attempts, simTime) =>
        `BLOKLANDI: ${attempts} urinish (${simTime} virtual kutish).`,
      logMatched: (pin, attempts, ms) =>
        `TOPILDI: ${pin} (${attempts} urinish · ${ms} ms)`,
    },
    patternVault: {
      title: '3×3 Grafik Qulf',
      subtitle: 'Android nuqtali shakl qoidasi (o‘rta nuqta tekshiruvi bilan)',
      drawHint: '4 tadan 9 tagacha nuqtani chiziq tortib ulang',
      hideLines: 'Chiziqni yashirish',
      showLines: 'Ko‘rsatish',
      presetL: 'L shakl',
      presetZ: 'Z shakl',
      randomBtn: 'Tasodifiy',
      dotsCount: (len, space) => `${len} ta nuqta · ${space} shakl`,
      minDotsError: 'Kamida 4 ta nuqtani ulang.',
      strengthReasons: {
        too_short: 'Kamida 4 ta nuqta kerak',
        common_shape: 'Keng tarqalgan shakl (L / Z / C)',
        top_left_linear: 'Yuqori chapdan chiziqli yurish',
        short_pattern: 'Qisqa yoki oddiy shakl',
        complex_pattern: 'Murakkab / ruxsatsiz sakrashsiz shakl',
      },
      lockPatternBtn: 'Grafik seyfni qulflash',
      sealedTitle: 'Grafik kalitni chizing',
      sealedOpenSubtitle: 'Qo‘lda chizib oching yoki o‘ng panelda DFS ni ishlating',
      wrongPatternError: 'Grafik kalit noto‘g‘ri.',
      tooShortManualError: 'Kamida 4 ta nuqtani ulang.',
      foundLabel: 'Shakl',
    },
    patternRunner: {
      title: 'Grafik Kalit Ijrochisi',
      subtitle: 'Web Worker da iterativ DFS (jami 389,112 haqiqiy shakl)',
      targetAll: 'Barchasi (4–9)',
      nodesShort: (len) => `${len} nuqta`,
      phaseSmart: '1-bosqich · Mashhur shakllar',
      phaseDfs: '2-bosqich · Haqiqiy DFS',
      foundPatternLabel: 'Topilgan shakl',
      exhaustedPatternMsg: (total) =>
        `Tanlangan uzunlikdagi barcha ${total} ta shakl tekshirildi, mos kelmadi.`,
      lockFirstHint: 'Boshlash uchun avval chap tomonda grafik seyfni qulflang.',
    },
    compare: {
      title: 'Yonma-yon Taqqoslash (Benchmark)',
      subtitle: 'Ikkita variantni haqiqiy Web Worker va Enclave mezonlarida solishtiring',
      variantA: 'A variant',
      variantB: 'B variant',
      typePin: 'PIN-kod',
      typePattern: '3×3 Grafik kalit',
      pinPlaceholder: '2–6 raqam',
      patternPresetLabel: 'Nuqtalar soni',
      strategyLabel: 'Qidiruv strategiyasi',
      runBenchmark: 'Taqqoslashni boshlash',
      running: 'Hisoblanmoqda…',
      keyspaceLabel: 'Jami variantlar',
      attemptsLabel: 'Urinishlar soni',
      realTimeLabel: 'Brauzer vaqti',
      enclaveLabel: 'Enclave (80 ms)',
      strongerBadge: (mult, winner) => `${winner} ${mult}× kuchliroq`,
      equalBadge: 'Bir xil qiyinlik darajasi',
      exportPng: 'PNG karta yuklash',
      auditTitle: 'Sessiya Audit Jurnali',
      auditEmpty:
        'Hali qaydlar yo‘q. PIN Lab yoki Grafik kalitda sinov o‘tkazing — natijalar shu yerda yig‘iladi.',
      exportJson: 'JSON eksport',
      exportMd: 'Markdown (.md)',
      clearHistory: 'Tozalash',
      colTime: 'Vaqt',
      colTarget: 'Maqsad',
      colSpace: 'Maydon',
      colOutcome: 'Natija',
      colAttempts: 'Urinish',
      colDuration: 'Ketgan vaqt',
    },
    combinatorics: {
      title: 'Harf va belgilar kuchini eksponensial oshiradi (N^L)',
      descPrefix: 'Kombinatsiyalar soni belgilar to‘plami ',
      descMiddle: ' ning uzunlik ',
      descCurrentLength: ' darajasiga teng. ',
      descSuffix:
        ' da alifbo kengayishi va apparat KDF (80 ms/urinish) buzish vaqtini keskin oshiradi.',
      formulaPrefix: 'Jami',
      enclaveEstimateLabel: 'Enclave (80 ms)',
      tierNumeric: 'Raqamli PIN',
      tierNumericCharset: '0–9',
      tierLowercase: 'Raqam + kichik harf',
      tierLowercaseCharset: '0–9, a–z',
      tierAlphanumeric: 'Katta/kichik + raqam',
      tierAlphanumericCharset: '0–9, a–z, A–Z',
      tierSymbols: 'To‘liq ASCII (+ belgilar)',
      tierSymbolsCharset: '94 bosma belgi',
      trillion: 'trln',
      billion: 'mlrd',
    },
  },
  en: {
    appSubtitle: 'Combinatorics & smartphone security simulator',
    footerDisclaimer:
      '100% local in-browser educational simulator · No data leaves your device',
    lightMode: 'Light',
    darkMode: 'Dark',
    tabs: {
      pin: 'PIN Lab',
      pattern: 'Pattern Lock',
      compare: 'Compare & Audit',
    },
    timeUnits: {
      sec: 's',
      min: 'm',
      hr: 'h',
      day: 'd',
      yr: 'y',
    },
    vault: {
      title: 'Locked Vault',
      subtitle: 'Smartphone lock screen & security policy',
      statusLocked: 'Locked',
      statusUnlocked: 'Unlocked',
      statusSetup: 'Setup',
      statusWiped: 'Wiped',
      setPinLabel: 'PIN Code (2–6 digits)',
      randomize: 'Random',
      pinPlaceholder: 'e.g. 0429',
      showPinAria: 'Show PIN digits',
      hidePinAria: 'Hide PIN digits',
      combinationsCount: (len, total) => `${len} digits · ${total} combinations`,
      digitsProgress: (len) => `${len} / 2–6 digits`,
      pinLengthError: 'Enter 2 to 6 numeric digits.',
      strengthLevels: {
        weak: 'Weak',
        predictable: 'Predictable',
        strong: 'Stronger',
      },
      strengthReasons: {
        top_common: 'Top leaked PIN',
        repeated_digits: 'Repeated digits',
        sequential_run: 'Sequential pattern',
        keypad_pattern: 'Keypad line',
        paired_pattern: 'Repeating pair',
        year_pattern: 'Year / date format',
        good_entropy: 'Non-obvious distribution',
      },
      phoneProtectionLabel: 'Phone lockout protection',
      phoneProtectionHint: 'Exponential delay after 4 fails (1m → 5m → 15m → 1h)',
      autoWipeLabel: 'Erase data after 10 fails',
      autoWipeHint: 'iOS-style wipe: deletes secret note on 10th error',
      secretNoteLabel: 'Secret Note',
      secretNotePlaceholder: 'Protected note revealed only when unlocked...',
      defaultSecretNote:
        'Recovery Key: cedar-prism-4821\nSmartphone Defense: Progressive lockouts and hardware KDF protect even numeric PINs.',
      lockVault: 'Lock Vault',
      sealedTitle: (len) => `Enter ${len}-Digit PIN`,
      sealedProtectedSubtitle: (remaining) =>
        remaining !== null
          ? `Phone protection active · ${remaining} attempts until wipe`
          : 'Phone protection active · exponential lockout enabled',
      sealedOpenSubtitle: 'Unlock manually or run the script in Module B',
      lockoutTitle: (timeText) => `Unavailable · Try again in ${timeText}`,
      lockoutFastForward: 'Skip wait',
      manualInputPlaceholder: (len) => `${len}-digit PIN`,
      manualInputAria: 'Manual PIN input',
      manualIncompleteError: (len) => `Enter all ${len} digits.`,
      manualWrongError: 'Incorrect PIN.',
      unlockBtn: 'Unlock',
      clearBtn: 'Clear',
      deleteDigitAria: 'Delete',
      resetToSetup: 'Reset',
      wipedTitle: 'Vault Data Erased',
      wipedSubtitle:
        'Secret note was wiped from memory after 10 failed passcode attempts.',
      restoreVault: 'Restore Vault',
      unlockedByRunner: 'Unlocked by Runner',
      unlockedManually: 'Unlocked Manually',
      revealedNoteLabel: 'Revealed Secret Note',
      emptyNoteFallback: 'No secret note configured.',
      editPinAndNote: 'Edit',
      lockAgain: 'Lock Again',
    },
    runner: {
      title: 'Combination Runner',
      subtitle: 'Local Web Worker recovery console',
      strategyLabel: 'Strategy',
      strategySequential: 'Sequential',
      strategyDictionary: 'Smart Search',
      speedLabel: 'Speed',
      speedLive: 'Live',
      speedMax: 'Max',
      speedEnclave: 'Enclave 80ms',
      targetLength: 'Length',
      autoLabel: 'Auto',
      digitsShort: (len) => `${len}d`,
      sixDigitWarningStart: '6-digit search spans ',
      sixDigitWarningMax:
        ' combinations — running at unthrottled Web Worker speed.',
      sixDigitWarningPaced: (modeLabel) =>
        ` combinations and takes longer in ${modeLabel} mode. Choose Max for instant worker throughput.`,
      statusReady: 'READY',
      statusRunning: 'RUNNING',
      statusPaused: 'PAUSED',
      statusMatched: 'MATCHED',
      statusExhausted: 'EXHAUSTED',
      statusWiped: 'WIPED',
      statusRateLimited: 'THROTTLED',
      statusStopped: 'STOPPED',
      phaseDictionary: 'Pass 1 · Common & Dates',
      phaseMainRange: (minStr, maxStr) => `Pass 2 · ${minStr}–${maxStr}`,
      phaseLeadingZero: (maxZeroStr) => `Pass 3 · 00…–${maxZeroStr}`,
      phaseSequential: 'Sequential pass',
      attemptsLabel: 'Attempts',
      rateLabel: 'Rate',
      elapsedLabel: 'Real time',
      simLockoutLabel: 'Phone lockout',
      runScript: 'Run Script',
      pause: 'Pause',
      resume: 'Resume',
      stop: 'Stop',
      reset: 'Reset',
      lockFirstHint: 'Lock the vault on the left before running the script.',
      matchedTitle: 'PIN Recovered & Vault Unlocked',
      foundPin: 'Found PIN',
      totalAttempts: 'Attempts',
      timeTaken: 'Real Time',
      simPhoneDelay: 'Phone Delay',
      wipedCardTitle: 'Attack Stopped: Vault Erased',
      wipedCardBody: (attempts, simTime) =>
        `Phone protection wiped the vault after ${attempts} attempts (${simTime} simulated lockout).`,
      rateLimitedCardTitle: 'Stopped by Hardware Rate Limit',
      rateLimitedCardBody: (attempts, simTime, estFull) =>
        `First ${attempts} attempts took ${simTime} simulated time. Full search would take ~${estFull}.`,
      exhaustedMessage: (total, len) =>
        `Exhausted all ${total} combinations for ${len} digits without a match.`,
      executionLogTitle: 'Console Log',
      awaitingExecution: 'Awaiting execution…',
      logVaultLocked: (len, protectedMode) =>
        `Vault locked (${len}d · ${protectedMode ? 'Phone Protection' : 'Unprotected'}).`,
      logManualUnlock: 'Vault unlocked manually.',
      logVaultWipedManual: 'Vault wiped after 10 failed attempts.',
      logStarted: (len, strategy, mode) =>
        `Started (${len}d · ${strategy} · ${mode})`,
      logPaused: (guess, attempts) => `Paused at ${guess} (${attempts} attempts)`,
      logResumed: 'Resumed.',
      logStopped: (attempts, ms) => `Stopped after ${attempts} attempts (${ms} ms)`,
      logExhausted: (attempts) => `Exhausted ${attempts} combinations.`,
      logWiped: (attempts, simTime) =>
        `WIPED: Erased after ${attempts} attempts (${simTime}).`,
      logRateLimited: (attempts, simTime) =>
        `THROTTLED: ${attempts} attempts (${simTime} simulated lockout).`,
      logMatched: (pin, attempts, ms) =>
        `MATCH: ${pin} (${attempts} attempts · ${ms} ms)`,
    },
    patternVault: {
      title: '3×3 Pattern Vault',
      subtitle: 'Authentic Android dot rules with mid-node validation',
      drawHint: 'Drag across 4 to 9 dots to set your pattern',
      hideLines: 'Hide line',
      showLines: 'Show line',
      presetL: 'L shape',
      presetZ: 'Z shape',
      randomBtn: 'Random',
      dotsCount: (len, space) => `${len} dots · ${space} patterns`,
      minDotsError: 'Connect at least 4 dots.',
      strengthReasons: {
        too_short: 'Needs at least 4 dots',
        common_shape: 'Common human shape (L / Z / C)',
        top_left_linear: 'Top-left linear trace',
        short_pattern: 'Short or predictable path',
        complex_pattern: 'Complex non-obvious path',
      },
      lockPatternBtn: 'Lock Pattern Vault',
      sealedTitle: 'Draw Pattern to Unlock',
      sealedOpenSubtitle: 'Draw manually or run the DFS solver in Module B',
      wrongPatternError: 'Incorrect pattern.',
      tooShortManualError: 'Connect at least 4 dots.',
      foundLabel: 'Path',
    },
    patternRunner: {
      title: 'Pattern DFS Runner',
      subtitle: 'Iterative Web Worker DFS (389,112 valid patterns total)',
      targetAll: 'All (4–9)',
      nodesShort: (len) => `${len}d`,
      phaseSmart: 'Pass 1 · Human Patterns',
      phaseDfs: 'Pass 2 · Exact DFS',
      foundPatternLabel: 'Found Pattern',
      exhaustedPatternMsg: (total) =>
        `Exhausted all ${total} valid patterns for this length without a match.`,
      lockFirstHint: 'Lock the 3×3 pattern vault on the left before starting.',
    },
    compare: {
      title: 'Side-by-Side Benchmark',
      subtitle: 'Compare two secrets using real Web Worker searches & Enclave estimates',
      variantA: 'Variant A',
      variantB: 'Variant B',
      typePin: 'Numeric PIN',
      typePattern: '3×3 Pattern',
      pinPlaceholder: '2–6 digits',
      patternPresetLabel: 'Pattern Dots',
      strategyLabel: 'Search Strategy',
      runBenchmark: 'Run Comparison',
      running: 'Benchmarking…',
      keyspaceLabel: 'Total Keyspace',
      attemptsLabel: 'Attempts',
      realTimeLabel: 'Browser Time',
      enclaveLabel: 'Enclave (80 ms)',
      strongerBadge: (mult, winner) => `${winner} is ${mult}× harder`,
      equalBadge: 'Equal keyspace difficulty',
      exportPng: 'Download PNG Card',
      auditTitle: 'Session Audit History',
      auditEmpty:
        'No recorded simulations yet. Run tests in PIN Lab or Pattern Lock to build your audit log.',
      exportJson: 'Export JSON',
      exportMd: 'Markdown (.md)',
      clearHistory: 'Clear',
      colTime: 'Time',
      colTarget: 'Target',
      colSpace: 'Keyspace',
      colOutcome: 'Outcome',
      colAttempts: 'Attempts',
      colDuration: 'Duration',
    },
    combinatorics: {
      title: 'Why Letters & Symbols Scale Exponentially (N^L)',
      descPrefix: 'Total combinations equal character pool size ',
      descMiddle: ' raised to length ',
      descCurrentLength: '. At ',
      descSuffix:
        ', expanding the alphabet plus hardware KDF (80 ms/guess) dramatically extends brute-force time.',
      formulaPrefix: 'Total',
      enclaveEstimateLabel: 'Enclave (80 ms)',
      tierNumeric: 'Numeric PIN',
      tierNumericCharset: '0–9',
      tierLowercase: 'Digits + Lowercase',
      tierLowercaseCharset: '0–9, a–z',
      tierAlphanumeric: 'Alphanumeric',
      tierAlphanumericCharset: '0–9, a–z, A–Z',
      tierSymbols: 'Full ASCII (+ Symbols)',
      tierSymbolsCharset: '94 printable chars',
      trillion: 'trillion',
      billion: 'billion',
    },
  },
}
