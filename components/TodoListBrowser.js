import { navigate } from '../app.js';
import { getLists, createList, updateList, saveLists, deleteList } from '../storage.js';

class TodoListBrowser extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.draggedItemId = null;

        this.shadowRoot.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.target.id === 'new-list-name') {
                this.createList();
            }
        });

        this.shadowRoot.addEventListener('click', (e) => {
            const target = e.target;

            if (target.id === 'create-list-btn' || target.closest('#create-list-btn')) {
                this.createList();
                return;
            }

            if (target.closest('[data-action="edit"]')) {
                e.stopPropagation(); // Prevent parent from handling the click
                const li = target.closest('li');
                const listId = li.dataset.id;
                this.enterEditMode(listId);
                return;
            }

            if (target.closest('[data-action="delete"]')) {
                e.stopPropagation(); // Prevent parent from handling the click
                const li = target.closest('li');
                const listId = li.dataset.id;
                this.deleteList(listId);
                return;
            }

            if (target.closest('li[data-id]')) {
                const li = target.closest('li[data-id]');
                const actionElement = target.closest('[data-action]');
                if (!actionElement) {
                    navigate(`/${li.dataset.id}`);
                }
            }
        });

        // Drag and drop listeners
        this.shadowRoot.addEventListener('dragstart', this.handleDragStart.bind(this));
        this.shadowRoot.addEventListener('dragover', this.handleDragOver.bind(this));
        this.shadowRoot.addEventListener('dragleave', this.handleDragLeave.bind(this));
        this.shadowRoot.addEventListener('drop', this.handleDrop.bind(this));
        this.shadowRoot.addEventListener('dragend', this.handleDragEnd.bind(this));
    }

    connectedCallback() {
        this.render();
        this.shadowRoot.getElementById('new-list-name').focus();
    }

    render() {
        const lists = getLists();
        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    display: block;
                }
                h1 {
                    margin-bottom: 2rem;
                    color: var(--md-sys-color-on-surface, #1A1C1E);
                    font: var(--md-sys-typescale-headline-large, 400 32px/40px 'Roboto Flex');
                }
                ul {
                    list-style: none;
                    padding: 0;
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
                li {
                    background-color: var(--md-sys-color-surface-container, #F2F1F9);
                    padding: 20px;
                    margin-bottom: 12px;
                    border-radius: 16px;
                    box-shadow: 0px 1px 2px rgba(0, 0, 0, 0.08), 0px 2px 8px rgba(0, 0, 0, 0.12);
                    cursor: pointer;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    transition: all 0.2s cubic-bezier(0.2, 0, 0, 1);
                    font: var(--md-sys-typescale-body-large, 400 16px/24px 'Roboto Flex');
                }
                li:hover {
                    box-shadow: 0px 2px 4px rgba(0, 0, 0, 0.08), 0px 4px 12px rgba(0, 0, 0, 0.12);
                    transform: translateY(-2px);
                }
                li:active {
                    transform: translateY(0) scale(0.98);
                }
                .list-name {
                    flex-grow: 1;
                    color: var(--md-sys-color-on-surface-container, #1C1B1F);
                    font-weight: 500;
                }
                .create-new {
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
                .edit-icon, .delete-icon {
                    visibility: hidden;
                    cursor: pointer;
                    fill: var(--md-sys-color-on-surface-variant, #43474E);
                    transition: all 0.2s cubic-bezier(0.2, 0, 0, 1);
                    padding: 8px;
                    border-radius: 50%;
                }
                .edit-icon:hover, .delete-icon:hover {
                    background: var(--md-sys-color-surface-variant, #DFE2EB);
                    transform: scale(1.1);
                }
                .icons {
                    display: flex;
                    gap: 8px;
                }
                li:hover .edit-icon, li:hover .delete-icon {
                    visibility: visible;
                }
                .list-name-input {
                    font: var(--md-sys-typescale-body-large, 400 16px/24px 'Roboto Flex');
                    font-weight: 500;
                    border: none;
                    padding: 0;
                    flex-grow: 1;
                    background: transparent;
                    color: var(--md-sys-color-on-surface-container, #1C1B1F);
                    outline: none;
                    width: 100%;
                }
                .dragging {
                    opacity: 0.5 !important;
                    transform: scale(0.95);
                }
                .drag-over {
                    background-color: var(--md-sys-color-secondary-container, #D9E6ED) !important;
                    border: 2px dashed var(--md-sys-color-primary, #006EFF);
                }
            </style>
            <div>
                <h1>My TODO Lists</h1>
                <div class="create-new">
                    <input type="text" id="new-list-name" class="material-input" placeholder="Enter new list name" autocomplete="off">
                    <button id="create-list-btn" class="material-button">Create List</button>
                </div>
                <ul>
                    ${lists.map(list => `
                        <li data-id="${list.id}" draggable="true">
                            <span class="list-name">${list.name}</span>
                            <div class="icons">
                                <button class="icon-button edit-icon" data-action="edit" aria-label="Edit list name">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 -960 960 960"><path d="M200-200h57l391-391-57-57-391 391v57Zm-80 80v-170l528-527q12-11 26.5-17t30.5-6q16 0 31 6t27 18l55 56q12 11 17.5 26t5.5 30q0 16-5.5 30.5T817-647L290-120H120Zm640-584-56-56 56 56Zm-141 85-28-29 57 57-29-28Z"/></svg>
                                </button>
                                <button class="icon-button delete-icon" data-action="delete" aria-label="Delete list">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 -960 960 960"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/></svg>
                                </button>
                            </div>
                        </li>`).join('')}
                </ul>
            </div>
        `;
    }

    handleDragStart(e) {
        const target = e.target.closest('li[data-id]');
        if (target) {
            this.draggedItemId = target.dataset.id;
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', this.draggedItemId);
            setTimeout(() => {
                target.classList.add('dragging');
            }, 0);
        }
    }

    handleDragOver(e) {
        e.preventDefault();
        const target = e.target.closest('li[data-id]');
        if (target && target.dataset.id !== this.draggedItemId) {
            target.classList.add('drag-over');
        }
    }

    handleDragLeave(e) {
        const target = e.target.closest('li[data-id]');
        if (target) {
            target.classList.remove('drag-over');
        }
    }

    handleDrop(e) {
        e.preventDefault();
        const target = e.target.closest('li[data-id]');
        if (target) {
            target.classList.remove('drag-over');
            const droppedOnItemId = target.dataset.id;
            if (this.draggedItemId !== droppedOnItemId) {
                let lists = getLists();
                const draggedIndex = lists.findIndex(list => list.id === this.draggedItemId);
                const droppedOnIndex = lists.findIndex(list => list.id === droppedOnItemId);
                const [draggedItem] = lists.splice(draggedIndex, 1);
                lists.splice(droppedOnIndex, 0, draggedItem);
                saveLists(lists);
                this.render();
            }
        }
    }

    handleDragEnd(e) {
        const target = e.target.closest('li[data-id]');
        if(target) {
            target.classList.remove('dragging');
        }
        this.draggedItemId = null;
    }

    createList() {
        const input = this.shadowRoot.getElementById('new-list-name');
        const newListName = input.value.trim();
        if (newListName) {
            const newList = createList(newListName);
            navigate(`/${newList.id}`);
        }
    }

    enterEditMode(listId) {
        const li = this.shadowRoot.querySelector(`li[data-id="${listId}"]`);
        const listNameSpan = li.querySelector('.list-name');
        const currentName = listNameSpan.textContent;

        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentName;
        input.classList.add('list-name-input', 'material-input');

        listNameSpan.replaceWith(input);
        input.focus();

        const finishEditing = () => {
            const newName = input.value.trim();
            if (newName && newName !== currentName) {
                const lists = getLists();
                const listToUpdate = lists.find(list => list.id === listId);
                if (listToUpdate) {
                    listToUpdate.name = newName;
                    updateList(listId, listToUpdate);
                }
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

    deleteList(listId) {
        if (confirm('Are you sure you want to delete this list?')) {
            deleteList(listId);
            this.render();
        }
    }
}

customElements.define('todo-list-browser', TodoListBrowser);
