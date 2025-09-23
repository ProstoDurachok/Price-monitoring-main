import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCities } from '../api/api';

const LocationContext = createContext();

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) throw new Error('useLocation must be used within LocationProvider');
  return context;
};

const LocationProvider = ({ children }) => {
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCityState] = useState(null);
  const [showAuthOnCategoryAccess, setShowAuthOnCategoryAccess] = useState(false);

  useEffect(() => {
    const loadCities = async () => {
      const cached = localStorage.getItem('cached_cities');
      if (cached) {
        setCities(JSON.parse(cached));
        return;
      }
      try {
        const response = await getCities();
        const cityList = response.data.data.items.map((city) => ({ id: city.id, name: city.name }));
        setCities(cityList);
        localStorage.setItem('cached_cities', JSON.stringify(cityList));
      } catch (error) {
        console.error('Ошибка загрузки городов');
      }
    };
    loadCities();
  }, []);

  const setSelectedCity = (cityId) => {
    setSelectedCityState(cityId);
    const userData = JSON.parse(localStorage.getItem('user_data') || '{}');
    localStorage.setItem('user_data', JSON.stringify({ ...userData, selected_city: cityId }));
  };

  const value = {
    cities,
    selectedCity,
    setSelectedCity,
    showAuthOnCategoryAccess,
    setShowAuthOnCategoryAccess,
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
};

export default LocationProvider;