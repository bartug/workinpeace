interface AutoModeToggleProps {
  isAuto: boolean
  onToggle: () => void
}

export default function AutoModeToggle({ isAuto, onToggle }: AutoModeToggleProps) {
  return (
    <button
      onClick={onToggle}
      title={isAuto ? 'Exit Zen Mode (Z)' : 'Enter Zen Mode (Z)'}
      className={`
        glass rounded-full px-4 py-2 text-xs font-light tracking-widest transition-all duration-300 no-select
        ${isAuto
          ? 'bg-white/15 text-white border-white/30'
          : 'text-white/50 hover:text-white/80 hover:bg-white/10'
        }
      `}
    >
      {isAuto ? '✦ ZEN MODE' : '○ ZEN MODE'}
    </button>
  )
}
