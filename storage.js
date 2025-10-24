const DB_KEY = 'todo-lists';

const getLists = () => {
    return JSON.parse(localStorage.getItem(DB_KEY)) || [];
};

const saveLists = (lists) => {
    localStorage.setItem(DB_KEY, JSON.stringify(lists));
};

const getList = (id) => {
    const lists = getLists();
    return lists.find(list => list.id === id);
};

const createList = (name) => {
    const lists = getLists();
    const newList = {
        id: `list-${Date.now()}`,
        name,
        items: [],
    };
    lists.push(newList);
    saveLists(lists);
    return newList;
};

const updateList = (id, updatedList) => {
    const lists = getLists();
    const index = lists.findIndex(list => list.id === id);
    if (index !== -1) {
        lists[index] = updatedList;
        saveLists(lists);
    }
};

const deleteList = (id) => {
    let lists = getLists();
    lists = lists.filter(list => list.id !== id);
    saveLists(lists);
};

export { getLists, getList, createList, updateList, saveLists, deleteList };
