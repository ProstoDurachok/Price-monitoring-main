import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import LogoImg from '../assets/logoImg.svg';
import LogoImgWhite from '../assets/logoImgWhite.svg';
import Logo from '../assets/logo.svg';
import LogoWhite from '../assets/logoWhite.svg';
import Moon from '../assets/moon.svg';
import Sun from '../assets/sun.svg';
import ProfileNight from '../assets/profile-night.svg';
import ProfileDay from '../assets/profile-light.svg';
import { LogOut, ChevronDown } from 'lucide-react';

const Header = ({ selectedRetailer }) => {
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated, userName, clients, setClient, logout, setShowAuthModal } = useAuth();
  const [showClientsDropdown, setShowClientsDropdown] = useState(false);
  const retailerName = localStorage.getItem('retailerName') || 'Ритейлер';

  // ИЗМЕНЕНИЕ: Клик аватар
  const handleAvatarClick = () => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
    }
  };

  // ИЗМЕНЕНИЕ: Выбор клиента
  const handleClientSelect = async (clientId) => {
    await setClient(clientId);
    setShowClientsDropdown(false);
  };

  // ИЗМЕНЕНИЕ: Logout
  const handleLogout = () => {
    logout();
  };

  return (
    <header className="bg-[#F8F8F8] dark:bg-[#012F3A] transition-colors duration-200">
      <div className="min-w-9xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-4">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-[30px] h-[30px] flex items-center justify-center">
                {isDark ? (
                  <img src={LogoImgWhite} alt="White logo image" />
                ) : (
                  <img src={LogoImg} alt="Default logo image" />
                )}
              </div>
              <div className="flex flex-col">
                {isDark ? (
                  <img src={LogoWhite} alt="Price monitoring logo" />
                ) : (
                  <img src={Logo} alt="Price monitoring logo" />
                )}
                <span className="text-xs text-gray-500 dark:text-gray-400">Мониторинг цен</span>
              </div>
            </Link>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={toggleTheme}
              className="transition-all duration-200 hover:scale-105"
              aria-label="Toggle theme"
            >
              {isDark ? (
                <img src={Sun} alt="Sun icon" />
              ) : (
                <img src={Moon} alt="Moon icon" />
              )}
            </button>
            {/* ИЗМЕНЕНИЕ: Логика авторизации */}
            {isAuthenticated ? (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-900 dark:text-white">{userName}</span>
                <div className="relative">
                  <button
                    onClick={() => setShowClientsDropdown(!showClientsDropdown)}
                    className="flex items-center space-x-1 text-sm text-gray-900 dark:text-white"
                  >
                    <span>Клиенты</span>
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  {showClientsDropdown && (
                    <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#014252] rounded-lg shadow-lg z-10">
                      {clients.map((client) => (
                        <button
                          key={client.id}
                          onClick={() => handleClientSelect(client.id)}
                          className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-slate-700 text-sm"
                        >
                          {client.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={handleLogout} className="transition-all duration-200 hover:scale-105">
                  <LogOut className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                </button>
              </div>
            ) : (
              <button onClick={handleAvatarClick} className="transition-all duration-200 hover:scale-105">
                {isDark ? (
                  <img src={ProfileNight} alt="Profile night icon" />
                ) : (
                  <img src={ProfileDay} alt="Profile day icon" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;