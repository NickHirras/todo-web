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
            } else if (e.target.closest('.delete-icon')) {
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
                    padding: 16px;
                    margin-bottom: 12px;
                    border-radius: 16px;
                    background: var(--md-sys-color-surface-container, #F2F1F9);
                    box-shadow: 0px 1px 2px rgba(0, 0, 0, 0.08), 0px 2px 8px rgba(0, 0, 0, 0.12);
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    cursor: move;
                    transition: all 0.2s cubic-bezier(0.2, 0, 0, 1);
                    font: var(--md-sys-typescale-body-large, 400 16px/24px 'Roboto Flex');
                    color: var(--md-sys-color-on-surface, #1A1C1E);
                }
                li:hover {
                    box-shadow: 0px 2px 4px rgba(0, 0, 0, 0.08), 0px 4px 12px rgba(0, 0, 0, 0.12);
                    transform: translateY(-2px);
                }
                li:active {
                    transform: translateY(0);
                }
                .completed {
                    text-decoration: line-through;
                    color: var(--md-sys-color-on-surface-variant, #43474E);
                    opacity: 0.6;
                }
                input[type="checkbox"] {
                    width: 24px;
                    height: 24px;
                    cursor: pointer;
                    accent-color: var(--md-sys-color-primary, #006EFF);
                    flex-shrink: 0;
                }
                span {
                    cursor: pointer;
                    flex-grow: 1;
                    word-break: break-word;
                }
                input[type="text"] {
                    flex-grow: 1;
                    font: var(--md-sys-typescale-body-large, 400 16px/24px 'Roboto Flex');
                    border: none;
                    padding: 0;
                    background: transparent;
                    color: var(--md-sys-color-on-surface, #1A1C1E);
                    outline: none;
                    width: 100%;
                }
                .delete-icon {
                    visibility: hidden;
                    flex-shrink: 0;
                    background: transparent;
                    border: none;
                    border-radius: 50%;
                    padding: 8px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s cubic-bezier(0.2, 0, 0, 1);
                    color: var(--md-sys-color-error, #BA1A1A);
                    width: 40px;
                    height: 40px;
                }
                li:hover .delete-icon {
                    visibility: visible;
                }
                .delete-icon:hover {
                    background: var(--md-sys-color-error-container, #FFDAD6);
                    transform: scale(1.1);
                }
                .delete-icon svg {
                    width: 24px;
                    height: 24px;
                    fill: currentColor;
                }
                @keyframes slideIn {
                    from {
                        opacity: 0;
                        transform: translateY(-8px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            </style>
            <li class="${isChecked ? 'completed' : ''}" draggable="true" style="animation: slideIn 0.2s cubic-bezier(0.2, 0, 0, 1);">
                <input type="checkbox" ${isChecked ? 'checked' : ''}>
                <span>${text}</span>
                <button class="delete-icon" aria-label="Delete item">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 -960 960 960"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/></svg>
                </button>
            </li>
        `;

        this.shadowRoot.querySelector('input[type="checkbox"]').addEventListener('change', () => {
            this.dispatchEvent(new CustomEvent('item-toggle', { bubbles: true, composed: true, detail: itemId }));
        });
    }
}

customElements.define('todo-item', TodoItem);
