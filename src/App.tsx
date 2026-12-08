import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { EmptyState } from './components/ui';
import { ME_ID } from './data/mock';
import { EditProfilePage } from './pages/EditProfilePage';
import { PeopleListPage } from './pages/PeopleListPage';
import { ProfilePage } from './pages/ProfilePage';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<PeopleListPage />} />
        <Route path="people/:id" element={<ProfilePage />} />
        <Route path="people/:id/edit" element={<EditProfilePage />} />
        <Route path="me" element={<Navigate to={`/people/${ME_ID}`} replace />} />
        <Route
          path="*"
          element={
            <div className="page">
              <EmptyState title="This page doesn't exist.">
                <Link to="/" className="btn">
                  Go to people
                </Link>
              </EmptyState>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
