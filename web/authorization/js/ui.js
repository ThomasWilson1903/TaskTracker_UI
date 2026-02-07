import { elements } from './config.js';

// UI функции
export function showLoginForm() {
    elements.loginFormContainer.classList.add('active');
    elements.registerFormContainer.classList.remove('active');
    clearForm('login');
}

export function showRegisterForm() {
    elements.registerFormContainer.classList.add('active');
    elements.loginFormContainer.classList.remove('active');
    clearForm('register');
}

export function showUserInfo() {
    document.getElementById('authContainer').classList.add('hidden');
    elements.userInfoContainer.classList.remove('hidden');
    elements.tasksContainer.classList.add('hidden');
}

export function showTasksContainer() {
    elements.userInfoContainer.classList.add('hidden');
    elements.tasksContainer.classList.remove('hidden');
}

// Уведомления
export function showNotification(title, message, type = 'info') {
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
    
    elements.notificationContainer.appendChild(notification);
    
    // Автоматическое удаление уведомления
    setTimeout(() => {
        notification.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 5000);
}

// Функции для показа/скрытия элементов
export const uiHelpers = {
    showElement: (element) => {
        if (element) element.classList.remove('hidden');
    },
    
    hideElement: (element) => {
        if (element) element.classList.add('hidden');
    },
    
    toggleElement: (element) => {
        if (element) element.classList.toggle('hidden');
    },
    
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

// Обновление информации о пользователе
export function updateUserInfo(user) {
    if (!user) return;
    
    document.getElementById('welcomeMessage').textContent = `Добро пожаловать, ${user.username}!`;
    document.getElementById('userUsername').textContent = user.username;
    document.getElementById('userId').textContent = user.id;
}