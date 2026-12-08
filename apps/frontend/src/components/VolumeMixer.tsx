import { useAudioSettings, type AudioChannel } from '@/lib/audio-settings';

const channels: { id: AudioChannel; label: string }[] = [
  { id: 'music', label: 'Music' },
  { id: 'effects', label: 'Effects' },
  { id: 'ambience', label: 'Ambience' },
];

/** Three sliders, one per audio channel; levels persist in this browser. */
export function VolumeMixer({ className = '' }: { className?: string }) {
  const levels = useAudioSettings();
  return (
    <div className={`volume-mixer ${className}`.trim()} role="group" aria-label="Volume">
      {channels.map((channel) => {
        const value = Math.round(levels[channel.id] * 100);
        return (
          <label key={channel.id}>
            <span>{channel.label}</span>
            <input
              aria-valuetext={`${value}%`}
              max={100}
              min={0}
              onChange={(event) => levels.setLevel(channel.id, Number(event.target.value) / 100)}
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
