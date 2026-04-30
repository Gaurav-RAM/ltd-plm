import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntdApp } from 'antd';
import { AuthProvider } from './context/AuthContext';
import MessageBridge from './components/MessageBridge';
import AppLayout from './components/Layout/AppLayout';
import VendorLayout from './components/Layout/VendorLayout';
import ProtectedRoute from './components/Layout/ProtectedRoute';
import FeatureRoute from './components/Layout/FeatureRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import StyleListPage from './pages/StyleListPage';
import StyleDetailPage from './pages/StyleDetailPage';
import ApprovalsPage from './pages/ApprovalsPage';
import UserManagementPage from './pages/UserManagementPage';
import SeasonListPage from './pages/SeasonListPage';
import SeasonCostingRollupPage from './pages/SeasonCostingRollupPage';
import FabricLibraryPage from './pages/FabricLibraryPage';
import FabricDetailPage from './pages/FabricDetailPage';
import TrimLibraryPage from './pages/TrimLibraryPage';
import TrimDetailPage from './pages/TrimDetailPage';
import ArtworkLibraryPage from './pages/ArtworkLibraryPage';
import ArtworkDetailPage from './pages/ArtworkDetailPage';
import MillListPage from './pages/MillListPage';
import MillDetailPage from './pages/MillDetailPage';
import VendorListPage from './pages/VendorListPage';
import VendorPortalDashboard from './pages/VendorPortalDashboard';
import VendorStyleView from './components/Vendor/VendorStyleView';
import CostQuoteForm from './components/Vendor/CostQuoteForm';
import SampleTab from './components/Sample/SampleTab';
import ColorListPage from './pages/ColorListPage';
import ImportPage from './pages/ImportPage';
import SharedTechPackPage from './pages/SharedTechPackPage';
import LabDipQueuePage from './pages/LabDipQueuePage';
import ReportingPage from './pages/ReportingPage';

const theme = {
  token: {
    colorPrimary: '#006375',
    colorLink: '#006375',
    colorLinkHover: '#004d5a',
    colorPrimaryBg: '#e6f2f4',
    colorPrimaryBgHover: '#b3d9e0',
    colorPrimaryBorder: '#80c0cc',
    colorPrimaryBorderHover: '#4da7b8',
    colorPrimaryHover: '#1a8ea4',
    colorPrimaryActive: '#004d5a',
    colorPrimaryTextHover: '#1a8ea4',
    colorPrimaryText: '#006375',
    colorPrimaryTextActive: '#004d5a',
    colorSuccess: '#52c41a',
    colorWarning: '#faad14',
    colorError: '#f5222d',
    colorInfo: '#006375',
    borderRadius: 8,
    fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
  components: {
    Table: {
      headerBg: '#006375',
      headerColor: '#ffffff',
      headerSortActiveBg: '#004d5a',
      headerSortHoverBg: '#004d5a',
    },
    Layout: {
      siderBg: '#006375',
      headerBg: '#ffffff',
    },
    Menu: {
      darkItemBg: '#006375',
      darkSubMenuItemBg: '#004d5a',
      darkItemSelectedBg: '#004d5a',
    },
  },
};

export default function App() {
  return (
    <ConfigProvider theme={theme}>
      <AntdApp>
        <MessageBridge />
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route index element={<DashboardPage />} />
                <Route path="styles" element={<StyleListPage />} />
                <Route path="styles/:id" element={<StyleDetailPage />} />
                <Route path="seasons" element={<SeasonListPage />} />
                <Route path="seasons/:id/costing" element={
                  <ProtectedRoute feature="seasonCostingRollup"><SeasonCostingRollupPage /></ProtectedRoute>
                } />
                <Route path="fabrics" element={<FabricLibraryPage />} />
                <Route path="fabrics/:id" element={<FabricDetailPage />} />
                <Route path="trims" element={<TrimLibraryPage />} />
                <Route path="trims/:id" element={<TrimDetailPage />} />
                <Route path="artworks" element={
                  <ProtectedRoute feature="artworkLibrary"><ArtworkLibraryPage /></ProtectedRoute>
                } />
                <Route path="artworks/:id" element={
                  <ProtectedRoute feature="artworkLibrary"><ArtworkDetailPage /></ProtectedRoute>
                } />
                <Route path="colors" element={<ColorListPage />} />
                <Route path="mills" element={<MillListPage />} />
                <Route path="mills/:id" element={<MillDetailPage />} />
                <Route path="vendors" element={
                  <ProtectedRoute feature="vendors"><VendorListPage /></ProtectedRoute>
                } />
                <Route path="approvals" element={<ApprovalsPage />} />
                <Route path="import" element={
                  <ProtectedRoute feature="bulkImportPublic"><ImportPage /></ProtectedRoute>
                } />
                <Route path="users" element={
                  <ProtectedRoute roles={['admin']}><UserManagementPage /></ProtectedRoute>
                } />
                <Route path="lab-dip" element={
                  <ProtectedRoute feature="labDipQueue"><LabDipQueuePage /></ProtectedRoute>
                } />
                <Route path="reporting" element={
                  <ProtectedRoute
                    feature="reporting"
                    roles={['admin', 'designer', 'merchandiser', 'production']}
                  >
                    <ReportingPage />
                  </ProtectedRoute>
                } />
              </Route>
              <Route path="/vendor" element={
                <ProtectedRoute roles={['vendor']} feature="vendorPortal"><VendorLayout /></ProtectedRoute>
              }>
                <Route index element={<VendorPortalDashboard />} />
                <Route path="styles" element={<VendorStyleView />} />
                <Route path="artworks" element={<ArtworkLibraryPage vendorMode />} />
                <Route path="artworks/:id" element={<ArtworkDetailPage />} />
                <Route path="samples" element={<SampleTab />} />
                <Route path="costing" element={<CostQuoteForm />} />
              </Route>
              <Route path="/shared/:token/techpack" element={
                <FeatureRoute feature="publicShare"><SharedTechPackPage /></FeatureRoute>
              } />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </AntdApp>
    </ConfigProvider>
  );
}
