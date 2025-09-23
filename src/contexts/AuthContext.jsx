import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useClickAway } from 'react-use';
import { X, Eye, EyeOff, Lock } from 'lucide-react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userName, setUserName] = useState(null);
  const [token, setToken] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);

  useEffect(() => {
    const storedToken = localStorage.getItem('auth_token');
    if (storedToken && storedToken !== 'DEFAULT') {
      setToken(storedToken);
      setIsAuthenticated(true);
      loadUserInfo(storedToken);
    }
  }, []);

  const loadUserInfo = async (tok) => {
    try {
      await loadClients();
    } catch (error) {
      console.error('Ошибка загрузки данных юзера');
    }
  };

  const login = async (email, password) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: email, password }),
      });
      const data = await response.json();
      if (data.token) {
        localStorage.setItem('auth_token', data.token);
        setToken(data.token);
        setIsAuthenticated(true);
        setUserName(data.name || email);
        await loadClients();
        setShowAuthModal(false);
      }
    } catch (error) {
      console.error('Ошибка авторизации:', error);
    }
  };

  const register = async (email, name) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/users/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name }),
      });
      const data = await response.json();
      if (data.success) {
        alert('Заявка отправлена!');
        setShowRegisterModal(false);
        setShowAuthModal(true);
      }
    } catch (error) {
      console.error('Ошибка регистрации:', error);
    }
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    setToken(null);
    setIsAuthenticated(false);
    setUserName(null);
    setClients([]);
    setSelectedClient(null);
  };

  const loadClients = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/clients/list`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setClients(data.clients || []);
      const storedClient = localStorage.getItem('selected_client');
      const defaultClient = data.clients?.find((c) => c.id === storedClient) || data.clients?.[0];
      if (defaultClient) {
        setSelectedClient(defaultClient);
        localStorage.setItem('selected_client', defaultClient.id);
      }
    } catch (error) {
      console.error('Ошибка загрузки клиентов');
    }
  };

  const setClient = async (clientId) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/clients/set`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ client_id: clientId }),
      });
      if (response.ok) {
        localStorage.setItem('selected_client', clientId);
        setSelectedClient({ id: clientId });
        window.location.reload();
      }
    } catch (error) {
      console.error('Ошибка смены клиента');
    }
  };

  const showAuthIfNeeded = (hasStar) => {
    if (hasStar && !isAuthenticated) {
      setShowAuthModal(true);
    }
  };

  const AuthModal = () => {
    const [email, setEmail] = useState('m.egorov@grass.su');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const ref = useRef(null);

    useClickAway(ref, (event) => {
      if (!ref.current) return;
      setShowAuthModal(false);
    });

    const handleSubmit = (e) => {
      e.preventDefault();
      login(email, password);
    };

    const handleForgotPassword = () => {
      alert('Функция восстановления пароля в разработке');
    };

    const handleRegisterClick = () => {
      setShowAuthModal(false);
      setShowRegisterModal(true);
    };

    const handleUserAgreementClick = () => {
      alert('Пользовательское соглашение');
    };

    const handlePrivacyPolicyClick = () => {
      alert('Политика обработки персональных данных');
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div ref={ref} className="bg-white dark:bg-[#012F3A] rounded-2xl max-w-md w-full p-8 relative shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-3">
              <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-lg">
                <Lock className="h-6 w-6 text-gray-600 dark:text-gray-300" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Бесплатный доступ
              </h2>
            </div>
            <button 
              onClick={() => setShowAuthModal(false)} 
              className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200 transition-colors p-1"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Content */}
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="text-base text-gray-700 dark:text-gray-300 leading-relaxed">
                Зарегистрируйтесь, чтобы получить доступ к аналитике цен.
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                Лучше регистрироваться на рабочий имейл, чтобы видеть номера артикулов у ваших товаров. Так вы легко найдёте SKU у себя в системе.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email field */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Электронная почта (корпоративная)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-white dark:border-gray-300 dark:text-black text-base"
                  required
                />
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Пароль
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-sm text-blue-500 underline hover:text-blue-600 transition-colors"
                  >
                    Забыли пароль?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full p-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-white dark:border-gray-300 dark:text-black text-base"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center"
                  >
                    <span className="flex items-center justify-center h-full pl-3 pr-3 bg-gray-100 dark:bg-gray-700 rounded-l-lg hover:text-gray-600 text-gray-400">
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </span>
                  </button>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex space-x-3">
                <button 
                  type="button"
                  onClick={handleRegisterClick}
                  className="flex-1 p-3 bg-transparent text-blue-500 border border-blue-500 rounded-lg hover:bg-blue-50 transition-colors font-medium text-base"
                >
                  Зарегистрироваться
                </button>
                <button 
                  type="submit" 
                  className="flex-1 p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium text-base"
                >
                  Войти
                </button>
              </div>
            </form>

            {/* Footer text */}
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              Нажимая «Зарегистрироваться», вы соглашаетесь с{' '}
              <button 
                onClick={handleUserAgreementClick} 
                className="text-blue-500 underline hover:text-blue-600"
              >
                условиями пользовательского соглашения
              </button>{' '}
              и{' '}
              <button 
                onClick={handlePrivacyPolicyClick} 
                className="text-blue-500 underline hover:text-blue-600"
              >
                политики обработки персональных данных
              </button>.
            </p>
          </div>
        </div>
      </div>
    );
  };

  const RegisterModal = () => {
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const ref = useRef(null);

    useClickAway(ref, (event) => {
      if (!ref.current) return;
      setShowRegisterModal(false);
    });

    const handleSubmit = (e) => {
      e.preventDefault();
      register(email, name);
    };

    const handleBackToLogin = () => {
      setShowRegisterModal(false);
      setShowAuthModal(true);
    };

    const handleUserAgreementClick = () => {
      alert('Пользовательское соглашение');
    };

    const handlePrivacyPolicyClick = () => {
      alert('Политика обработки персональных данных');
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div ref={ref} className="bg-white dark:bg-[#012F3A] rounded-2xl max-w-md w-full p-8 relative shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-3">
              <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-lg">
                <Lock className="h-6 w-6 text-gray-600 dark:text-gray-300" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Регистрация
              </h2>
            </div>
            <button 
              onClick={() => setShowRegisterModal(false)} 
              className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200 transition-colors p-1"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Content */}
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="text-base text-gray-700 dark:text-gray-300 leading-relaxed">
                Создайте аккаунт для доступа к аналитике цен.
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                Используйте рабочий email для получения полного доступа к функциям системы.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email field */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Электронная почта (корпоративная)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Ваш email"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-white dark:border-gray-300 dark:text-black text-base"
                  required
                />
              </div>

              {/* Name field */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Ваше имя
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Как к вам обращаться"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-white dark:border-gray-300 dark:text-black text-base"
                  required
                />
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Пароль
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Придумайте пароль"
                    className="w-full p-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-white dark:border-gray-300 dark:text-black text-base"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center"
                  >
                    <span className="flex items-center justify-center h-full pl-3 pr-3 bg-gray-100 dark:bg-gray-700 rounded-l-lg hover:text-gray-600 text-gray-400">
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </span>
                  </button>
                </div>
              </div>

              {/* Submit button */}
              <button 
                type="submit" 
                className="w-full p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium text-base"
              >
                Зарегистрироваться
              </button>
            </form>

            {/* Back to login */}
            <div className="text-center">
              <button 
                onClick={handleBackToLogin} 
                className="text-blue-500 underline hover:text-blue-600 transition-colors text-sm"
              >
                У меня уже есть аккаунт
              </button>
            </div>

            {/* Footer text */}
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed text-center">
              Нажимая «Зарегистрироваться», вы соглашаетесь с{' '}
              <button 
                onClick={handleUserAgreementClick} 
                className="text-blue-500 underline hover:text-blue-600"
              >
                условиями пользовательского соглашения
              </button>{' '}
              и{' '}
              <button 
                onClick={handlePrivacyPolicyClick} 
                className="text-blue-500 underline hover:text-blue-600"
              >
                политики обработки персональных данных
              </button>.
            </p>
          </div>
        </div>
      </div>
    );
  };

  const value = {
    isAuthenticated,
    userName,
    token,
    showAuthModal,
    setShowAuthModal,
    showRegisterModal,
    setShowRegisterModal,
    clients,
    selectedClient,
    login,
    register,
    logout,
    loadClients,
    setClient,
    showAuthIfNeeded,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      {showAuthModal && <AuthModal />}
      {showRegisterModal && <RegisterModal />}
    </AuthContext.Provider>
  );
};

export default AuthProvider;