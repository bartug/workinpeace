import { Link } from 'react-router-dom'

export default function BackToHub() {
  return (
    <Link
      to="/"
      className="glass rounded-full px-4 py-2 text-xs font-light tracking-widest text-white/50 hover:text-white/80 hover:bg-white/10 transition-all duration-300 no-select"
    >
      ← Hub
    </Link>
  )
}
