
import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute() {
//   const user = localStorage.getItem("user");

const user = true; // Simulate an authenticated user for testing

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export default ProtectedRoute;