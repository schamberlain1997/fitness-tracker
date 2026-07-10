import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import Header from "./components/Header";
import Exercises from "./pages/Exercises";
import WorkoutLog from "./pages/WorkoutLog";
import LoginPage from "./pages/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute";
import CreateExercise from './pages/CreateExercise';
import ActiveWorkout from './pages/ActiveWorkout';

function ProtectedLayout() {
  return (
    <ProtectedRoute>
      <Header />
      <Outlet />
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Exercises />} />
          <Route path="/workout" element={<ActiveWorkout />} />
          <Route path="/workout-log" element={<WorkoutLog />} />
          <Route path="/exercises/create" element={<CreateExercise />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}