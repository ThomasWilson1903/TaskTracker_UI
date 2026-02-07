import { API_BASE_URL, API_ENDPOINTS, state, elements } from './config.js';
import { showNotification, showLoginForm, showUserInfo, updateUserInfo } from './ui.js';
import { validateLoginForm, validateRegisterForm, showErrors } from './validation.js';
import { storage } from './utils.js';

// Функции аутентификации
export async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    const errors = validateLoginForm(username, password);
    if (errors.length > 0) {
        showErrors('login', errors);
        return;
    }
    
    uiHelpers.disableButton(elements.loginBtn, true);
    
    try {
        const response = await fetch(API_BASE_URL + API_ENDPOINTS.LOGIN, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            saveAuthData(data);
            showNotification('Успешный вход', 'Добро пожаловать!', 'success');
            showUserInfo();
            updateUserInfo(state.currentUser);
        } else {
            showNotification('Ошибка входа', data.message || 'Неверные учетные данные', 'error');
            handleAuthError(data);
        }
    } catch (error) {
        showNotification('Ошибка сети', 'Не удалось подключиться к серверу', 'error');
        showErrors('login', [{ field: 'general', message: 'Ошибка сети' }]);
    } finally {
        uiHelpers.disableButton(elements.loginBtn, false);
    }
}

export async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('registerUsername').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    const errors = validateRegisterForm(username, password, confirmPassword);
    if (errors.length > 0) {
        showErrors('register', errors);
        return;
    }
    
    uiHelpers.disableButton(elements.registerBtn, true);
    
    try {
        const response = await fetch(API_BASE_URL + API_ENDPOINTS.REGISTER, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('Успешная регистрация', 'Аккаунт создан! Теперь вы можете войти.', 'success');
            showLoginForm();
        } else {
            showNotification('Ошибка регистрации', data.message || 'Ошибка при регистрации', 'error');
            handleAuthError(data, 'register');
        }
    } catch (error) {
        showNotification('Ошибка сети', 'Не удалось подключиться к серверу', 'error');
        showErrors('register', [{ field: 'general', message: 'Ошибка сети' }]);
    } finally {
        uiHelpers.disableButton(elements.registerBtn, false);
    }
}

export function handleLogout() {
    clearAuthData();
    showNotification('Выход', 'Вы успешно вышли из системы', 'info');
    showLoginForm();
    document.getElementById('authContainer').classList.remove('hidden');
    elements.userInfoContainer.classList.add('hidden');
    elements.tasksContainer.classList.add('hidden');
}

// Работа с данными аутентификации
export function saveAuthData(data) {
    if (data.token) {
        state.authToken = data.token;
        state.currentUser = data.user;
        
        // Устанавливаем срок действия токена (1 час)
        state.tokenExpiry = Date.now() + (60 * 60 * 1000);
        
        storage.set('authToken', data.token);
        storage.set('user', data.user);
        storage.set('tokenExpiry', state.tokenExpiry);
        
        if (data.refreshToken) {
            state.refreshToken = data.refreshToken;
            storage.set('refreshToken', data.refreshToken);
        }
    }
}

export function clearAuthData() {
    state.currentUser = null;
    state.authToken = null;
    state.refreshToken = null;
    state.tokenExpiry = null;
    state.isRefreshing = false;
    state.refreshQueue = [];
    
    storage.remove('authToken');
    storage.remove('user');
    storage.remove('refreshToken');
    storage.remove('tokenExpiry');
}

export function checkAuthStatus() {
    const token = storage.get('authToken');
    const user = storage.get('user');
    const expiry = storage.get('tokenExpiry');
    
    if (token && user && expiry) {
        state.authToken = token;
        state.currentUser = user;
        state.tokenExpiry = expiry;
        
        if (Date.now() < expiry) {
            showUserInfo();
            updateUserInfo(state.currentUser);
            return true;
        } else {
            clearAuthData();
            showNotification('Сессия истекла', 'Пожалуйста, войдите снова', 'info');
            showLoginForm();
        }
    } else {
        showLoginForm();
    }
    return false;
}

function handleAuthError(data, formType = 'login') {
    if (data.details) {
        const fieldErrors = data.details.map(error => ({
            field: error.field,
            message: error.message
        }));
        showErrors(formType, fieldErrors);
    } else {
        showErrors(formType, [{ field: 'general', message: data.message || 'Ошибка аутентификации' }]);
    }
}

// Экспорт uiHelpers для использования в auth.js
export const uiHelpers = {
    disableButton: (button, isLoading) => {
        if (button) {
            button.disabled = isLoading;
            const spinner = button.querySelector('.spinner');
            if (spinner) {
                spinner.classList.toggle('hidden', !isLoading);
            }
        }
    }
};