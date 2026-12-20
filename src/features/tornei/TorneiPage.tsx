import { Route, Routes } from 'react-router'
import { TournamentList } from './TournamentList'
import { TournamentDetail } from './TournamentDetail'
import { GamePage } from './GamePage'
import { TournamentForm } from './TournamentForm'
import { ImportPage } from './ImportPage'
import { RegistrationsPage } from './RegistrationsPage'

export function TorneiPage() {
  return (
    <Routes>
      <Route index element={<TournamentList />} />
      <Route path="nuovo" element={<TournamentForm />} />
      <Route path=":id" element={<TournamentDetail />} />
      <Route path=":id/modifica" element={<TournamentForm />} />
      <Route path=":id/importa" element={<ImportPage />} />
      <Route path=":id/iscritti" element={<RegistrationsPage />} />
      <Route path=":id/partita/:gameId" element={<GamePage />} />
    </Routes>
  )
}
