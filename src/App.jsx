import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Members from './pages/Members';
import Payments from './pages/Payments';
import Loans from './pages/Loans';
import Reports from './pages/Reports';
import LoanUpdate from './pages/LoanUpdate';
import ExistingLoanMember from './pages/ExistingLoanMember';
import PaymentCollection from './pages/PaymentCollection';
import MemberSummary from './pages/MemberSummary';
import ReceiptHistory from './pages/ReceiptHistory';

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />

      <Route path="/dashboard" element={
        <ProtectedRoute>
          <DashboardLayout><Dashboard /></DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/members" element={
        <ProtectedRoute>
          <DashboardLayout><Members /></DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/payments" element={
        <ProtectedRoute>
          <DashboardLayout><Payments /></DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/loans" element={
        <ProtectedRoute>
          <DashboardLayout><Loans /></DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/loan-update" element={
        <ProtectedRoute>
          <DashboardLayout><LoanUpdate /></DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/existing-loan-member" element={
        <ProtectedRoute>
          <DashboardLayout><ExistingLoanMember /></DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/payment-collection" element={
        <ProtectedRoute>
          <DashboardLayout><PaymentCollection /></DashboardLayout>
        </ProtectedRoute>
      } />

      {/* Kept for anyone with the old URL bookmarked */}
      <Route path="/penalty-collection" element={<Navigate to="/payment-collection" replace />} />

      <Route path="/member-summary" element={
        <ProtectedRoute>
          <DashboardLayout><MemberSummary /></DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/receipt-history" element={
        <ProtectedRoute>
          <DashboardLayout><ReceiptHistory /></DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/reports" element={
        <ProtectedRoute>
          <DashboardLayout><Reports /></DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
