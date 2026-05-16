interface SoundToggleProps {
  isPlaying: boolean
  onToggle: () => void
}

export default function SoundToggle({ isPlaying, onToggle }: SoundToggleProps) {
  return (
    <button
      onClick={onToggle}
      title={isPlaying ? 'Mute ambient sound' : 'Play ambient sound'}
      className="glass rounded-full w-9 h-9 flex items-center justify-center text-base text-white/50 hover:text-white/80 hover:bg-white/10 transition-all duration-300 no-select"
    >
      {isPlaying ? '♪' : '♩'}
    </button>
  )
}
