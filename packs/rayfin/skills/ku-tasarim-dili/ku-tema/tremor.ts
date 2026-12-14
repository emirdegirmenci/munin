/**
 * Tremor v3 bağdaştırıcısı.
 * Tremor `colors` prop'una temel Tailwind rengi olmayan bir ad verilince (ör. "kublue") ton eki olmadan
 * sınıf üretir: bg-kublue, fill-kublue, stroke-kublue, text-kublue ... Bu renkler tailwind.css'teki
 * @theme bloğunda (--color-kublue ...) tanımlı; sınıflar çalışma anında üretildiği için Tailwind
 * girişinizde @source inline(...) ile güvenceye alın (README). Marka (tremor-brand) rengi KU kırmızısıdır.
 */
export const kuTremorColors = ['kublue', 'kuteal', 'kuamber', 'kuviolet', 'kured', 'kugold', 'kunavy'];

/** tailwind girişine eklenecek güvenli liste satırı */
export const kuTremorSafelist =
  "@source inline('{bg,fill,stroke,text,border,ring}-{kublue,kuteal,kuamber,kuviolet,kured,kugold,kunavy}');";

/**
 * Bazı Tremor bileşenleri (ProgressBar, CategoryBar, Badge) TypeScript'te yalnız temel Tailwind renk adını kabul eder.
 * Onlar için temel adları kullanın ve Tailwind girişinizde bu adları KU'ya eşleyin:
 * blue → #1b64be, cyan → #1bc5bd, amber → #f2a600, violet → #6a4ce2, rose/red → #a6192e, emerald → #2e8540 (durum).
 * Örnek: src/styles/tremor.css'teki @theme { --color-blue-500: #1b64be; ... } blokları.
 */
export const kuTremorBaseColors = ['blue', 'cyan', 'amber', 'violet', 'rose'] as const;
