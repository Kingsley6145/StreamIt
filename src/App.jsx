import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { AppStateProvider } from "./context/AppState";
import Details from "./pages/Details";
import Home from "./pages/Home";
import Library from "./pages/Library";
import Search from "./pages/Search";
import Settings from "./pages/Settings";
import Watch from "./pages/Watch";

export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="search" element={<Search />} />
            <Route path="library" element={<Library />} />
            <Route path="settings" element={<Settings />} />
            <Route path="title/:id" element={<Details />} />
            <Route path="*" element={<Home />} />
          </Route>
          <Route path="watch/:id" element={<Watch />} />
        </Routes>
      </BrowserRouter>
    </AppStateProvider>
  );
}