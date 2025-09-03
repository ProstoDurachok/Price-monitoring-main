import React from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "./contexts/ThemeContext";
import { SearchProvider } from "./contexts/SearchContext.js";
import HomePage from "./pages/HomePage";
import RetailerDetailPage from "./pages/RetailerDetailPage";
import CategoryDetailPage from "./pages/CategoryDetailPage";
import SearchPage from "./pages/SearchPage";

function App() {
  return (
    <SearchProvider>
      <ThemeProvider>
        <div className="App">
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/retailer/:retailerName" element={<RetailerDetailPage />} />
              <Route path="/retailer/:retailerName/category/:categorySlug" element={<CategoryDetailPage />} />
              <Route path="category/:categorySlug" element={<CategoryDetailPage />} />
              <Route path="/search" element={<SearchPage />} /> 
            </Routes>
          </BrowserRouter>
        </div>
      </ThemeProvider>
    </SearchProvider>
  );
}

export default App;