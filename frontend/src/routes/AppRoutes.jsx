import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '../layouts/AppLayout'
import RequireRole from '../features/session/RequireRole'
import AdminAssociationEditPage from '../pages/admin/AdminAssociationEditPage'
import AdminAssociationsPage from '../pages/admin/AdminAssociationsPage'
import AdminStudentsPage from '../pages/admin/AdminStudentsPage'
import AssociationDetailPage from '../pages/AssociationDetailPage'
import AssociationsPage from '../pages/AssociationsPage'
import AssociationSignupPage from '../pages/AssociationSignupPage'
import AccountPage from '../pages/AccountPage'
import ApplyPage from '../pages/ApplyPage'
import ApplicationDetailPage from '../pages/association/ApplicationDetailPage'
import ApplicationsPage from '../pages/association/ApplicationsPage'
import AssociationProfilePage from '../pages/association/AssociationProfilePage'
import BoardPage from '../pages/association/BoardPage'
import DashboardPage from '../pages/association/DashboardPage'
import FormCreatePage from '../pages/association/FormCreatePage'
import FormEditPage from '../pages/association/FormEditPage'
import FormsPage from '../pages/association/FormsPage'
import InterviewsPage from '../pages/association/InterviewsPage'
import EditApplicationPage from '../pages/EditApplicationPage'
import HomePage from '../pages/HomePage'
import LoginPage from '../pages/LoginPage'
import MyApplicationsPage from '../pages/MyApplicationsPage'
import MyInterviewsPage from '../pages/MyInterviewsPage'
import NotFoundPage from '../pages/NotFoundPage'
import StudentDashboardPage from '../pages/StudentDashboardPage'
import StudentProfilePage from '../pages/StudentProfilePage'
import StudentSignupPage from '../pages/StudentSignupPage'

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="connexion" element={<LoginPage />} />
        {/* Anciennes adresses de connexion (mode démo) */}
        <Route path="connexion/*" element={<Navigate to="/connexion" replace />} />
        <Route path="inscription" element={<StudentSignupPage />} />
        <Route path="inscription/association" element={<AssociationSignupPage />} />

        {/* Catalogue public */}
        <Route path="associations" element={<AssociationsPage />} />
        <Route path="associations/:id" element={<AssociationDetailPage />} />

        {/* Espace étudiant */}
        <Route path="etudiant" element={<RequireRole role="student" />}>
          <Route index element={<StudentDashboardPage />} />
          <Route path="profil" element={<StudentProfilePage />} />
          <Route path="candidatures" element={<MyApplicationsPage />} />
          <Route path="candidatures/:id/modifier" element={<EditApplicationPage />} />
          <Route path="entretiens" element={<MyInterviewsPage />} />
        </Route>
        <Route path="candidater" element={<RequireRole role="student" />}>
          <Route path=":formId" element={<ApplyPage />} />
        </Route>

        {/* Espace association */}
        <Route path="asso" element={<RequireRole role="association" />}>
          <Route index element={<DashboardPage />} />
          <Route path="profil" element={<AssociationProfilePage />} />
          <Route path="bureau" element={<BoardPage />} />
          <Route path="formulaires" element={<FormsPage />} />
          <Route path="formulaires/nouveau" element={<FormCreatePage />} />
          <Route path="formulaires/:id/modifier" element={<FormEditPage />} />
          <Route path="candidatures" element={<ApplicationsPage />} />
          <Route path="candidatures/:id" element={<ApplicationDetailPage />} />
          <Route path="entretiens" element={<InterviewsPage />} />
        </Route>

        {/* Compte de l'utilisateur connecté, quel que soit son rôle */}
        <Route path="compte" element={<RequireRole role={['student', 'association', 'admin']} />}>
          <Route index element={<AccountPage />} />
        </Route>

        {/* Administration */}
        <Route path="admin" element={<RequireRole role="admin" />}>
          <Route index element={<Navigate to="associations" replace />} />
          <Route path="associations" element={<AdminAssociationsPage />} />
          <Route path="associations/nouvelle" element={<AdminAssociationEditPage />} />
          <Route path="associations/:id" element={<AdminAssociationEditPage />} />
          <Route path="etudiants" element={<AdminStudentsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
