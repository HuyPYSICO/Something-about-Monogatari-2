import { WATCH_ORDERS, type WatchOrderId } from '../data/monogatari-catalog';
import { getUiText, WATCH_ORDER_TRANSLATIONS_EN, type UiLanguage } from '../lib/i18n';

interface WatchOrderSwitcherProps {
  value: WatchOrderId;
  lang: UiLanguage;
  onChange: (order: WatchOrderId) => void;
  compact?: boolean;
}

export function WatchOrderSwitcher({
  value,
  lang,
  onChange,
  compact = false,
}: WatchOrderSwitcherProps) {
  const t = getUiText(lang);
  const rawActive = WATCH_ORDERS.find((o) => o.id === value) ?? WATCH_ORDERS[0];
  const activeInfo =
    lang === 'en' ? { ...rawActive, ...WATCH_ORDER_TRANSLATIONS_EN[rawActive.id] } : rawActive;

  if (compact) {
    return (
      <div className="space-y-2">
        <div className="text-xs font-mono text-[#F5F5F0]/60">{t.orderSection.autoNextTitle}</div>
        <div
          role="tablist"
          aria-label={t.orderSection.title}
          className="grid grid-cols-3 rounded-lg overflow-hidden border border-[#F5F5F0]/15 bg-[#0D0D0D] p-1 gap-1"
        >
          {WATCH_ORDERS.map((order) => {
            const selected = order.id === value;
            const localized =
              lang === 'en' ? WATCH_ORDER_TRANSLATIONS_EN[order.id] : order;
            const compactLabel =
              lang === 'vi' && order.id === 'chronological'
                ? 'Niên đại'
                : localized.shortName;
            return (
              <button
                key={order.id}
                role="tab"
                aria-selected={selected}
                aria-label={localized.name}
                type="button"
                onClick={() => onChange(order.id)}
                className={`relative px-1.5 py-2 rounded-md text-[11px] font-medium transition-all duration-200 whitespace-nowrap cursor-pointer border ${
                  selected
                    ? 'bg-gradient-to-b from-[#1F1F1F] to-[#121212] text-[#F5F5F0] font-semibold border-[#E0A800]/75 shadow-[0_2px_10px_rgba(0,0,0,0.45)]'
                    : 'border-transparent text-[#F5F5F0]/65 hover:text-[#F5F5F0] hover:bg-[#191919]'
                }`}
              >
                {compactLabel}
                {selected && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2.5 bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#D90429] via-[#E0A800] to-[#D90429]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <section
      id="watch-order-section"
      aria-labelledby="watch-order-heading"
      className="border-y border-[#F5F5F0]/12 bg-[#0F0F0F] py-8"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-6">
          <div>
            <p className="text-xs font-mono tracking-wider text-[#E0A800] mb-2">
              {t.orderSection.kicker}
            </p>
            <h2 id="watch-order-heading" className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F5F0]">
              {t.orderSection.title}
            </h2>
          </div>
          <p className="max-w-xl text-sm text-[#F5F5F0]/70 leading-relaxed">
            {activeInfo.description}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t.orderSection.title}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {WATCH_ORDERS.map((order, idx) => {
            const selected = order.id === value;
            const localized =
              lang === 'en' ? WATCH_ORDER_TRANSLATIONS_EN[order.id] : order;
            return (
              <button
                key={order.id}
                role="tab"
                aria-selected={selected}
                type="button"
                onClick={() => onChange(order.id)}
                className={`relative overflow-hidden text-left p-5 rounded-lg border transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-[#E0A800] ${
                  selected
                    ? 'bg-gradient-to-br from-[#1B1B1B] via-[#141414] to-[#111111] text-[#F5F5F0] border-[#E0A800]/75 shadow-[0_12px_28px_rgba(0,0,0,0.45)]'
                    : 'bg-[#141414] text-[#F5F5F0] border-[#F5F5F0]/15 hover:border-[#F5F5F0]/45 hover:bg-[#191919]'
                }`}
              >
                {selected && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#D90429] via-[#E0A800] to-[#F5F5F0]/60"
                  />
                )}
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="font-mono text-xs font-semibold text-[#F5F5F0]/75">
                    0{idx + 1} · {localized.badge}
                  </span>
                  <span
                    className={`font-mono text-xs ${
                      selected ? 'text-[#E0A800] font-semibold' : 'text-[#F5F5F0]/45'
                    }`}
                  >
                    {selected ? t.orderSection.active : t.orderSection.select}
                  </span>
                </div>
                <div className="font-display text-xl font-semibold leading-snug mb-1.5 text-[#F5F5F0]">
                  {localized.name}
                </div>
                <p className={`text-xs leading-relaxed ${selected ? 'text-[#F5F5F0]/80' : 'text-[#F5F5F0]/65'}`}>
                  {localized.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
