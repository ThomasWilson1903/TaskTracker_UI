// Конфигурация приложения
export const API_BASE_URL = 'http://localhost:8080';
export const API_ENDPOINTS = {
    REGISTER: '/register',
    LOGIN: '/login',
    TASKS: '/tasks',
    REFRESH: '/refresh'
};

// Состояние приложения
export const state = {
    currentUser: null,
    authToken: null,
    refreshToken: null,
    tokenExpiry: null,
    isRefreshing: false,
    refreshQueue: []
};

// DOM элементы
export const elements = {
    loginForm: document.getElementById('loginFormElement'),
    registerForm: document.getElementById('registerFormElement'),
    loginFormContainer: document.getElementById('loginForm'),
    registerFormContainer: document.getElementById('registerForm'),
    userInfoContainer: document.getElementById('userInfo'),
    tasksContainer: document.getElementById('tasksContainer'),
    notificationContainer: document.getElementById('notificationContainer'),
    showRegister: document.getElementById('showRegister'),
    showLogin: document.getElementById('showLogin'),
    viewTasksBtn: document.getElementById('viewTasksBtn'),
    backToProfileBtn: document.getElementById('backToProfileBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    loginBtn: document.getElementById('loginBtn'),
    registerBtn: document.getElementById('registerBtn'),
    loginSpinner: document.getElementById('loginSpinner'),
    registerSpinner: document.getElementById('registerSpinner'),
    tasksList: document.getElementById('tasksList'),
    tasksLoading: document.getElementById('tasksLoading')
};