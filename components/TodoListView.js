import { navigate } from '../app.js';
import { getList, updateList, deleteList } from '../storage.js';

class TodoListView extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._listId = null;
        this.draggedItemId = null;
        this._todoItemLoaded = false;

        this.shadowRoot.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.target.id === 'new-item-text') {
                this.addItem();
            }
        });

        this.shadowRoot.addEventListener('click', (e) => {
            if (e.target.id === 'add-item-btn' || e.target.closest('#add-item-btn')) {
                this.addItem();
            } else if (e.target.id === 'edit-list-name-btn' || e.target.closest('#edit-list-name-btn')) {
                e.stopPropagation(); // Prevent any parent handlers
                this.enterListNameEditMode();
            } else if (e.target.id === 'delete-list-btn' || e.target.closest('#delete-list-btn')) {
                e.stopPropagation(); // Prevent any parent handlers
                this.deleteList();
            } else if (e.target.id === 'back-to-lists' || e.target.closest('#back-to-lists')) {
                e.preventDefault();
                navigate('/');
            }
        });

        this.shadowRoot.addEventListener('item-toggle', (e) => {
            this.toggleItem(e.detail);
        });

        this.shadowRoot.addEventListener('item-updated', (e) => {
            const { itemId, newText } = e.detail;
            this.updateItemText(itemId, newText);
        });

        this.shadowRoot.addEventListener('item-deleted', (e) => {
            this.deleteItem(e.detail);
        });

        // Drag and drop listeners
        this.shadowRoot.addEventListener('dragstart', this.handleDragStart.bind(this));
        this.shadowRoot.addEventListener('dragover', this.handleDragOver.bind(this));
        this.shadowRoot.addEventListener('dragleave', this.handleDragLeave.bind(this));
        this.shadowRoot.addEventListener('drop', this.handleDrop.bind(this));
        this.shadowRoot.addEventListener('dragend', this.handleDragEnd.bind(this));
    }

    static get observedAttributes() {
        return ['list-id'];
    }

    async attributeChangedCallback(name, oldValue, newValue) {
        if (name === 'list-id') {
            this._listId = newValue;
            await this.render();
        }
    }

    async connectedCallback() {
        // Lazy-load TodoItem component only when needed
        if (!this._todoItemLoaded) {
            await import('./TodoItem.js');
            this._todoItemLoaded = true;
        }
        this.render();
        this.shadowRoot.getElementById('new-item-text').focus();
    }

    async render() {
        const list = getList(this._listId);

        if (!list) {
            this.shadowRoot.innerHTML = `<p>List not found.</p>`;
            return;
        }

        const pendingItems = list.items.filter(item => !item.completed);
        const completedItems = list.items.filter(item => item.completed);

        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    display: block;
                }
                #back-to-lists {
                    display: inline-flex;
                    align-items: center;
                    margin-bottom: 1.5rem;
                    color: var(--md-sys-color-primary, #006EFF);
                    text-decoration: none;
                    cursor: pointer;
                    font: var(--md-sys-typescale-label-large, 500 14px/20px 'Roboto Flex');
                    transition: all 0.2s cubic-bezier(0.2, 0, 0, 1);
                }
                #back-to-lists:hover {
                    opacity: 0.8;
                    transform: translateX(-4px);
                }
                #back-to-lists:active {
                    transform: translateX(0);
                }
                .add-item {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 2rem;
                }
                .material-input {
                    flex: 1;
                    background-color: var(--md-sys-color-surface, #FAFAFF);
                    border: 1px solid var(--md-sys-color-outline, #73777F);
                    border-radius: var(--md-sys-shape-corner-medium, 16px);
                    padding: 14px 16px;
                    font: var(--md-sys-typescale-body-large, 400 16px/24px 'Roboto Flex');
                    color: var(--md-sys-color-on-surface, #1A1C1E);
                    transition: all 0.2s cubic-bezier(0.2, 0, 0, 1);
                    width: 100%;
                    min-width: 0;
                }
                .material-input:hover {
                    border-color: var(--md-sys-color-on-surface, #1A1C1E);
                }
                .material-input:focus {
                    outline: none;
                    border-color: var(--md-sys-color-primary, #006EFF);
                    border-width: 2px;
                    padding: 13px 15px;
                }
                .material-input::placeholder {
                    color: var(--md-sys-color-on-surface-variant, #43474E);
                }
                .material-button {
                    background-color: var(--md-sys-color-primary, #006EFF);
                    color: var(--md-sys-color-on-primary, #FFFFFF);
                    border: none;
                    padding: 12px 24px;
                    border-radius: var(--md-sys-shape-corner-large, 24px);
                    cursor: pointer;
                    font: var(--md-sys-typescale-label-large, 500 14px/20px 'Roboto Flex');
                    font-weight: 500;
                    transition: all 0.2s cubic-bezier(0.2, 0, 0, 1);
                    box-shadow: 0px 1px 2px rgba(0, 0, 0, 0.08), 0px 2px 8px rgba(0, 0, 0, 0.12);
                    min-height: 40px;
                    white-space: nowrap;
                }
                .material-button:hover {
                    background-color: var(--md-sys-color-primary, #006EFF);
                    opacity: 0.92;
                    box-shadow: 0px 2px 4px rgba(0, 0, 0, 0.08), 0px 4px 12px rgba(0, 0, 0, 0.12);
                    transform: translateY(-1px);
                }
                .material-button:active {
                    box-shadow: 0px 1px 2px rgba(0, 0, 0, 0.08), 0px 2px 8px rgba(0, 0, 0, 0.12);
                    transform: translateY(0);
                }
                .title-container {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 2rem;
                    padding: 8px 0;
                }
                .icons {
                    display: flex;
                    gap: 8px;
                }
                #edit-list-name-btn, #delete-list-btn {
                    visibility: hidden;
                    cursor: pointer;
                    fill: var(--md-sys-color-on-surface-variant, #43474E);
                    transition: all 0.2s cubic-bezier(0.2, 0, 0, 1);
                    padding: 8px;
                    border-radius: 50%;
                }
                #edit-list-name-btn:hover, #delete-list-btn:hover {
                    background: var(--md-sys-color-surface-variant, #DFE2EB);
                    transform: scale(1.1);
                }
                .title-container:hover #edit-list-name-btn, .title-container:hover #delete-list-btn {
                    visibility: visible;
                }
                h1 {
                    margin: 0.67em 0;
                    color: var(--md-sys-color-on-surface, #1A1C1E);
                }
                .list-name-input {
                    font: var(--md-sys-typescale-headline-large, 400 32px/40px 'Roboto Flex');
                    font-weight: 500;
                    border: none;
                    padding: 0;
                    margin: 0.67em 0;
                    background: transparent;
                    color: var(--md-sys-color-on-surface, #1A1C1E);
                    outline: none;
                    width: 100%;
                }
                h2 {
                    margin-top: 2.5rem;
                    margin-bottom: 1rem;
                    color: var(--md-sys-color-on-surface-variant, #43474E);
                    font: var(--md-sys-typescale-headline-small, 500 24px/32px 'Roboto Flex');
                }
                .dragging {
                    opacity: 0.5 !important;
                    transform: scale(0.95);
                }
                .drag-over {
                    background-color: var(--md-sys-color-secondary-container, #D9E6ED) !important;
                    border: 2px dashed var(--md-sys-color-primary, #006EFF);
                }
                #pending-items, #completed-items {
                    animation: fadeIn 0.3s cubic-bezier(0.2, 0, 0, 1);
                }
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(8px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            </style>
            <div>
                <a href="/" id="back-to-lists">&larr; Back to Lists</a>
                <div class="title-container">
                    <h1>${list.name}</h1>
                    <div class="icons">
                        <button id="edit-list-name-btn" class="icon-button" aria-label="Edit list name">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 -960 960 960"><path d="M200-200h57l391-391-57-57-391 391v57Zm-80 80v-170l528-527q12-11 26.5-17t30.5-6q16 0 31 6t27 18l55 56q12 11 17.5 26t5.5 30q0 16-5.5 30.5T817-647L290-120H120Zm640-584-56-56 56 56Zm-141 85-28-29 57 57-29-28Z"/></svg>
                        </button>
                        <button id="delete-list-btn" class="icon-button" aria-label="Delete list">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 -960 960 960"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/></svg>
                        </button>
                    </div>
                </div>
                <div class="add-item">
                    <input type="text" id="new-item-text" class="material-input" placeholder="Add a new item" autocomplete="off">
                    <button id="add-item-btn" class="material-button">Add</button>
                </div>
                <div id="pending-items">
                    ${pendingItems.map(item => `<todo-item item-id="${item.id}" text="${item.text}" ${item.completed ? 'checked' : ''}></todo-item>`).join('')}
                </div>
                ${completedItems.length > 0 ? `
                    <h2>Completed</h2>
                    <div id="completed-items">
                        ${completedItems.map(item => `<todo-item item-id="${item.id}" text="${item.text}" ${item.completed ? 'checked' : ''}></todo-item>`).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    }

    handleDragStart(e) {
        const target = e.target.closest('todo-item');
        if (target) {
            this.draggedItemId = target.getAttribute('item-id');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', this.draggedItemId);
            setTimeout(() => {
                target.classList.add('dragging');
            }, 0);
        }
    }

    handleDragOver(e) {
        e.preventDefault();
        const target = e.target.closest('todo-item');
        if (target && target.getAttribute('item-id') !== this.draggedItemId) {
            target.classList.add('drag-over');
        }
    }

    handleDragLeave(e) {
        const target = e.target.closest('todo-item');
        if (target) {
            target.classList.remove('drag-over');
        }
    }

    handleDrop(e) {
        e.preventDefault();
        const target = e.target.closest('todo-item');
        if (target) {
            target.classList.remove('drag-over');
            const droppedOnItemId = target.getAttribute('item-id');
            if (this.draggedItemId !== droppedOnItemId) {
                const list = getList(this._listId);
                const draggedIndex = list.items.findIndex(item => item.id === this.draggedItemId);
                const droppedOnIndex = list.items.findIndex(item => item.id === droppedOnItemId);
                const [draggedItem] = list.items.splice(draggedIndex, 1);
                list.items.splice(droppedOnIndex, 0, draggedItem);
                updateList(this._listId, list);
                this.render();
            }
        }
    }

    handleDragEnd(e) {
        const target = e.target.closest('todo-item');
        if(target) {
            target.classList.remove('dragging');
        }
        this.draggedItemId = null;
    }

    addItem() {
        const input = this.shadowRoot.getElementById('new-item-text');
        const text = input.value.trim();
        if (text) {
            const list = getList(this._listId);
            const newItem = {
                id: `item-${Date.now()}`,
                text,
                completed: false,
            };
            list.items.push(newItem);
            updateList(this._listId, list);
            input.value = '';
            this.render();
            this.shadowRoot.getElementById('new-item-text').focus();
        }
    }

    toggleItem(itemId) {
        const list = getList(this._listId);
        const item = list.items.find(i => i.id === itemId);
        if (item) {
            item.completed = !item.completed;
            updateList(this._listId, list);
            this.render();
        }
    }

    updateItemText(itemId, newText) {
        const list = getList(this._listId);
        const item = list.items.find(i => i.id === itemId);
        if (item) {
            item.text = newText;
            updateList(this._listId, list);
            const todoItemElement = this.shadowRoot.querySelector(`todo-item[item-id="${itemId}"]`);
            if (todoItemElement) {
                todoItemElement.setAttribute('text', newText);
            }
        }
    }

    enterListNameEditMode() {
        const h1 = this.shadowRoot.querySelector('h1');
        const list = getList(this._listId);
        const input = document.createElement('input');
        input.type = 'text';
        input.value = list.name;
        input.classList.add('list-name-input');
        h1.replaceWith(input);
        input.focus();

        const finishEditing = () => {
            const newName = input.value.trim();
            if (newName && newName !== list.name) {
                list.name = newName;
                updateList(this._listId, list);
            }
            this.render();
        };

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                finishEditing();
            }
        });

        input.addEventListener('blur', finishEditing);
    }

    deleteList() {
        if (confirm('Are you sure you want to delete this list?')) {
            deleteList(this._listId);
            navigate('/');
        }
    }

    deleteItem(itemId) {
        const list = getList(this._listId);
        list.items = list.items.filter(item => item.id !== itemId);
        updateList(this._listId, list);
        this.render();
    }
}

customElements.define('todo-list-view', TodoListView);
