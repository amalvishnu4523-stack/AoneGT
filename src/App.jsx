import "./App.css";
import ToastProvider from "./components/Toast";
import AppRoutes from "./routes/AppRoutes";

function App() {
  return (
     <>
      <AppRoutes />
      <ToastProvider/>
    </>
  );
}

export default App;