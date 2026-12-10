import { useEffect, useState } from 'react';
import { Trans } from 'react-i18next';
import { useLang, useTranslation } from '@/i18n';
import { aboutProfile } from '@/lib/portfolio-fallback';
import { getConsent, getStoredSessionId, resetConsent, setConsent, type Consent } from '@/lib/consent';

export const LEGAL_UPDATED = new Date(Date.UTC(2026, 11, 8));

// Everything below describes what the code actually does: lib/consent.ts, lib/api.ts
// (trackVisit, logDialogue, endVisit, sendMessage) and the backend's rate limiter.
// Change the text whenever that code changes.

function PrivacyText() {
  const { t } = useTranslation();
  return (
    <>
      <p>
        <Trans
          components={{ mail: <a href={`mailto:${aboutProfile.email}`} /> }}
          i18nKey="legal.privacy.intro"
          values={{ name: aboutProfile.name, email: aboutProfile.email }}
        />
      </p>
      <h4>{t('legal.privacy.analyticsH')}</h4>
      <p>{t('legal.privacy.analyticsLead')}</p>
      <ul>
        <li>{t('legal.privacy.a1')}</li>
        <li>{t('legal.privacy.a2')}</li>
        <li>{t('legal.privacy.a3')}</li>
        <li>{t('legal.privacy.a4')}</li>
      </ul>
      <p>{t('legal.privacy.analyticsWhy')}</p>
      <h4>{t('legal.privacy.neverH')}</h4>
      <p>{t('legal.privacy.never')}</p>
      <h4>{t('legal.privacy.contactH')}</h4>
      <p>{t('legal.privacy.contact')}</p>
      <h4>{t('legal.privacy.logsH')}</h4>
      <p>{t('legal.privacy.logs')}</p>
      <h4>{t('legal.privacy.choicesH')}</h4>
      <p>{t('legal.privacy.choices')}</p>
      <p>{t('legal.privacy.stored')}</p>
    </>
  );
}

function TermsText() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t('legal.terms.intro')}</p>
      <ul>
        {(['t1', 't2', 't3', 't4', 't5'] as const).map((key) => (
          <li key={key}>{t(`legal.terms.${key}`)}</li>
        ))}
      </ul>
      <p>{t('legal.terms.outro')}</p>
    </>
  );
}

/** Full text, used in the consent dialog and in the landing card. */
export function LegalText({ open = false }: { open?: boolean }) {
  const { t } = useTranslation();
  const lang = useLang();
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(LEGAL_UPDATED);
  return (
    <div className="legal-text">
      <details open={open}>
        <summary>{t('legal.privacyTitle')}</summary>
        <PrivacyText />
      </details>
      <details>
        <summary>{t('legal.termsTitle')}</summary>
        <TermsText />
      </details>
      <p className="legal-updated">{t('legal.updated', { date })}</p>
    </div>
  );
}

function useConsent() {
  const [consent, setState] = useState<Consent>(() => getConsent());
  useEffect(() => {
    const sync = () => setState(getConsent());
    window.addEventListener('portfolio-consent', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('portfolio-consent', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return consent;
}

/** Card at the bottom of the landing: a short summary, the full text and the consent switch. */
export function LegalCard() {
  const { t } = useTranslation();
  const consent = useConsent();
  const sessionId = consent === 'accepted' ? getStoredSessionId() : null;

  return (
    <section aria-labelledby="legal-title" className="legal-card" id="legal">
      <div className="legal-card-head">
        <p className="eyebrow">{t('legal.eyebrow')}</p>
        <h2 id="legal-title">{t('legal.title')}</h2>
        <p>{t('legal.summary')}</p>
        <div className="legal-consent">
          <span className={`legal-status is-${consent ?? 'unset'}`}>
            {consent === 'accepted' ? t('legal.on') : consent === 'declined' ? t('legal.off') : t('legal.unset')}
          </span>
          {consent === 'accepted' ? (
            <button className="legal-button" onClick={() => setConsent('declined')} type="button">
              {t('legal.withdraw')}
            </button>
          ) : (
            <button className="legal-button" onClick={() => setConsent('accepted')} type="button">
              {t('legal.allow')}
            </button>
          )}
          {consent ? (
            <button className="legal-link" onClick={resetConsent} type="button">
              {t('legal.askAgain')}
            </button>
          ) : null}
        </div>
        {sessionId ? (
          <p className="legal-session">
            {t('legal.session')} <code>{sessionId}</code>
          </p>
        ) : null}
      </div>
      <LegalText />
    </section>
  );
}
