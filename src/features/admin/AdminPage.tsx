import { NavLink, Route, Routes } from 'react-router'
import { UsersAdmin } from './UsersAdmin'
import { GroupsAdmin } from './GroupsAdmin'
import { SlotsAdmin } from './SlotsAdmin'

const TABS = [
  { to: '/admin', label: 'Utenti e permessi' },
  { to: '/admin/tag', label: 'Tag istruttori' },
  { to: '/admin/fasce', label: 'Orari' },
]

export function AdminPage() {
  return (
    <>
      <h1 className="h1">Amministrazione</h1>
      <nav className="flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end className={({ isActive }) => `chip min-h-10 px-4 ${isActive ? 'bg-brand text-white' : ''}`}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<UsersAdmin />} />
        <Route path="tag" element={<GroupsAdmin />} />
        <Route path="fasce" element={<SlotsAdmin />} />
      </Routes>
    </>
  )
}
