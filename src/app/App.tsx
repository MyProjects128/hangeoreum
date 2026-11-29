import { BrowserRouter, Navigate, Route, Routes } from 'react-router'

import { LearnerProvider } from '../lib/store'
import { PageFade } from './components/PageFade'
import { Shell } from './components/Shell'
import { Auth } from './pages/Auth'
import { Hangul } from './pages/Hangul'
import { Home } from './pages/Home'
import { Leagues } from './pages/Leagues'
import { LessonPage } from './pages/Lesson'
import { Path } from './pages/Path'
import { Profile } from './pages/Profile'
import { Review } from './pages/Review'
import { Stats } from './pages/Stats'

export function App() {
  return (
    <LearnerProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<Home />} />
            <Route path="path" element={<Path />} />
            <Route path="hangul" element={<Hangul />} />
            <Route path="review" element={<Review />} />
            <Route path="leagues" element={<Leagues />} />
            <Route path="stats" element={<Stats />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route
            path="lesson/:id"
            element={
              <PageFade>
                <LessonPage />
              </PageFade>
            }
          />
          <Route
            path="auth"
            element={
              <PageFade>
                <Auth />
              </PageFade>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </LearnerProvider>
  )
}
