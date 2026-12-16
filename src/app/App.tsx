import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';
import { ME_ID } from '../domain/talent/mock';
import { EditProfilePage } from '../domain/profile/EditProfilePage';
import { PeopleListPage } from '../domain/people/PeopleListPage';
import { GuidedSkillsPage } from '../domain/skill-assessment/GuidedSkillsPage';
import { ProfilePage } from '../domain/profile/ProfilePage';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<PeopleListPage />} />
        <Route path="people/:id" element={<ProfilePage />} />
        <Route path="people/:id/edit" element={<EditProfilePage />} />
        <Route path="people/:id/skills/guided" element={<GuidedSkillsPage />} />
        <Route path="me" element={<Navigate to={`/people/${ME_ID}`} replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
