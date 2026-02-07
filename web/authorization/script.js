// Конфигурация API
const API_BASE_URL = 'http://localhost:8080'; // Замените на ваш URL API
const API_ENDPOINTS = {
    REGISTER: '/register',
    LOGIN: '/login',
    TASKS: '/tasks'
};

// Состояние приложения
let currentUser = null;
let authToken = null;
let refreshToken = null;
let tokenExpiry = null;
let isRefreshing = false;
let refreshQueue = [];

// DOM элементы
const loginForm = document.getElementById('loginFormElement');
const registerForm = document.getElementById('registerFormElement');
const loginFormContainer = document.getElementById('loginForm');
const registerFormContainer = document.getElementById('registerForm');
const userInfoContainer = document.getElementById('userInfo');
const tasksContainer = document.getElementById('tasksContainer');
const notificationContainer = document.getElementById('notificationContainer');

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    checkAuthStatus();
    // startTokenRefreshCheck();
});

// Инициализация обработчиков событий
function initEventListeners() {
    // Переключение между формами
    document.getElementById('showRegister').addEventListener('click', (e) => {
        e.preventDefault();
        showRegisterForm();
    });
    
    document.getElementById('showLogin').addEventListener('click', (e) => {
        e.preventDefault();
        showLoginForm();
    });
    
    // Обработка входа
    loginForm.addEventListener('submit', handleLogin);
    
    // Обработка регистрации
    registerForm.addEventListener('submit', handleRegister);
    
    // Переключение видимости пароля
    document.querySelectorAll('.toggle-password').forEach(button => {
        button.addEventListener('click', togglePasswordVisibility);
    });
    
    // Действия после входа
    document.getElementById('viewTasksBtn').addEventListener('click', loadTasks);
    document.getElementById('backToProfileBtn').addEventListener('click', showUserInfo);
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
}

// Проверка состояния авторизации
function checkAuthStatus() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');
    const expiry = localStorage.getItem('tokenExpiry');
    
    if (token && user && expiry) {
        authToken = token;
        currentUser = JSON.parse(user);
        tokenExpiry = parseInt(expiry);
        
        // Проверяем, не истек ли токен
        if (Date.now() < tokenExpiry) {
            showUserInfo();
            updateUserInfo();
        } else {
            // Токен истек, очищаем
            clearAuthData();
            showNotification('Сессия истекла', 'Пожалуйста, войдите снова', 'info');
            showLoginForm();
        }
    } else {
        showLoginForm();
    }
}



// Обертка для fetch с обработкой ошибок и обновлением токена
async function authFetch(url, options = {}) {
    // Добавляем токен к запросу, если он есть
    if (authToken) {
        options.headers = {
            ...options.headers,
            'Authorization': `Bearer ${authToken}`
        };
    }
    
    // Добавляем Content-Type по умолчанию для POST/PUT/PATCH
    if (!options.headers?.['Content-Type'] && 
        ['POST', 'PUT', 'PATCH'].includes(options.method)) {
        options.headers = {
            ...options.headers,
            'Content-Type': 'application/json'
        };
    }
    
    try {
        const response = await fetch(API_BASE_URL + url, options);
        
        // Если получили 401/403, пытаемся обновить токен и повторить запрос
        if (response.status === 401 || response.status === 403) {
            console.log('Получена ошибка авторизации, пытаемся обновить токен...');
            
            // Пытаемся обновить токен
            const refreshSuccess = await refreshAuthToken();
            
            if (refreshSuccess) {
                // Повторяем оригинальный запрос с новым токеном
                options.headers = {
                    ...options.headers,
                    'Authorization': `Bearer ${authToken}`
                };
                return await fetch(API_BASE_URL + url, options);
            } else {
                // Не удалось обновить токен, выходим
                showNotification('Сессия истекла', 'Пожалуйста, войдите снова', 'error');
                handleLogout();
                return response;
            }
        }
        
        return response;
    } catch (error) {
        console.error('Ошибка сети:', error);
        throw error;
    }
}

// Обновление токена
async function refreshAuthToken() {
    // Если уже в процессе обновления, ждем
    if (isRefreshing) {
        return new Promise((resolve) => {
            refreshQueue.push(resolve);
        });
    }
    
    isRefreshing = true;
    
    try {
        // Сохраняем старые данные для повторной аутентификации
        const oldToken = authToken;
        const oldUser = currentUser;
        
        // Способ 1: Если есть refresh токен
        if (refreshToken) {
            const response = await fetch(API_BASE_URL + API_ENDPOINTS.REFRESH, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${oldToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ refresh_token: refreshToken })
            });
            
            if (response.ok) {
                const data = await response.json();
                updateAuthData(data);
                return true;
            }
        }
        
        // Способ 2: Полная повторная аутентификация (перелогин)
        if (oldUser) {
            // Здесь нужно сохранить логин и пароль в memory или secure storage
            // В реальном приложении используйте secure storage или refresh токены
            console.log('Попытка повторной аутентификации...');
            
            // В реальном приложении здесь нужно достать логин/пароль из secure storage
            // Для демо показываем сообщение
            showNotification('Требуется повторный вход', 'Пожалуйста, войдите снова', 'info');
            handleLogout();
            return false;
        }
        
        return false;
    } catch (error) {
        console.error('Ошибка обновления токена:', error);
        return false;
    } finally {
        isRefreshing = false;
        
        // Обрабатываем ожидающие запросы
        refreshQueue.forEach(resolve => resolve(false));
        refreshQueue = [];
    }
}

// Обновление данных аутентификации
function updateAuthData(data) {
    if (data.token) {
        authToken = data.token;
        localStorage.setItem('authToken', authToken);
        
        // Устанавливаем время истечения (например, 1 час)
        const expiryTime = Date.now() + (60 * 60 * 1000); // 1 час
        tokenExpiry = expiryTime;
        localStorage.setItem('tokenExpiry', expiryTime.toString());
        
        if (data.refreshToken) {
            refreshToken = data.refreshToken;
            localStorage.setItem('refreshToken', refreshToken);
        }
        
        if (data.user) {
            currentUser = data.user;
            localStorage.setItem('user', JSON.stringify(currentUser));
            updateUserInfo();
        }
        
        showNotification('Токен обновлен', 'Сессия продлена', 'success');
        return true;
    }
    return false;
}


// Показать форму входа
function showLoginForm() {
    loginFormContainer.classList.add('active');
    registerFormContainer.classList.remove('active');
    clearFormErrors('login');
    loginForm.reset();
}

// Показать форму регистрации
function showRegisterForm() {
    registerFormContainer.classList.add('active');
    loginFormContainer.classList.remove('active');
    clearFormErrors('register');
    registerForm.reset();
}

// Обработка входа
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    // Валидация
    const errors = validateLoginForm(username, password);
    if (errors.length > 0) {
        showErrors('login', errors);
        return;
    }
    
    const loginBtn = document.getElementById('loginBtn');
    const spinner = document.getElementById('loginSpinner');
    
    // Показать загрузку
    loginBtn.disabled = true;
    spinner.classList.remove('hidden');
    
    try {
        const response = await fetch(API_BASE_URL + API_ENDPOINTS.LOGIN, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Сохраняем данные аутентификации
            updateAuthData(data);
            showNotification('Успешный вход', 'Добро пожаловать!', 'success');
            showUserInfo();
            updateUserInfo();
        } else {
            showNotification('Ошибка входа', data.message || 'Неверные учетные данные', 'error');
            
            // Показать ошибки
            if (data.details) {
                const fieldErrors = data.details.map(error => ({
                    field: error.field,
                    message: error.message
                }));
                showErrors('login', fieldErrors);
            } else {
                showErrors('login', [{ field: 'general', message: data.message || 'Ошибка входа' }]);
            }
        }
    } catch (error) {
        showNotification('Ошибка сети', 'Не удалось подключиться к серверу', 'error');
        showErrors('login', [{ field: 'general', message: 'Ошибка сети' }]);
    } finally {
        // Скрыть загрузку
        loginBtn.disabled = false;
        spinner.classList.add('hidden');
    }
}
// Загрузка задач с автоматическим обновлением токена
async function loadTasks() {
    if (!authToken) {
        showNotification('Ошибка', 'Требуется авторизация', 'error');
        showLoginForm();
        return;
    }
    
    // Показать контейнер задач
    userInfoContainer.classList.add('hidden');
    tasksContainer.classList.remove('hidden');
    
    const tasksList = document.getElementById('tasksList');
    const tasksLoading = document.getElementById('tasksLoading');
    
    // Показать загрузку
    tasksList.innerHTML = '';
    tasksLoading.classList.remove('hidden');
    
    try {
        // Используем authFetch вместо обычного fetch
        const response = await authFetch(API_ENDPOINTS.TASKS, {
            method: 'GET'
        });
        
        if (response.ok) {
            const data = await response.json();
            displayTasks(data.data || []);
        } else {
            const error = await response.json();
            showNotification('Ошибка', error.message || 'Не удалось загрузить задачи', 'error');
            tasksList.innerHTML = '<p class="no-tasks">Не удалось загрузить задачи</p>';
        }
    } catch (error) {
        console.error('Ошибка при загрузке задач:', error);
        showNotification('Ошибка сети', 'Не удалось подключиться к серверу', 'error');
        tasksList.innerHTML = '<p class="no-tasks">Ошибка при загрузке задач</p>';
    } finally {
        tasksLoading.classList.add('hidden');
    }
}

// Загрузка задачи по ID (пример использования)
async function loadTaskById(taskId) {
    try {
        const response = await authFetch(`/tasks/${taskId}`, {
            method: 'GET'
        });
        
        if (response.ok) {
            return await response.json();
        } else if (response.status === 404) {
            showNotification('Задача не найдена', 'Задача была удалена или не существует', 'error');
            return null;
        } else {
            const error = await response.json();
            showNotification('Ошибка', error.message || 'Не удалось загрузить задачу', 'error');
            return null;
        }
    } catch (error) {
        console.error('Ошибка при загрузке задачи:', error);
        return null;
    }
}
// Создание новой задачи (пример)
async function createTask(taskData) {
    try {
        const response = await authFetch(API_ENDPOINTS.TASKS, {
            method: 'POST',
            body: JSON.stringify(taskData)
        });
        
        if (response.ok) {
            const newTask = await response.json();
            showNotification('Задача создана', 'Новая задача успешно добавлена', 'success');
            return newTask;
        } else {
            const error = await response.json();
            showNotification('Ошибка', error.message || 'Не удалось создать задачу', 'error');
            return null;
        }
    } catch (error) {
        console.error('Ошибка при создании задачи:', error);
        return null;
    }
}

// Обновление задачи (пример)
async function updateTask(taskId, updateData) {
    try {
        const response = await authFetch(`/tasks/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify(updateData)
        });
        
        if (response.ok) {
            const updatedTask = await response.json();
            showNotification('Задача обновлена', 'Изменения успешно сохранены', 'success');
            return updatedTask;
        } else {
            const error = await response.json();
            showNotification('Ошибка', error.message || 'Не удалось обновить задачу', 'error');
            return null;
        }
    } catch (error) {
        console.error('Ошибка при обновлении задачи:', error);
        return null;
    }
}


// Обработка регистрации
async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('registerUsername').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    // Валидация
    if (!validateRegisterForm(username, password, confirmPassword)) {
        return;
    }
    
    const registerBtn = document.getElementById('registerBtn');
    const spinner = document.getElementById('registerSpinner');
    
    // Показать загрузку
    registerBtn.disabled = true;
    spinner.classList.remove('hidden');
    
    try {
        const response = await fetch(API_BASE_URL + API_ENDPOINTS.REGISTER, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('Успешная регистрация', 'Аккаунт создан! Теперь вы можете войти.', 'success');
            showLoginForm();
        } else {
            showNotification('Ошибка регистрации', data.message || 'Ошибка при регистрации', 'error');
            
            // Показать ошибки
            if (data.details) {
                data.details.forEach(error => {
                    const errorElement = document.getElementById(`register${capitalizeFirst(error.field)}Error`);
                    if (errorElement) {
                        errorElement.textContent = error.message;
                    }
                });
            }
        }
    } catch (error) {
        showNotification('Ошибка сети', 'Не удалось подключиться к серверу', 'error');
    } finally {
        // Скрыть загрузку
        registerBtn.disabled = false;
        spinner.classList.add('hidden');
    }
}

// Валидация формы входа
function validateLoginForm(username, password) {
    let isValid = true;
    clearFormErrors('login');
    
    if (!username) {
        document.getElementById('loginUsernameError').textContent = 'Введите имя пользователя';
        isValid = false;
    }
    
    if (!password) {
        document.getElementById('loginPasswordError').textContent = 'Введите пароль';
        isValid = false;
    } else if (password.length < 8) {
        document.getElementById('loginPasswordError').textContent = 'Пароль должен быть не менее 8 символов';
        isValid = false;
    }
    
    return isValid;
}

// Валидация формы регистрации
function validateRegisterForm(username, password, confirmPassword) {
    let isValid = true;
    clearFormErrors('register');
    
    if (!username) {
        document.getElementById('registerUsernameError').textContent = 'Введите имя пользователя';
        isValid = false;
    } else if (username.length < 3) {
        document.getElementById('registerUsernameError').textContent = 'Имя пользователя должно быть не менее 3 символов';
        isValid = false;
    }
    
    if (!password) {
        document.getElementById('registerPasswordError').textContent = 'Введите пароль';
        isValid = false;
    } else if (password.length < 8) {
        document.getElementById('registerPasswordError').textContent = 'Пароль должен быть не менее 8 символов';
        isValid = false;
    }
    
    if (!confirmPassword) {
        document.getElementById('confirmPasswordError').textContent = 'Подтвердите пароль';
        isValid = false;
    } else if (password !== confirmPassword) {
        document.getElementById('confirmPasswordError').textContent = 'Пароли не совпадают';
        isValid = false;
    }
    
    return isValid;
}

// Очистка ошибок формы
function clearFormErrors(formType) {
    const errorElements = document.querySelectorAll(`#${formType}Form .error-message`);
    errorElements.forEach(element => {
        element.textContent = '';
    });
    
    const inputElements = document.querySelectorAll(`#${formType}Form input`);
    inputElements.forEach(input => {
        input.classList.remove('error');
    });
}

// Показать информацию о пользователе
function showUserInfo() {
    document.getElementById('authContainer').classList.add('hidden');
    userInfoContainer.classList.remove('hidden');
    tasksContainer.classList.add('hidden');
}

// Обновить информацию о пользователе
function updateUserInfo() {
    if (!currentUser) return;
    
    document.getElementById('welcomeMessage').textContent = `Добро пожаловать, ${currentUser.username}!`;
    document.getElementById('userUsername').textContent = currentUser.username;
    document.getElementById('userId').textContent = currentUser.id;
    
    // Показываем информацию о токене
    if (authToken) {
        const tokenPreview = authToken.length > 20 ? 
            `${authToken.substring(0, 20)}...` : authToken;
        document.getElementById('tokenPreview').textContent = tokenPreview;
        
        // Показываем время до истечения токена
        if (tokenExpiry) {
            const timeLeft = Math.max(0, tokenExpiry - Date.now());
            const minutesLeft = Math.floor(timeLeft / (60 * 1000));
            
            const expiryInfo = document.getElementById('tokenExpiryInfo');
            if (!expiryInfo) {
                const userDetails = document.querySelector('.user-details');
                const expiryElement = document.createElement('p');
                expiryElement.id = 'tokenExpiryInfo';
                expiryElement.innerHTML = `<strong>Токен истечет через:</strong> <span id="tokenExpiryTime">${minutesLeft} минут</span>`;
                userDetails.appendChild(expiryElement);
                
                // Обновляем таймер каждую минуту
                setInterval(() => {
                    if (tokenExpiry) {
                        const timeLeft = Math.max(0, tokenExpiry - Date.now());
                        const minutes = Math.floor(timeLeft / (60 * 1000));
                        const seconds = Math.floor((timeLeft % (60 * 1000)) / 1000);
                        document.getElementById('tokenExpiryTime').textContent = 
                            `${minutes}:${seconds.toString().padStart(2, '0')}`;
                    }
                }, 1000);
            }
        }
    }
}


// Загрузка задач
async function loadTasks() {
    if (!authToken) {
        showNotification('Ошибка', 'Требуется авторизация', 'error');
        return;
    }
    
    // Показать контейнер задач
    userInfoContainer.classList.add('hidden');
    tasksContainer.classList.remove('hidden');
    
    const tasksList = document.getElementById('tasksList');
    const tasksLoading = document.getElementById('tasksLoading');
    
    // Показать загрузку
    tasksList.innerHTML = '';
    tasksLoading.classList.remove('hidden');
    
    try {
        const response = await fetch(API_BASE_URL + API_ENDPOINTS.TASKS, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            displayTasks(data.data || []);
        } else {
            const error = await response.json();
            showNotification('Ошибка', error.message || 'Не удалось загрузить задачи', 'error');
            tasksList.innerHTML = '<p class="no-tasks">Не удалось загрузить задачи</p>';
        }
    } catch (error) {
        showNotification('Ошибка сети', 'Не удалось подключиться к серверу', 'error');
        tasksList.innerHTML = '<p class="no-tasks">Ошибка при загрузке задач</p>';
    } finally {
        tasksLoading.classList.add('hidden');
    }
}

// Отображение задач
function displayTasks(tasks) {
    const tasksList = document.getElementById('tasksList');
    
    if (!tasks || tasks.length === 0) {
        tasksList.innerHTML = '<p class="no-tasks">Задачи не найдены</p>';
        return;
    }
    
    tasksList.innerHTML = tasks.map(task => `
        <div class="task-card">
            <div class="task-header">
                <h3 class="task-title">${task.title}</h3>
                <span class="task-priority priority-${task.priority || 'medium'}">
                    ${task.priority || 'Средний'}
                </span>
            </div>
            ${task.description ? `
                <div class="task-description">
                    ${task.description}
                </div>
            ` : ''}
            <div class="task-footer">
                <span class="task-status">${task.status || 'В работе'}</span>
                <span class="task-date">
                    ${formatDate(task.created_at)}
                </span>
            </div>
            ${task.executor ? `
                <div class="task-executor">
                    <small>Исполнитель: ${task.executor.username}</small>
                </div>
            ` : ''}
        </div>
    `).join('');
}

// Выход из системы
function handleLogout() {
    // Очищаем все данные аутентификации
    clearAuthData();
    
    // Очищаем очередь обновления
    refreshQueue = [];
    isRefreshing = false;
    
    showNotification('Выход', 'Вы успешно вышли из системы', 'info');
    showLoginForm();
    document.getElementById('authContainer').classList.remove('hidden');
    userInfoContainer.classList.add('hidden');
    tasksContainer.classList.add('hidden');
}

// Очистка данных аутентификации
function clearAuthData() {
    currentUser = null;
    authToken = null;
    refreshToken = null;
    tokenExpiry = null;
    
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('tokenExpiry');
}


// Показать уведомление
function showNotification(title, message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const icon = type === 'success' ? 'fa-check-circle' : 
                 type === 'error' ? 'fa-exclamation-circle' : 
                 'fa-info-circle';
    
    notification.innerHTML = `
        <div class="notification-icon">
            <i class="fas ${icon}"></i>
        </div>
        <div class="notification-content">
            <h4>${title}</h4>
            <p>${message}</p>
        </div>
    `;
    
    notificationContainer.appendChild(notification);
    
    // Автоматическое удаление уведомления
    setTimeout(() => {
        notification.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 5000);
}

// Переключение видимости пароля
function togglePasswordVisibility(e) {
    const targetId = e.target.closest('button').dataset.target;
    const passwordInput = document.getElementById(targetId);
    const icon = e.target.closest('button').querySelector('i');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

// Форматирование даты
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Вспомогательная функция
function capitalizeFirst(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}
// Показать ошибки в форме
function showErrors(formType, errors) {
    clearFormErrors(formType);
    
    errors.forEach(error => {
        const input = document.getElementById(`${formType}${capitalizeFirst(error.field)}`);
        if (input) {
            input.classList.add('error');
        }
        
        const errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        errorElement.id = `${formType}${capitalizeFirst(error.field)}Error`;
        errorElement.textContent = error.message;
        
        // Находим родительский элемент и добавляем ошибку после input
        if (error.field === 'username') {
            const formGroup = input.closest('.form-group');
            if (formGroup) {
                const hint = formGroup.querySelector('.hint');
                if (hint) {
                    formGroup.insertBefore(errorElement, hint.nextSibling);
                } else {
                    formGroup.appendChild(errorElement);
                }
            }
        } else {
            const formGroup = input.closest('.form-group');
            if (formGroup) {
                formGroup.appendChild(errorElement);
            }
        }
    });
}
