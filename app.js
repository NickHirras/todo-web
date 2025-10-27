import './storage.js';
import './components/TodoListBrowser.js';

const app = document.getElementById('app');

const routes = {
    '/': 'todo-list-browser',
    '/{id}': 'todo-list-view',
};

// Cache for loaded components to avoid re-loading
const loadedComponents = {
    'TodoListView': false,
    'TodoItem': false
};

const navigate = (path) => {
    window.history.pushState({}, path, window.location.origin + path);
    render(path);
};

const render = async (path) => {
    const idMatch = path.match(/^\/([a-zA-Z0-9_-]+)$/);
    let element = '';

    if (idMatch) {
        // Lazy-load TodoListView component only when needed
        if (!loadedComponents['TodoListView']) {
            await import('./components/TodoListView.js');
            loadedComponents['TodoListView'] = true;
        }
        element = document.createElement('todo-list-view');
        element.setAttribute('list-id', idMatch[1]);
    } else if (path === '/') {
        element = document.createElement('todo-list-browser');
    } else {
        // Fallback for 404
        element = document.createElement('h1');
        element.textContent = '404 - Not Found';
    }

    app.innerHTML = '';
    app.appendChild(element);
};

window.addEventListener('popstate', () => {
    render(window.location.pathname);
});

document.addEventListener('DOMContentLoaded', () => {
    render(window.location.pathname);
});

export { navigate };
