import React from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "./contexts/ThemeContext";
import { SearchProvider } from "./contexts/SearchContext.js";
import AuthProvider from "./contexts/AuthContext"; // ИЗМЕНЕНИЕ: Импорт AuthProvider
import LocationProvider from "./contexts/LocationContext"; // ИЗМЕНЕНИЕ: Импорт LocationProvider
import HomePage from "./pages/HomePage";
import RetailerDetailPage from "./pages/RetailerDetailPage";
import CategoryDetailPage from "./pages/CategoryDetailPage";
import SearchPage from "./pages/SearchPage";

function App() {
  return (
    <SearchProvider>
      <ThemeProvider>
        {/* ИЗМЕНЕНИЕ: Оборачиваем весь Router в AuthProvider и LocationProvider */}
        <AuthProvider>
          <LocationProvider>
            <div className="App">
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/retailer/:retailerName" element={<RetailerDetailPage />} />
                  <Route path="/retailer/:retailerName/category/:categorySlug" element={<CategoryDetailPage />} />
                  <Route path="/category/:categorySlug" element={<CategoryDetailPage />} /> {/* ИЗМЕНЕНИЕ: Это роут может быть избыточным, но оставил как в оригинале */}
                  <Route path="/search" element={<SearchPage />} /> 
                </Routes>
              </BrowserRouter>
            </div>
          </LocationProvider>
        </AuthProvider>
      </ThemeProvider>
    </SearchProvider>
  );
}

export default App;