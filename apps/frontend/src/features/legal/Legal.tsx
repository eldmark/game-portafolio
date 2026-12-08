import { useEffect, useState } from 'react';
import { aboutProfile } from '@/lib/portfolio-fallback';
import { getConsent, getStoredSessionId, resetConsent, setConsent, type Consent } from '@/lib/consent';

export const LEGAL_UPDATED = 'December 8, 2026';

// Everything below describes what the code actually does: lib/consent.ts, lib/api.ts
// (trackVisit, logDialogue, endVisit, sendMessage) and the backend's rate limiter.
// Change the text whenever that code changes.

function PrivacyText() {
  return (
    <>
      <p>
        This is the personal portfolio of {aboutProfile.name}, who is responsible for the data described here. Questions or
        requests: <a href={`mailto:${aboutProfile.email}`}>{aboutProfile.email}</a>.
      </p>
      <h4>Analytics, only if you accept</h4>
      <p>If you accept analytics, the portfolio records:</p>
      <ul>
        <li>a random session ID created in your browser, not linked to your name or to any account;</li>
        <li>whether you used Recruiter Mode and how long the visit lasted;</li>
        <li>your device type, from the first 80 characters of your browser&apos;s user agent;</li>
        <li>which sections of the room you opened (for example &ldquo;projects&rdquo; or &ldquo;mailbox&rdquo;).</li>
      </ul>
      <p>
        These numbers show which parts of the portfolio are useful, so I can improve it. If you decline, none of this is
        sent and the portfolio works the same.
      </p>
      <h4>What is never collected</h4>
      <p>
        No advertising or third-party analytics, no tracking cookies, no fingerprinting and no location. The name tag you
        give your character stays in your browser.
      </p>
      <h4>Contact form</h4>
      <p>
        If you write through the mailbox, your name, email and message are stored in the portfolio database and delivered
        to my inbox through Resend, an email delivery service. I use them only to reply.
      </p>
      <h4>Security logs</h4>
      <p>
        To stop abuse, the API counts requests per IP address in memory for up to an hour; these counters are never written to disk.
        The hosting server may keep standard access logs (IP address, time, page) for security and troubleshooting. They
        are not used for analytics.
      </p>
      <h4>Your choices</h4>
      <p>
        You can withdraw consent at any time with the button on this card; it also deletes the session ID from your
        browser. To see or delete the data of a session, or a message you sent, email me with the session ID shown here
        or the address you wrote from, and I will remove it.
      </p>
      <p>
        Stored in your browser: your consent choice, the session ID (only if you accepted), your character name and your volume levels.
      </p>
    </>
  );
}

function TermsText() {
  return (
    <>
      <p>
        This site shows my work as a software engineer. You are welcome to explore it, share links to it and use it to
        evaluate me for a role.
      </p>
      <ul>
        <li>
          The text, images and 3D scenes of this site are mine unless marked otherwise. The code of each project follows
          the license in its own repository.
        </li>
        <li>Please don&apos;t copy the site&apos;s design or assets wholesale, or send automated traffic that slows it down.</li>
        <li>Don&apos;t use the contact form for spam or advertising.</li>
        <li>
          Names and logos of third parties (NASA Space Apps, AWS, Universidad del Valle de Guatemala, the Quetzpaciales
          team and others) belong to their owners. Mentioning them describes my participation and does not imply
          endorsement.
        </li>
        <li>
          The site is provided as is. Links to external sites and live demos are outside my control and may change or go
          offline.
        </li>
      </ul>
      <p>If these terms or the privacy notice change, the date below changes too.</p>
    </>
  );
}

/** Full text, used in the consent dialog and in the landing card. */
export function LegalText({ open = false }: { open?: boolean }) {
  return (
    <div className="legal-text">
      <details open={open}>
        <summary>Privacy &amp; analytics</summary>
        <PrivacyText />
      </details>
      <details>
        <summary>Terms of use</summary>
        <TermsText />
      </details>
      <p className="legal-updated">Last updated {LEGAL_UPDATED}</p>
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
  const consent = useConsent();
  const sessionId = consent === 'accepted' ? getStoredSessionId() : null;

  return (
    <section aria-labelledby="legal-title" className="legal-card" id="legal">
      <div className="legal-card-head">
        <p className="eyebrow">Terms &amp; privacy</p>
        <h2 id="legal-title">What this portfolio records, and why</h2>
        <p>
          Anonymous visit statistics, only if you accept them; your messages, only if you write. No ads, no third-party
          trackers.
        </p>
        <div className="legal-consent">
          <span className={`legal-status is-${consent ?? 'unset'}`}>
            {consent === 'accepted' ? 'Analytics on' : consent === 'declined' ? 'Analytics off' : 'No choice yet'}
          </span>
          {consent === 'accepted' ? (
            <button className="legal-button" onClick={() => setConsent('declined')} type="button">
              Withdraw consent
            </button>
          ) : (
            <button className="legal-button" onClick={() => setConsent('accepted')} type="button">
              Allow analytics
            </button>
          )}
          {consent ? (
            <button className="legal-link" onClick={resetConsent} type="button">
              Ask me again
            </button>
          ) : null}
        </div>
        {sessionId ? (
          <p className="legal-session">
            Your session ID: <code>{sessionId}</code>
          </p>
        ) : null}
      </div>
      <LegalText />
    </section>
  );
}
