import { API_ENDPOINTS, elements } from './config.js';
import { authFetch } from './api.js';
import { showNotification, uiHelpers, showUserInfo } from './ui.js';
import { formatDate } from './utils.js';

// Работа с задачами
export async function loadTasks() {
    if (!isTokenValid()) {
        showNotification('Ошибка', 'Требуется авторизация', 'error');
        showLoginForm();
        return;
    }
    
    showTasksContainer();
    elements.tasksList.innerHTML = '';
    uiHelpers.showElement(elements.tasksLoading);
    
    try {
        const response = await authFetch(API_ENDPOINTS.TASKS, {
            method: 'GET'
        });
        
        if (response.ok) {
            const data = await response.json();
            displayTasks(data.data || []);
        } else {
            const error = await response.json();
            showNotification('Ошибка', error.message || 'Не удалось загрузить задачи', 'error');
            elements.tasksList.innerHTML = '<p class="no-tasks">Не удалось загрузить задачи</p>';
        }
    } catch (error) {
        console.error('Ошибка при загрузке задач:', error);
        showNotification('Ошибка сети', 'Не удалось подключиться к серверу', 'error');
        elements.tasksList.innerHTML = '<p class="no-tasks">Ошибка при загрузке задач</p>';
    } finally {
        uiHelpers.hideElement(elements.tasksLoading);
    }
}

export function displayTasks(tasks) {
    if (!tasks || tasks.length === 0) {
        elements.tasksList.innerHTML = '<p class="no-tasks">Задачи не найдены</p>';
        return;
    }
    
    elements.tasksList.innerHTML = tasks.map(task => `
        <div class="task-card" data-task-id="${task.id}">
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
    
    // Добавляем обработчики событий для задач
    addTaskEventListeners();
}

export async function createTask(taskData) {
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

export async function updateTask(taskId, updateData) {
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

export async function deleteTask(taskId) {
    try {
        const response = await authFetch(`/tasks/${taskId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showNotification('Задача удалена', 'Задача успешно удалена', 'success');
            return true;
        } else {
            const error = await response.json();
            showNotification('Ошибка', error.message || 'Не удалось удалить задачу', 'error');
            return false;
        }
    } catch (error) {
        console.error('Ошибка при удалении задачи:', error);
        return false;
    }
}

// Вспомогательные функции
function addTaskEventListeners() {
    document.querySelectorAll('.task-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (!e.target.closest('.task-actions')) {
                const taskId = card.dataset.taskId;
                // Можно открыть детальное представление задачи
                console.log('Открыть задачу:', taskId);
            }
        });
    });
}

function isTokenValid() {
    // Импортируем из api.js
    return window.app?.isTokenValid?.() || false;
}

function showLoginForm() {
    // Импортируем из ui.js
    window.app?.showLoginForm?.();
}