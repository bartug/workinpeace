import { Link } from 'react-router-dom'
import { GAMES } from '../registry/games'
import type { GameConfig } from '../types/game'

function FeaturedCard({ game }: { game: GameConfig }) {
  return (
    <Link
      to={game.path}
      className="group block glass rounded-2xl p-8 transition-all duration-300 hover:scale-[1.02] hover:bg-white/10 no-select animate-fade-in relative overflow-hidden"
    >
      {/* Glow background */}
      <div
        className="absolute inset-0 pointer-events-none opacity-30 group-hover:opacity-50 transition-opacity duration-500"
        style={{
          background: 'radial-gradient(ellipse at 30% 50%, rgba(255,180,60,0.15) 0%, transparent 70%)',
        }}
      />
      <div className="relative z-10 flex flex-col sm:flex-row items-start gap-6">
        <div className="text-7xl animate-float shrink-0">{game.emoji}</div>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-white font-medium text-2xl">{game.title}</h2>
            <span className="text-[10px] tracking-[0.2em] uppercase bg-amber-500/20 text-amber-300/80 px-2 py-0.5 rounded-full font-medium">
              featured
            </span>
          </div>
          <p className="text-white/40 text-xs tracking-wider mb-3 font-light">{game.mood}</p>
          <p className="text-white/60 text-sm font-light leading-relaxed max-w-md">
            {game.description}
          </p>
          <div className="mt-4 flex items-center gap-2 text-amber-400/40 text-sm group-hover:text-amber-400/80 transition-colors">
            <span>Play now</span>
            <span>→</span>
          </div>
        </div>
      </div>
    </Link>
  )
}

function GameCard({ game }: { game: GameConfig }) {
  return (
    <Link
      to={game.path}
      className="group block glass rounded-2xl p-6 transition-all duration-300 hover:scale-105 hover:bg-white/10 no-select animate-fade-in"
    >
      <div className="text-5xl mb-4 animate-float">{game.emoji}</div>
      <h2 className="text-white font-medium text-lg mb-1">{game.title}</h2>
      <p className="text-white/40 text-xs tracking-wider mb-3 font-light">{game.mood}</p>
      <p className="text-white/60 text-sm font-light leading-relaxed">{game.description}</p>
      <div className="mt-4 flex items-center gap-2 text-white/30 text-xs group-hover:text-white/60 transition-colors">
        <span>Enter</span>
        <span>→</span>
      </div>
    </Link>
  )
}

function ComingSoonCard() {
  return (
    <div className="glass rounded-2xl p-6 opacity-40 no-select">
      <div className="text-5xl mb-4 opacity-50">✨</div>
      <h2 className="text-white font-medium text-lg mb-1">More coming soon</h2>
      <p className="text-white/40 text-xs tracking-wider mb-3 font-light">Peace • Rest • Flow</p>
      <p className="text-white/60 text-sm font-light leading-relaxed">
        Camp fires, mountain hikes, snowfall — new experiences on the way.
      </p>
    </div>
  )
}

export default function HubPage() {
  const [featured, ...rest] = GAMES

  return (
    <div className="w-full h-full overflow-auto bg-[#0a1628] relative">
      {/* Ambient background gradient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 20% 50%, rgba(34,197,94,0.06) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(125,211,252,0.06) 0%, transparent 60%)',
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto px-6 py-16">
        {/* Header */}
        <header className="mb-16 animate-fade-in">
          <p className="text-white/30 text-sm tracking-[0.3em] font-light uppercase mb-4">
            Work in Peace
          </p>
          <h1 className="text-white text-4xl font-light mb-4 leading-tight">
            Take a breath.
            <br />
            <span className="text-white/50">The work can wait a moment.</span>
          </h1>
          <p className="text-white/35 text-base font-light max-w-md leading-relaxed">
            Gentle, infinite experiences designed to reset your mind between tasks.
            Open one beside your work and let it run.
          </p>
        </header>

        {/* Featured game — Oasis Builder */}
        <section className="mb-10">
          <FeaturedCard game={featured} />
        </section>

        {/* Rest of games */}
        <section>
          <p className="text-white/25 text-xs tracking-[0.2em] uppercase mb-6 font-light">
            More spaces
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rest.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
            <ComingSoonCard />
          </div>
        </section>

        {/* ── Zen Mode Promo Section ────────────────────────── */}
        <section className="mt-20 mb-8 animate-fade-in">
          <div
            className="glass rounded-3xl p-8 sm:p-12 relative overflow-hidden"
          >
            {/* Decorative glow */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse at 70% 40%, rgba(139,92,246,0.08) 0%, transparent 60%), radial-gradient(ellipse at 20% 80%, rgba(251,191,36,0.06) 0%, transparent 50%)',
              }}
            />

            <div className="relative z-10">
              {/* Top label */}
              <div className="flex items-center gap-3 mb-6">
                <div className="w-2 h-2 rounded-full bg-violet-400/60 animate-pulse" />
                <p className="text-violet-300/60 text-xs tracking-[0.25em] uppercase font-light">
                  Zen Mode
                </p>
              </div>

              <h2 className="text-white/90 text-2xl sm:text-3xl font-light mb-4 leading-snug">
                Put it on your side screen.
                <br />
                <span className="text-white/40">Let nature do the rest.</span>
              </h2>

              <p className="text-white/35 text-sm sm:text-base font-light max-w-lg leading-relaxed mb-8">
                Press Z in any game to activate Zen Mode. The game plays itself
                — your character rides, skis, climbs or sits by the campfire.
                Lo-fi ambient music fills the room. You focus on your work,
                nature keeps you company.
              </p>

              {/* Feature pills */}
              <div className="flex flex-wrap gap-3 mb-8">
                {[
                  { icon: '🎵', text: 'Procedural lo-fi music' },
                  { icon: '🌅', text: 'Day & night cycle' },
                  { icon: '♾️', text: 'Runs forever' },
                  { icon: '🔇', text: 'No notifications, no scores' },
                  { icon: '🎸', text: 'Campfire guitar sessions' },
                  { icon: '⭐', text: 'Stargazing at night' },
                ].map((pill) => (
                  <div
                    key={pill.text}
                    className="flex items-center gap-2 bg-white/5 rounded-full px-3 py-1.5"
                  >
                    <span className="text-sm">{pill.icon}</span>
                    <span className="text-white/40 text-xs font-light">{pill.text}</span>
                  </div>
                ))}
              </div>

              {/* Visual rhythm — three "screens" */}
              <div className="grid grid-cols-3 gap-3 max-w-md">
                {[
                  { emoji: '🏕️', label: 'Camp fire', sub: 'guitar & stargazing' },
                  { emoji: '🚴', label: 'Bike ride', sub: 'village roads' },
                  { emoji: '⛷️', label: 'Ski run', sub: 'fresh powder' },
                ].map((sc) => (
                  <div key={sc.label} className="bg-white/5 rounded-xl p-3 text-center">
                    <div className="text-2xl mb-1">{sc.emoji}</div>
                    <p className="text-white/50 text-[10px] font-medium tracking-wide">{sc.label}</p>
                    <p className="text-white/25 text-[9px] font-light">{sc.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-12 text-white/20 text-xs font-light text-center tracking-wider">
          All spaces run forever • No game over • Just peace
        </footer>
      </div>
    </div>
  )
}
