import { API_BASE_URL, state } from './config.js';
import { showNotification } from './ui.js';

// Обертка для fetch с обработкой ошибок авторизации
export async function authFetch(url, options = {}) {
    // Добавляем токен к запросу
    if (state.authToken) {
        options.headers = {
            ...options.headers,
            'Authorization': `Bearer ${state.authToken}`
        };
    }
    
    // Добавляем Content-Type по умолчанию
    if (!options.headers?.['Content-Type'] && 
        ['POST', 'PUT', 'PATCH'].includes(options.method)) {
        options.headers = {
            ...options.headers,
            'Content-Type': 'application/json'
        };
    }
    
    try {
        const response = await fetch(API_BASE_URL + url, options);
        
        // Обработка ошибок авторизации
        if (response.status === 401 || response.status === 403) {
            return await handleAuthError(response, url, options);
        }
        
        return response;
    } catch (error) {
        console.error('Ошибка сети:', error);
        throw error;
    }
}

// Обработка ошибок авторизации
async function handleAuthError(originalResponse, url, options) {
    console.log('Обнаружена ошибка авторизации, пытаемся обновить токен...');
    
    // Пытаемся обновить токен
    const refreshSuccess = await refreshAuthTokenFromAuth();
    
    if (refreshSuccess) {
        // Повторяем оригинальный запрос с новым токеном
        options.headers = {
            ...options.headers,
            'Authorization': `Bearer ${state.authToken}`
        };
        
        return await fetch(API_BASE_URL + url, options);
    } else {
        // Не удалось обновить токен
        showNotification('Сессия истекла', 'Пожалуйста, войдите снова', 'error');
        clearAuthData();
        return originalResponse;
    }
}

// Функция обновления токена (теперь это просто обертка)
export async function refreshAuthTokenWrapper() {
    return await refreshAuthTokenFromAuth();
}

// Проверка валидности токена
export function isTokenValid() {
    return state.authToken && state.tokenExpiry && Date.now() < state.tokenExpiry;
}

// Получение оставшегося времени
export function getTokenTimeLeft() {
    if (!state.tokenExpiry) return 0;
    return Math.max(0, state.tokenExpiry - Date.now());
}

// Мониторинг токена
export function startTokenMonitor() {
    setInterval(() => {
        if (isTokenValid()) {
            const timeLeft = getTokenTimeLeft();
            const fiveMinutes = 5 * 60 * 1000;
            
            if (timeLeft < fiveMinutes && timeLeft > 0) {
                console.log('Автоматическое обновление токена...');
                refreshAuthTokenFromAuth();
            }
        }
    }, 30000);
}