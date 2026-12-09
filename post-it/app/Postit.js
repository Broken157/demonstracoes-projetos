let postItCount = 0;
let activeCount = 0;
let minimizedCount = 0;
let quantpostit = 0;
let availableNumbers = [];
const storageKey = 'postit.notes.v1';
const colors = ['#FFF19C', '#FAD0DD', '#C9EBFF', '#D8F3C4', '#E7D7FD'];

/**
 * Aguarda o carregamento do DOM para adicionar os event listeners principais.
 */
document.addEventListener('DOMContentLoaded', function () {
    const newPostItButton = document.getElementById('newPostIt');
    const deleteAllButton = document.getElementById('deleteAllPostIts');
    const instructionsButton = document.getElementById('instructions');
    const closeModalButton = document.getElementById('closeModal');
    const modal = document.getElementById('myModal');
    const postItTextInput = document.getElementById('postItText');

    newPostItButton.addEventListener('click', () => createPostIt());
    restoreNotes();
    document.getElementById('exportNotes').addEventListener('click', exportNotes);
    document.getElementById('importNotes').addEventListener('change', importNotes);
    deleteAllButton.addEventListener('click', deleteAllPostIts);
    instructionsButton.addEventListener('click', showInstructions);

    // Fecha o modal ao clicar no 'x'
    closeModalButton.addEventListener('click', () => {
        modal.close();
    });

    // Fecha o modal ao clicar fora do conteúdo
    window.addEventListener('click', (event) => {
        if (event.target == modal) {
            modal.close();
        }
    });

    // Permite criar post-it com a tecla 'Enter'
    postItTextInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault(); // Impede a quebra de linha no textarea
            createPostIt();
        }
    });
});

/**
 * Exibe o modal com um conteúdo customizado.
 * @param {string} content - O HTML ou texto a ser exibido no modal.
 */
function showModal(content, formattedInstructions = false) {
    const message = document.getElementById('modalText');
    if (formattedInstructions) message.innerHTML = content;
    else message.textContent = content;
    const dialog = document.getElementById('myModal');
    if (!dialog.open) dialog.showModal();
}

/**
 * Cria um novo post-it.
 */
function createPostIt(saved = null) {
    const postItTextInput = document.getElementById('postItText');
    const postItText = saved?.text ?? postItTextInput.value.trim();

    if (postItText === "") {
        showModal("Por favor, escreva algo no post-it.");
        return;
    }

    if (postItText.length > 155) {
        showModal("O texto não pode exceder 155 caracteres.");
        return;
    }

    postItCount++;
    activeCount++;

    let postItNumberValue;
    if (saved) {
        postItNumberValue = saved.number;
        quantpostit = Math.max(quantpostit, saved.number);
    } else if (availableNumbers.length > 0) {
        availableNumbers.sort((a, b) => a - b);
        postItNumberValue = availableNumbers.shift();
    } else {
        quantpostit++;
        postItNumberValue = quantpostit;
    }

    const postIt = document.createElement('div');
    postIt.className = 'post-it';
    postIt.dataset.number = postItNumberValue;
    const board = document.getElementById('postItContainer');
    const position = saved ?? freePosition(board);
    postIt.style.top = position.top + 'px';
    postIt.style.left = position.left + 'px';
    if (position.top + 250 > board.clientHeight) {
        board.style.minHeight = (position.top + 270) + 'px';
    }
    postIt.style.backgroundColor = saved?.color ?? getRandomColor();
    postIt.dataset.createdAt = saved?.createdAt ?? new Date().toISOString();

    const postItNumber = document.createElement('button');
    postItNumber.className = 'post-it-number';
    postItNumber.textContent = postItNumberValue;
    postItNumber.addEventListener('click', () => {
        showModal(postIt.querySelector('.post-it-text').textContent);
    });

    const textDiv = document.createElement('div');
    textDiv.className = 'post-it-text';
    textDiv.textContent = postItText;

    const dateDiv = document.createElement('div');
    dateDiv.className = 'post-it-date';
    dateDiv.textContent = formatDate(new Date(postIt.dataset.createdAt));

    const buttonsDiv = document.createElement('div');
    buttonsDiv.className = 'post-it-buttons';

    const colorButton = document.createElement('button');
    colorButton.innerHTML = '🎨';
    colorButton.title = "Mudar cor";
    colorButton.setAttribute('aria-label', "Mudar cor");
    colorButton.addEventListener('click', () => {
        postIt.style.backgroundColor = getRandomColor();
        setContrast(postIt);
        saveNotes();
    });

    const editButton = document.createElement('button');
    editButton.innerHTML = '✎';
    editButton.title = "Editar";
    editButton.setAttribute('aria-label', "Editar");
    editButton.addEventListener('click', () => editPostIt(postIt));

    const minimizeButton = document.createElement('button');
    minimizeButton.innerHTML = '➖';
    minimizeButton.title = "Minimizar";
    minimizeButton.setAttribute('aria-label', "Minimizar");
    minimizeButton.addEventListener('click', () => minimizePostIt(postIt));

    const closeButton = document.createElement('button');
    closeButton.innerHTML = '❌';
    closeButton.title = "Excluir nota";
    closeButton.setAttribute('aria-label', "Excluir nota");
    closeButton.addEventListener('click', () => {
        // Verifica se o post-it estava minimizado ou ativo antes de remover
        if (postIt.style.display === 'none') {
            minimizedCount--;
            const minimizedItem = document.querySelector(`#minimizedContainer > .minimized[data-number='${postIt.dataset.number}']`);
            if (minimizedItem) minimizedItem.remove();
        } else {
            activeCount--;
        }

        postIt.remove();
        postItCount--;
        availableNumbers.push(postItNumberValue);
        updateCounter();
        saveNotes();
    });

    buttonsDiv.append(colorButton, editButton, minimizeButton, closeButton);
    postIt.append(postItNumber, dateDiv, buttonsDiv, textDiv);
    board.appendChild(postIt);

    updateCounter();
    makeDraggable(postIt);
    setContrast(postIt);
    if (saved?.minimized) minimizePostIt(postIt, false);
    if (!saved) {
        postItTextInput.value = "";
        postItTextInput.focus();
        saveNotes();
    }
}

/**
 * Edita o texto de um post-it existente.
 * @param {HTMLElement} postIt - O elemento do post-it a ser editado.
 */
function editPostIt(postIt) {
    const textDiv = postIt.querySelector('.post-it-text');
    const currentText = textDiv.textContent;
    const newText = prompt("Edite o texto:", currentText);

    if (newText === null) return; // Usuário cancelou

    if (!newText.trim()) {
        showModal('Escreva algo no post-it antes de salvar.');
        return;
    }
    if (newText.trim().length > 155) {
        showModal("O texto não pode exceder 155 caracteres.");
        return;
    }

    textDiv.textContent = newText.trim();
    saveNotes();
}

/**
 * Minimiza um post-it.
 * @param {HTMLElement} postIt - O elemento do post-it a ser minimizado.
 */
function minimizePostIt(postIt, persist = true) {
    if (postIt.style.display === 'none') return;

    postIt.style.display = 'none';

    const minimizedDiv = document.createElement('button');
    minimizedDiv.className = 'minimized';
    minimizedDiv.dataset.number = postIt.dataset.number;
    minimizedDiv.style.backgroundColor = postIt.style.backgroundColor;
    minimizedDiv.textContent = 'Restaurar ' + postIt.dataset.number;
    setContrast(minimizedDiv, true);

    minimizedDiv.addEventListener('click', () => {
        postIt.style.display = 'flex';
        minimizedDiv.remove();
        activeCount++;
        minimizedCount--;
        updateCounter();
        postIt.querySelector('button').focus();
        saveNotes();
    });

    document.getElementById('minimizedContainer').appendChild(minimizedDiv);
    minimizedCount++;
    activeCount--;
    updateCounter();
    if (persist) {
        minimizedDiv.focus();
        saveNotes();
    }
}

/**
 * Torna um elemento arrastável.
 * @param {HTMLElement} element - O elemento a ser tornado arrastável.
 */
function makeDraggable(element) {
    let offsetX, offsetY;

    const move = (e) => {
        e.preventDefault();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const board = element.parentElement;
        let bounds = board.getBoundingClientRect();
        element.style.left = Math.max(0, Math.min(board.clientWidth - element.offsetWidth, clientX - offsetX - bounds.left)) + 'px';
        element.style.top = Math.max(0, Math.min(board.clientHeight - element.offsetHeight, clientY - offsetY - bounds.top)) + 'px';
    };

    const stopMove = () => {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', stopMove);
        document.removeEventListener('touchmove', move);
        document.removeEventListener('touchend', stopMove);
        document.removeEventListener('touchcancel', stopMove);
        saveNotes();
    };

    const startMove = (e) => {
        if (e.target.closest('button') || (e.type === 'mousedown' && e.button !== 0)) return;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        offsetX = clientX - element.getBoundingClientRect().left;
        offsetY = clientY - element.getBoundingClientRect().top;

        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', stopMove);
        document.addEventListener('touchmove', move, { passive: false });
        document.addEventListener('touchend', stopMove);
        document.addEventListener('touchcancel', stopMove);
    };

    element.addEventListener('mousedown', startMove);
    element.addEventListener('touchstart', startMove);
}

/**
 * Gera uma cor hexadecimal aleatória.
 * @returns {string} A cor em formato hexadecimal.
 */
function getRandomColor() {
    return colors[Math.floor(Math.random() * colors.length)];
}

/**
 * Define a cor do texto (preto ou branco) com base no contraste do fundo.
 * @param {HTMLElement} element - O elemento (post-it ou minimizado).
 * @param {boolean} isMinimized - Flag para saber se é um item minimizado.
 */
function setContrast(element, isMinimized = false) {
    const backgroundColor = element.style.backgroundColor;
    const [r, g, b] = backgroundColor.match(/\d+/g).map(Number);

    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    const textColor = brightness > 128 ? 'black' : 'white';

    element.style.color = textColor;
    if (!isMinimized) {
        element.querySelectorAll('.post-it-number, .post-it-text, .post-it-date').forEach(el => {
            el.style.color = textColor;
        });
    }
}

/**
 * Atualiza os contadores na tela.
 */
function updateCounter() {
    document.getElementById('totalCount').textContent = postItCount;
    document.getElementById('activeCount').textContent = activeCount;
    document.getElementById('minimizedCount').textContent = minimizedCount;
}

/**
 * Apaga todos os post-its da tela.
 */
function deleteAllPostIts(persist = true) {
    document.getElementById('postItContainer').innerHTML = '';
    document.getElementById('minimizedContainer').innerHTML = '';
    postItCount = 0;
    activeCount = 0;
    minimizedCount = 0;
    quantpostit = 0;
    availableNumbers = [];
    document.getElementById('postItContainer').style.removeProperty('min-height');
    updateCounter();
    if (persist) saveNotes();
}

/**
 * Formata um objeto Date para o formato "dd/mm/aaaa hh:mm".
 * @param {Date} date - O objeto de data.
 * @returns {string} A data formatada.
 */
function formatDate(date) {
    const options = {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: false
    };
    return date.toLocaleString('pt-BR', options);
}

/**
 * Exibe as instruções de uso no modal.
 */
function showInstructions() {
    const instructionsText = `
        <h3>Instruções</h3>
        <ul>
            <li>Escreva algo (máx. 155 caracteres) e clique em 'Criar Post-it' ou pressione <b>Enter</b>.</li>
            <li>Arraste os post-its para movê-los pela tela.</li>
            <li>Use os botões no canto do post-it para:
                <ul>
                    <li><b>🎨</b>: Mudar a cor.</li>
                    <li><b>✎</b>: Editar o texto.</li>
                    <li><b>➖</b>: Minimizar o post-it.</li>
                    <li><b>❌</b>: Excluir o post-it.</li>
                </ul>
            </li>
            <li>Clique no <b>número</b> do post-it para visualizar seu conteúdo em um pop-up.</li>
            <li>Clique em um post-it na barra inferior para restaurá-lo.</li>
            <li>Use o botão <b>🗑️</b> para apagar todos os post-its.</li>
        </ul>
    `;
    showModal(instructionsText, true);
}
function freePosition(board) {
    const gap = 18;
    const size = 250;
    const step = size + gap;
    const columns = Math.max(1, Math.floor((board.clientWidth + gap) / step));
    const occupied = [...board.querySelectorAll('.post-it')].filter(note => note.style.display !== 'none')
        .map(note => ({ left: parseFloat(note.style.left), top: parseFloat(note.style.top) }));
    for (let index = 0; ; index++) {
        const left = (index % columns) * step;
        const top = Math.floor(index / columns) * step;
        if (occupied.every(note => Math.abs(note.left - left) >= size || Math.abs(note.top - top) >= size)) {
            return {left, top};
        }
    }
}

function collectNotes() {
    return [...document.querySelectorAll('#postItContainer .post-it')].map(note => ({
        number: Number(note.dataset.number),
        text: note.querySelector('.post-it-text').textContent,
        createdAt: note.dataset.createdAt,
        color: note.style.backgroundColor,
        left: parseFloat(note.style.left),
        top: parseFloat(note.style.top),
        minimized: note.style.display === 'none'
    }));
}

function saveNotes() {
    try {
        localStorage.setItem(storageKey, JSON.stringify(collectNotes()));
        document.getElementById('storageStatus').hidden = true;
    } catch {
        storageWarning('O navegador não conseguiu salvar as notas neste dispositivo.');
    }
}

function decodeNotes(raw) {
    const notes = JSON.parse(raw);
    if (!Array.isArray(notes)) throw new TypeError('Arquivo de notas inválido.');
    const seen = new Set();
    for (const note of notes) {
        if (!note || !Number.isSafeInteger(note.number) || note.number < 1 || seen.has(note.number) ||
            typeof note.text !== 'string' || !note.text.trim() || note.text.length > 155 ||
            !Number.isFinite(Date.parse(note.createdAt))) {
            throw new TypeError('O arquivo contém uma nota inválida ou repetida.');
        }
        seen.add(note.number);
    }
    return notes;
}

function placeNotes(notes) {
    const board = document.getElementById('postItContainer');
    for (const note of notes) {
        const left = Math.max(0, Number(note.left) || 0);
        const withinWidth = left <= Math.max(0, board.clientWidth - 250);
        const top = Math.max(0, Math.min(100000, Number(note.top) || 0));
        const placement = withinWidth ? { left, top } : freePosition(board);
        createPostIt({
            ...note,
            ...placement,
            color: typeof note.color === 'string' && /^rgb\(\d{1,3}, \d{1,3}, \d{1,3}\)$/.test(note.color) ? note.color : colors[0],
            minimized: note.minimized === true
        });
    }
}

function restoreNotes() {
    try {
        placeNotes(decodeNotes(localStorage.getItem(storageKey) ?? '[]'));
    } catch {
        storageWarning('O navegador não conseguiu carregar as notas salvas.');
    }
}

let backupUrl;
function exportNotes() {
    const blob = new Blob([JSON.stringify(collectNotes(), null, 2)], { type: 'application/json' });
    if (backupUrl) URL.revokeObjectURL(backupUrl);
    backupUrl = URL.createObjectURL(blob);
    const link = document.getElementById('downloadNotes');
    link.href = backupUrl;
    link.hidden = false;
    link.focus();
    document.getElementById('backupStatus').textContent = 'Backup pronto para baixar.';
}

async function importNotes(event) {
    const status = document.getElementById('backupStatus');
    const input = event.target;
    const file = input.files[0];
    if (!file) return;
    try {
        if (file.size > 1_000_000) throw new Error('O backup deve ter até 1 MB.');
        const notes = decodeNotes(await file.text());
        if (collectNotes().length && !window.confirm('Substituir as notas atuais pelo backup?')) {
            status.textContent = 'Importação cancelada.';
            return;
        }
        deleteAllPostIts(false);
        placeNotes(notes);
        saveNotes();
        status.textContent = notes.length + ' nota(s) restaurada(s).';
    } catch (error) {
        status.textContent = error.message;
    } finally {
        input.value = '';
    }
}

function storageWarning(message) {
    const status = document.getElementById('storageStatus');
    status.textContent = message;
    status.hidden = false;
}
