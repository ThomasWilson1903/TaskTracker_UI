// Валидация форм
export function validateLoginForm(username, password) {
    const errors = [];
    
    if (!username) {
        errors.push({ field: 'username', message: 'Введите имя пользователя' });
    }
    
    if (!password) {
        errors.push({ field: 'password', message: 'Введите пароль' });
    } else if (password.length < 8) {
        errors.push({ field: 'password', message: 'Пароль должен быть не менее 8 символов' });
    }
    
    return errors;
}

export function validateRegisterForm(username, password, confirmPassword) {
    const errors = [];
    
    if (!username) {
        errors.push({ field: 'username', message: 'Введите имя пользователя' });
    } else if (username.length < 3) {
        errors.push({ field: 'username', message: 'Имя пользователя должно быть не менее 3 символов' });
    } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        errors.push({ field: 'username', message: 'Имя пользователя может содержать только буквы, цифры и подчеркивание' });
    }
    
    if (!password) {
        errors.push({ field: 'password', message: 'Введите пароль' });
    } else if (password.length < 8) {
        errors.push({ field: 'password', message: 'Пароль должен быть не менее 8 символов' });
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
        errors.push({ field: 'password', message: 'Пароль должен содержать заглавные и строчные буквы, цифры' });
    }
    
    if (!confirmPassword) {
        errors.push({ field: 'confirmPassword', message: 'Подтвердите пароль' });
    } else if (password !== confirmPassword) {
        errors.push({ field: 'confirmPassword', message: 'Пароли не совпадают' });
    }
    
    return errors;
}

// Отображение ошибок
export function showErrors(formType, errors) {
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
        
        const formGroup = input.closest('.form-group');
        if (formGroup) {
            const hint = formGroup.querySelector('.hint');
            if (hint) {
                formGroup.insertBefore(errorElement, hint.nextSibling);
            } else {
                formGroup.appendChild(errorElement);
            }
        }
    });
}

// Очистка ошибок
export function clearFormErrors(formType) {
    const errorElements = document.querySelectorAll(`#${formType}Form .error-message`);
    errorElements.forEach(element => element.remove());
    
    const inputElements = document.querySelectorAll(`#${formType}Form input`);
    inputElements.forEach(input => input.classList.remove('error'));
}

// Импорт вспомогательной функции
function capitalizeFirst(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}