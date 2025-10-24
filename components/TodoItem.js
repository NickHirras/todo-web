class TodoItem extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._isEditing = false;
    }

    static get observedAttributes() {
        return ['text', 'checked', 'item-id'];
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (!this._isEditing) {
            this.render();
        }
    }

    connectedCallback() {
        this.render();
        this.shadowRoot.addEventListener('click', (e) => {
            if (e.target.tagName === 'SPAN') {
                this._enterEditMode();
            } else if (e.target.classList.contains('delete-icon')) {
                this.dispatchEvent(new CustomEvent('item-deleted', { bubbles: true, composed: true, detail: this.getAttribute('item-id') }));
            }
        });
    }

    _enterEditMode() {
        this._isEditing = true;
        const text = this.getAttribute('text') || '';
        const span = this.shadowRoot.querySelector('span');
        const input = document.createElement('input');
        input.type = 'text';
        input.value = text;
        span.replaceWith(input);
        input.focus();

        const finishEditing = () => {
            if (!this._isEditing) return;
            this._isEditing = false;
            const newText = input.value.trim();
            if (newText && newText !== text) {
                this.dispatchEvent(new CustomEvent('item-updated', {
                    bubbles: true,
                    composed: true,
                    detail: {
                        itemId: this.getAttribute('item-id'),
                        newText: newText
                    }
                }));
            } else {
                this.render();
            }
        };

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                finishEditing();
            } else if (e.key === 'Escape') {
                this._isEditing = false;
                this.render();
            }
        });

        input.addEventListener('blur', finishEditing);
    }

    render() {
        const text = this.getAttribute('text') || '';
        const isChecked = this.hasAttribute('checked');
        const itemId = this.getAttribute('item-id');

        this.shadowRoot.innerHTML = `
            <style>
                li {
                    list-style: none;
                    padding: 15px;
                    margin-bottom: 10px;
                    border-radius: 5px;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                    display: flex;
                    align-items: center;
                    gap: 15px;
                    cursor: move;
                }
                .completed {
                    text-decoration: line-through;
                    color: #888;
                }
                input[type="checkbox"] {
                    width: 20px;
                    height: 20px;
                    cursor: pointer;
                }
                span {
                    cursor: pointer;
                    flex-grow: 1;
                }
                input[type="text"] {
                    flex-grow: 1;
                    font-size: 1em;
                    border: none;
                    padding: 0;
                }
                .delete-icon {
                    visibility: hidden;
                    cursor: pointer;
                    fill: #888;
                }
                li:hover .delete-icon {
                    visibility: visible;
                }
            </style>
            <li class="${isChecked ? 'completed' : ''}" draggable="true">
                <input type="checkbox" ${isChecked ? 'checked' : ''}>
                <span>${text}</span>
                <svg class="delete-icon" xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 -960 960 960" width="24"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/></svg>
            </li>
        `;

        this.shadowRoot.querySelector('input[type="checkbox"]').addEventListener('change', () => {
            this.dispatchEvent(new CustomEvent('item-toggle', { bubbles: true, composed: true, detail: itemId }));
        });
    }
}

customElements.define('todo-item', TodoItem);
