import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { GAMES } from './registry/games'
import HubPage from './pages/HubPage'

// Create lazy components once outside render (stable references)
const lazyGames = GAMES.map((game) => ({
  ...game,
  LazyComponent: lazy(game.component),
}))

function LoadingScreen() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-[#0a1628]">
      <div className="text-center">
        <div className="text-4xl mb-4 animate-float">🌿</div>
        <p className="text-white/40 text-sm font-light tracking-widest">loading...</p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<HubPage />} />
          {lazyGames.map(({ id, path, LazyComponent }) => (
            <Route key={id} path={path} element={<LazyComponent />} />
          ))}
          <Route path="*" element={<HubPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
