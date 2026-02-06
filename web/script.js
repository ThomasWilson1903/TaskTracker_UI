// Конфигурация API
const API_BASE_URL = 'http://localhost:8080/api';
const API_ENDPOINTS = {
    REGISTER: '/register',
    LOGIN: '/login',
    TASKS: '/tasks'
};

// Состояние приложения
let currentUser = null;
let authToken = null;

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
    
    if (token && user) {
        authToken = token;
        currentUser = JSON.parse(user);
        showUserInfo();
        updateUserInfo();
    } else {
        showLoginForm();
    }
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
    if (!validateLoginForm(username, password)) {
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
            // Сохраняем токен и данные пользователя
            authToken = data.token;
            currentUser = data.user;
            
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('user', JSON.stringify(currentUser));
            
            showNotification('Успешный вход', 'Добро пожаловать!', 'success');
            showUserInfo();
            updateUserInfo();
        } else {
            showNotification('Ошибка входа', data.message || 'Неверные учетные данные', 'error');
            
            // Показать ошибки
            if (data.details) {
                data.details.forEach(error => {
                    const errorElement = document.getElementById(`login${capitalizeFirst(error.field)}Error`);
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
        loginBtn.disabled = false;
        spinner.classList.add('hidden');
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
    document.getElementById('tokenPreview').textContent = authToken ? 
        `${authToken.substring(0, 20)}...` : 'Токен не найден';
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
    currentUser = null;
    authToken = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    
    showNotification('Выход', 'Вы успешно вышли из системы', 'info');
    showLoginForm();
    document.getElementById('authContainer').classList.remove('hidden');
    userInfoContainer.classList.add('hidden');
    tasksContainer.classList.add('hidden');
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