import { useTranslation } from '@/i18n';
import { useAudioSettings, type AudioChannel } from '@/lib/audio-settings';

const channels: AudioChannel[] = ['music', 'effects', 'ambience'];

/** Three sliders, one per audio channel; levels persist in this browser. */
export function VolumeMixer({ className = '' }: { className?: string }) {
  const levels = useAudioSettings();
  const { t } = useTranslation();
  return (
    <div className={`volume-mixer ${className}`.trim()} role="group" aria-label={t('mixer.label')}>
      {channels.map((channel) => {
        const value = Math.round(levels[channel] * 100);
        return (
          <label key={channel}>
            <span>{t(`mixer.${channel}`)}</span>
            <input
              aria-valuetext={`${value}%`}
              max={100}
              min={0}
              onChange={(event) => levels.setLevel(channel, Number(event.target.value) / 100)}
              step={5}
              style={{ '--level': `${value}%` } as React.CSSProperties}
              type="range"
              value={value}
            />
            <output>{value}</output>
          </label>
        );
      })}
    </div>
  );
}
