import { Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Hub from './components/Hub'
import { coloringRoutes } from './routes/coloring'

function RouteLoadingFallback() {
  return <div>Cargando… / Loading…</div>
}

export default function App() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route path="/" element={<Hub />} />
        {coloringRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
      </Routes>
    </Suspense>
  )
}
