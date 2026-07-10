/**
 * App — root router. All authenticated pages are lazy-loaded (PRD §8).
 */

import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const RepairsPage = lazy(() => import('./pages/RepairsPage'))
const RepairFormPage = lazy(() => import('./pages/RepairFormPage'))
const InventoryPage = lazy(() => import('./pages/InventoryPage'))
const ClientsPage = lazy(() => import('./pages/ClientsPage'))
const InvoicePage = lazy(() => import('./pages/InvoicePage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

function PageLoader() {
  return (
    <div className="page-loader">
      <div className="spinner" />
    </div>
  )
}

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          className: 'toaster',
          style: {
            background: 'var(--color-surface)',
            color: 'var(--color-text)',
            border: '1px solid var(--color-border)',
            borderRadius: '10px',
            fontSize: '14px',
          },
        }}
      />
      <HashRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="/repairs" element={<RepairsPage />} />
              <Route path="/repairs/new" element={<RepairFormPage />} />
              <Route path="/repairs/edit/:id" element={<RepairFormPage />} />
              <Route path="/inventory" element={<InventoryPage />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/invoice/:id" element={<InvoicePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </HashRouter>
    </>
  )
}
