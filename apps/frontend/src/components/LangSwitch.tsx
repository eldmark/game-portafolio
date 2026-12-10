import { languages, setLang, useLang, useTranslation, type Lang } from '@/i18n';

/** Compact "EN | ES" toggle. `variant` only changes the colors, see .lang-switch in globals.css. */
export function LangSwitch({ variant = 'paper', className = '' }: { variant?: 'paper' | 'hud'; className?: string }) {
  const lang = useLang();
  const { t } = useTranslation();

  return (
    <div aria-label={t('lang.label')} className={`lang-switch lang-switch-${variant} ${className}`.trim()} role="group">
      {languages.map((code: Lang) => (
        <button
          aria-pressed={lang === code}
          key={code}
          lang={code}
          onClick={() => setLang(code)}
          title={t('lang.switchTo', { language: t(`lang.${code}`), lng: code })}
          type="button"
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
