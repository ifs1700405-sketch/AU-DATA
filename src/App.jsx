import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import Splash from './pages/Splash'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import BuyAirtime from './pages/BuyAirtime'
import BuyData from './pages/BuyData'
import FundWallet from './pages/FundWallet'
import Transactions from './pages/Transactions'
import Profile from './pages/Profile'
import PinConfirmation from './pages/PinConfirmation'
import AdminDashboard from './pages/AdminDashboard'
import SupportCenter from './pages/SupportCenter'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import TransactionResult from './pages/TransactionResult'
import TransactionDetails from './pages/TransactionDetails'
import CableTV from './pages/CableTV'
import Electricity from './pages/Electricity'
import AirtimeToCash from './pages/AirtimeToCash'
import DeveloperAPI from './pages/DeveloperAPI'

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-center" />
        <Routes>
          <Route path="/" element={<Splash />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/buy-airtime" element={<BuyAirtime />} />
          <Route path="/buy-data" element={<BuyData />} />
          <Route path="/cable-tv" element={<CableTV />} />
          <Route path="/electricity" element={<Electricity />} />
          <Route path="/airtime-to-cash" element={<AirtimeToCash />} />
          <Route path="/fund-wallet" element={<FundWallet />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/transactions/:id" element={<TransactionDetails />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/pin-confirmation" element={<PinConfirmation />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/support" element={<SupportCenter />} />
          <Route path="/developer-api" element={<DeveloperAPI />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/transaction-result" element={<TransactionResult />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </AuthProvider>
  )
}

export default App