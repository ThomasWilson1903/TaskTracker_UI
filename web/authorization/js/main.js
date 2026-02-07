import { elements } from './config.js';
import { showLoginForm, showRegisterForm, showUserInfo } from './ui.js';
import { togglePasswordVisibility } from './utils.js';
import { handleLogin, handleRegister, handleLogout, checkAuthStatus } from './auth.js';
import { loadTasks } from './tasks.js';
import { startTokenMonitor } from './api.js';

// Инициализация приложения
function initApp() {
    initEventListeners();
    checkAuthStatus();
    startTokenMonitor();
    setupGlobalHelpers();
}

// Инициализация обработчиков событий
function initEventListeners() {
    // Переключение между формами
    elements.showRegister.addEventListener('click', (e) => {
        e.preventDefault();
        showRegisterForm();
    });
    
    elements.showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        showLoginForm();
    });
    
    // Обработка форм
    elements.loginForm.addEventListener('submit', handleLogin);
    elements.registerForm.addEventListener('submit', handleRegister);
    
    // Переключение видимости пароля
    document.querySelectorAll('.toggle-password').forEach(button => {
        button.addEventListener('click', togglePasswordVisibility);
    });
    
    // Действия пользователя
    elements.viewTasksBtn.addEventListener('click', loadTasks);
    elements.backToProfileBtn.addEventListener('click', showUserInfo);
    elements.logoutBtn.addEventListener('click', handleLogout);
}

// Настройка глобальных хелперов для отладки
function setupGlobalHelpers() {
    // Экспортируем основные функции в глобальную область видимости для отладки
    window.app = {
        checkAuthStatus,
        loadTasks,
        handleLogout,
        // Добавьте другие функции по необходимости
    };
    
    console.log('Приложение инициализировано');
    console.log('Доступные функции: window.app.checkAuthStatus(), window.app.loadTasks() и др.');
}

// Запуск приложения при загрузке DOM
document.addEventListener('DOMContentLoaded', initApp);

// Экспорт для использования в других модулях
export { initApp };