import { createHashRouter, Navigate, RouterProvider } from 'react-router'
import { AuthProvider } from './lib/auth'
import { Layout } from './components/Layout'
import { RequireSection } from './components/RequireSection'
import { LoginPage } from './features/auth/LoginPage'
import { HomePage } from './features/home/HomePage'
import { PresenzePage } from './features/presenze/PresenzePage'
import { DidatticaPage } from './features/didattica/DidatticaPage'
import { DatabasePage } from './features/database/DatabasePage'
import { TorneiPage } from './features/tornei/TorneiPage'
import { AdminPage } from './features/admin/AdminPage'
import { PrivacyPage } from './features/privacy/PrivacyPage'
import { RolesPage } from './features/demo/RolesPage'

const router = createHashRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/privacy', element: <PrivacyPage /> },
  { path: '/ruoli', element: <RolesPage /> },
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'presenze', element: <RequireSection section="presenze"><PresenzePage /></RequireSection> },
      { path: 'didattica/*', element: <RequireSection section="didattica"><DidatticaPage /></RequireSection> },
      { path: 'database/*', element: <RequireSection section="database"><DatabasePage /></RequireSection> },
      { path: 'tornei/*', element: <RequireSection section="tornei"><TorneiPage /></RequireSection> },
      { path: 'admin/*', element: <RequireSection section="admin"><AdminPage /></RequireSection> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

export function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
