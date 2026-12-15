import { Route, Routes } from 'react-router'
import { TournamentList } from './TournamentList'
import { TournamentDetail } from './TournamentDetail'
import { GamePage } from './GamePage'
import { TournamentForm } from './TournamentForm'

export function TorneiPage() {
  return (
    <Routes>
      <Route index element={<TournamentList />} />
      <Route path="nuovo" element={<TournamentForm />} />
      <Route path=":id" element={<TournamentDetail />} />
      <Route path=":id/modifica" element={<TournamentForm />} />
      <Route path=":id/partita/:gameId" element={<GamePage />} />
    </Routes>
  )
}
