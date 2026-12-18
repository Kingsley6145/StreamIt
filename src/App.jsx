import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { AppStateProvider } from "./context/AppState";
import Addons from "./pages/Addons";
import CinemetaCatalog from "./pages/CinemetaCatalog";
import Details from "./pages/Details";
import Home from "./pages/Home";
import Library from "./pages/Library";
import Search from "./pages/Search";
import Settings from "./pages/Settings";
import Watch from "./pages/Watch";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import { AuthProvider } from "./context/AuthContext";

export default function App() {
  return (
    <AuthProvider>
      <AppStateProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="search" element={<Search />} />
              <Route path="library" element={<Library />} />
              <Route path="settings" element={<Settings />} />
              <Route path="addons" element={<Addons />} />
              <Route path="cinemeta" element={<CinemetaCatalog />} />
              <Route path="title/:id" element={<Details />} />
              <Route path="*" element={<Home />} />
            </Route>
            <Route path="watch/:id" element={<Watch />} />
<Route path="login" element={<Login />} />
<Route path="signup" element={<Signup />} />
          </Routes>
        </BrowserRouter>
      </AppStateProvider>
    </AuthProvider>
  );
}