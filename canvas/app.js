// ============================================================
// Idea Canvas - Infinite Canvas with Piles & Smart Suggestions
// ============================================================

(function () {
    'use strict';

    // ---------- State ----------
    const state = {
        ideas: [],       // { id, title, content, image, x, y, pileId, createdAt }
        piles: [],       // { id, title, x, y, expanded, createdAt }
        pan: { x: 0, y: 0 },
        zoom: 1,
        nextId: 1,
        dragItem: null,
        dragOffset: { x: 0, y: 0 },
        isPanning: false,
        panStart: { x: 0, y: 0 },
        lastPan: { x: 0, y: 0 },
        pendingSuggestion: null, // { ideaId, pileId }
        addMode: null,           // 'text' | 'image' | 'pile' | null
        clickTarget: null,
    };

    // ---------- DOM refs ----------
    const canvas = document.getElementById('canvas');
    const container = document.getElementById('canvas-container');
    const btnAddText = document.getElementById('btnAddText');
    const btnAddImage = document.getElementById('btnAddImage');
    const btnNewPile = document.getElementById('btnNewPile');
    const btnZoomIn = document.getElementById('btnZoomIn');
    const btnZoomOut = document.getElementById('btnZoomOut');

    // Modals
    const modalOverlay = document.getElementById('modalOverlay');
    const modalTitle = document.getElementById('modalTitle');
    const ideaTitle = document.getElementById('ideaTitle');
    const ideaContent = document.getElementById('ideaContent');
    const imageArea = document.getElementById('imageArea');
    const imagePreview = document.getElementById('imagePreview');
    const imageInput = document.getElementById('imageInput');
    const removeImageBtn = document.getElementById('removeImage');
    const modalAddImageBtn = document.getElementById('modalAddImage');
    const modalSaveBtn = document.getElementById('modalSave');
    const modalCloseBtn = document.getElementById('modalClose');

    const pileModalOverlay = document.getElementById('pileModalOverlay');
    const pileTitleInput = document.getElementById('pileTitleInput');
    const pileModalSave = document.getElementById('pileModalSave');
    const pileModalClose = document.getElementById('pileModalClose');

    const pileOverlay = document.getElementById('pileOverlay');
    const pileExpanded = document.getElementById('pileExpanded');
    const pileExpandedTitle = document.getElementById('pileExpandedTitle');
    const pileExpandedItems = document.getElementById('pileExpandedItems');
    const pileCloseBtn = document.getElementById('pileClose');

    const suggestionBanner = document.getElementById('suggestionBanner');
    const suggestionText = document.getElementById('suggestionText');
    const suggestionAccept = document.getElementById('suggestionAccept');
    const suggestionDismiss = document.getElementById('suggestionDismiss');

    let pendingImageData = null;
    let modalContext = { x: 0, y: 0, editId: null };

    // ---------- Persistence ----------
    function save() {
        const data = { ideas: state.ideas, piles: state.piles, nextId: state.nextId, pan: state.pan, zoom: state.zoom };
        localStorage.setItem('ideaCanvas', JSON.stringify(data));
    }

    function load() {
        try {
            const raw = localStorage.getItem('ideaCanvas');
            if (!raw) return;
            const data = JSON.parse(raw);
            state.ideas = data.ideas || [];
            state.piles = data.piles || [];
            state.nextId = data.nextId || 1;
            state.pan = data.pan || { x: 0, y: 0 };
            state.zoom = data.zoom || 1;
        } catch (e) {
            console.warn('Failed to load state', e);
        }
    }

    // ---------- Canvas Transform ----------
    function applyTransform() {
        canvas.style.transform = `translate(${state.pan.x}px, ${state.pan.y}px) scale(${state.zoom})`;
        // Update grid background size based on zoom
        const size = 30 * state.zoom;
        container.style.setProperty('--grid-size', `${size}px`);
        const gridCSS = `radial-gradient(circle, #d1d1d6 ${Math.max(0.5, state.zoom)}px, transparent ${Math.max(0.5, state.zoom)}px)`;
        container.style.backgroundImage = gridCSS;
        container.style.backgroundSize = `${size}px ${size}px`;
        container.style.backgroundPosition = `${state.pan.x}px ${state.pan.y}px`;
    }

    function screenToCanvas(sx, sy) {
        return {
            x: (sx - state.pan.x) / state.zoom,
            y: (sy - state.pan.y) / state.zoom,
        };
    }

    // ---------- Rendering ----------
    function render() {
        canvas.innerHTML = '';

        // Render piles
        state.piles.forEach(pile => {
            const pileItems = state.ideas.filter(i => i.pileId === pile.id);
            const el = createPileElement(pile, pileItems);
            canvas.appendChild(el);
        });

        // Render loose ideas (not in a pile)
        state.ideas.filter(i => !i.pileId).forEach(idea => {
            const el = createIdeaElement(idea);
            canvas.appendChild(el);
        });

        // Show/hide empty state
        updateEmptyState();
        save();
    }

    function createIdeaElement(idea) {
        const el = document.createElement('div');
        el.className = 'idea-card';
        el.dataset.id = idea.id;
        el.style.left = idea.x + 'px';
        el.style.top = idea.y + 'px';

        let html = '';
        if (idea.title) html += `<div class="idea-title">${esc(idea.title)}</div>`;
        if (idea.content) html += `<div class="idea-text">${esc(idea.content)}</div>`;
        if (idea.image) html += `<img class="idea-image" src="${idea.image}" alt="Billede">`;
        el.innerHTML = html;

        // Drag & drop
        el.addEventListener('pointerdown', e => startDragIdea(e, idea, el));

        return el;
    }

    function createPileElement(pile, items) {
        const wrapper = document.createElement('div');
        wrapper.className = 'pile';
        wrapper.dataset.pileId = pile.id;
        wrapper.style.left = pile.x + 'px';
        wrapper.style.top = pile.y + 'px';

        const title = document.createElement('div');
        title.className = 'pile-title';
        title.textContent = pile.title;
        wrapper.appendChild(title);

        const stack = document.createElement('div');
        stack.className = 'pile-stack';

        // Show up to 3 preview cards
        const preview = items.slice(0, 3);
        preview.forEach(item => {
            const card = document.createElement('div');
            card.className = 'pile-card';
            let html = '';
            if (item.image) html += `<img class="pile-card-img" src="${item.image}" alt="">`;
            if (item.title) html += `<div class="pile-card-title">${esc(item.title)}</div>`;
            if (item.content) html += `<div class="pile-card-text">${esc(item.content)}</div>`;
            card.innerHTML = html;
            stack.appendChild(card);
        });

        wrapper.appendChild(stack);

        const count = document.createElement('div');
        count.className = 'pile-count';
        count.textContent = `${items.length} ${items.length === 1 ? 'idé' : 'idéer'}`;
        wrapper.appendChild(count);

        // Click to expand
        wrapper.addEventListener('click', e => {
            if (state.dragItem) return;
            openPile(pile.id);
        });

        // Drag pile
        wrapper.addEventListener('pointerdown', e => startDragPile(e, pile, wrapper));

        return wrapper;
    }

    function updateEmptyState() {
        let hint = document.querySelector('.canvas-hint');
        const hasContent = state.ideas.length > 0 || state.piles.length > 0;

        if (!hasContent && !hint) {
            hint = document.createElement('div');
            hint.className = 'canvas-hint';
            hint.innerHTML = '<h2>Dit Idea Canvas</h2><p>Tryk + for at tilføje din første idé</p>';
            document.body.appendChild(hint);
        } else if (hasContent && hint) {
            hint.remove();
        }
    }

    // ---------- Panning ----------
    function onPointerDown(e) {
        if (e.target.closest('.idea-card') || e.target.closest('.pile') || e.target.closest('.toolbar') || e.target.closest('.modal-overlay') || e.target.closest('.pile-overlay') || e.target.closest('.suggestion-banner')) {
            return;
        }

        // If in add mode, place new item
        if (state.addMode === 'text') {
            const pos = screenToCanvas(e.clientX, e.clientY);
            openIdeaModal(pos.x, pos.y);
            clearAddMode();
            return;
        }
        if (state.addMode === 'image') {
            const pos = screenToCanvas(e.clientX, e.clientY);
            modalContext = { x: pos.x, y: pos.y, editId: null };
            imageInput.click();
            clearAddMode();
            return;
        }
        if (state.addMode === 'pile') {
            const pos = screenToCanvas(e.clientX, e.clientY);
            openPileModal(pos.x, pos.y);
            clearAddMode();
            return;
        }

        // Start panning
        state.isPanning = true;
        state.panStart = { x: e.clientX, y: e.clientY };
        state.lastPan = { ...state.pan };
        container.classList.add('grabbing');
    }

    function onPointerMove(e) {
        if (state.dragItem) {
            handleDragMove(e);
            return;
        }
        if (!state.isPanning) return;
        state.pan.x = state.lastPan.x + (e.clientX - state.panStart.x);
        state.pan.y = state.lastPan.y + (e.clientY - state.panStart.y);
        applyTransform();
    }

    function onPointerUp(e) {
        if (state.dragItem) {
            handleDragEnd(e);
            return;
        }
        state.isPanning = false;
        container.classList.remove('grabbing');
        save();
    }

    // ---------- Zoom ----------
    function onWheel(e) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        zoomAt(e.clientX, e.clientY, delta);
    }

    function zoomAt(cx, cy, factor) {
        const newZoom = Math.max(0.2, Math.min(3, state.zoom * factor));
        const ratio = newZoom / state.zoom;
        state.pan.x = cx - (cx - state.pan.x) * ratio;
        state.pan.y = cy - (cy - state.pan.y) * ratio;
        state.zoom = newZoom;
        applyTransform();
        save();
    }

    // Touch zoom (pinch)
    let lastTouchDist = 0;
    let lastTouchCenter = { x: 0, y: 0 };

    function getTouchDist(touches) {
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    function getTouchCenter(touches) {
        return {
            x: (touches[0].clientX + touches[1].clientX) / 2,
            y: (touches[0].clientY + touches[1].clientY) / 2,
        };
    }

    container.addEventListener('touchstart', e => {
        if (e.touches.length === 2) {
            e.preventDefault();
            lastTouchDist = getTouchDist(e.touches);
            lastTouchCenter = getTouchCenter(e.touches);
        }
    }, { passive: false });

    container.addEventListener('touchmove', e => {
        if (e.touches.length === 2) {
            e.preventDefault();
            const dist = getTouchDist(e.touches);
            const center = getTouchCenter(e.touches);
            const factor = dist / lastTouchDist;
            zoomAt(center.x, center.y, factor);
            lastTouchDist = dist;
            lastTouchCenter = center;
        }
    }, { passive: false });

    // ---------- Drag Ideas ----------
    function startDragIdea(e, idea, el) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.stopPropagation();
        state.dragItem = { type: 'idea', id: idea.id, el };
        const rect = el.getBoundingClientRect();
        state.dragOffset = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
        el.classList.add('dragging');
        el.setPointerCapture(e.pointerId);
    }

    function startDragPile(e, pile, el) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.stopPropagation();
        state.dragItem = { type: 'pile', id: pile.id, el };
        const rect = el.getBoundingClientRect();
        state.dragOffset = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
        el.setPointerCapture(e.pointerId);
    }

    function handleDragMove(e) {
        const pos = screenToCanvas(
            e.clientX - state.dragOffset.x + state.dragOffset.x,
            e.clientY - state.dragOffset.y + state.dragOffset.y
        );
        // Simpler: convert pointer to canvas coords, offset by drag offset in canvas space
        const canvasPos = screenToCanvas(e.clientX, e.clientY);
        const offsetCanvas = {
            x: state.dragOffset.x / state.zoom,
            y: state.dragOffset.y / state.zoom,
        };
        const newX = canvasPos.x - offsetCanvas.x;
        const newY = canvasPos.y - offsetCanvas.y;

        const item = state.dragItem;
        item.el.style.left = newX + 'px';
        item.el.style.top = newY + 'px';

        if (item.type === 'idea') {
            const idea = state.ideas.find(i => i.id === item.id);
            if (idea) { idea.x = newX; idea.y = newY; }

            // Highlight pile drop targets
            document.querySelectorAll('.pile').forEach(pileEl => {
                const pileId = parseInt(pileEl.dataset.pileId);
                const rect = pileEl.getBoundingClientRect();
                if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
                    pileEl.classList.add('drop-target');
                } else {
                    pileEl.classList.remove('drop-target');
                }
            });
        } else if (item.type === 'pile') {
            const pile = state.piles.find(p => p.id === item.id);
            if (pile) { pile.x = newX; pile.y = newY; }
        }
    }

    function handleDragEnd(e) {
        const item = state.dragItem;
        item.el.classList.remove('dragging');

        if (item.type === 'idea') {
            // Check if dropped on a pile
            const dropTarget = document.querySelector('.pile.drop-target');
            if (dropTarget) {
                const pileId = parseInt(dropTarget.dataset.pileId);
                const idea = state.ideas.find(i => i.id === item.id);
                if (idea) {
                    idea.pileId = pileId;
                }
                dropTarget.classList.remove('drop-target');
            }
            // Clear all drop-target highlights
            document.querySelectorAll('.pile.drop-target').forEach(el => el.classList.remove('drop-target'));
        }

        state.dragItem = null;
        render();
    }

    // ---------- Add Mode ----------
    function setAddMode(mode) {
        clearAddMode();
        state.addMode = mode;
        if (mode === 'text') btnAddText.classList.add('active');
        if (mode === 'image') btnAddImage.classList.add('active');
        if (mode === 'pile') btnNewPile.classList.add('active');
        container.style.cursor = 'crosshair';
    }

    function clearAddMode() {
        state.addMode = null;
        btnAddText.classList.remove('active');
        btnAddImage.classList.remove('active');
        btnNewPile.classList.remove('active');
        container.style.cursor = 'grab';
    }

    // ---------- Idea Modal ----------
    function openIdeaModal(x, y, editId) {
        modalContext = { x, y, editId: editId || null };
        modalTitle.textContent = editId ? 'Rediger idé' : 'Ny idé';
        ideaTitle.value = '';
        ideaContent.value = '';
        pendingImageData = null;
        imageArea.classList.add('hidden');

        if (editId) {
            const idea = state.ideas.find(i => i.id === editId);
            if (idea) {
                ideaTitle.value = idea.title || '';
                ideaContent.value = idea.content || '';
                if (idea.image) {
                    pendingImageData = idea.image;
                    imagePreview.src = idea.image;
                    imageArea.classList.remove('hidden');
                }
            }
        }

        modalOverlay.classList.remove('hidden');
        setTimeout(() => ideaContent.focus(), 100);
    }

    function closeIdeaModal() {
        modalOverlay.classList.add('hidden');
        pendingImageData = null;
    }

    function saveIdea() {
        const title = ideaTitle.value.trim();
        const content = ideaContent.value.trim();
        if (!title && !content && !pendingImageData) return;

        if (modalContext.editId) {
            const idea = state.ideas.find(i => i.id === modalContext.editId);
            if (idea) {
                idea.title = title;
                idea.content = content;
                idea.image = pendingImageData || idea.image;
            }
        } else {
            const idea = {
                id: state.nextId++,
                title,
                content,
                image: pendingImageData,
                x: modalContext.x,
                y: modalContext.y,
                pileId: null,
                createdAt: Date.now(),
            };
            state.ideas.push(idea);

            // Check for smart suggestion
            checkSuggestion(idea);
        }

        closeIdeaModal();
        render();
    }

    // Image handling
    function handleImageSelect(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            pendingImageData = ev.target.result;
            imagePreview.src = pendingImageData;
            imageArea.classList.remove('hidden');

            // If no modal open (direct image add), open modal
            if (modalOverlay.classList.contains('hidden')) {
                openIdeaModal(modalContext.x, modalContext.y);
            }
        };
        reader.readAsDataURL(file);
        imageInput.value = '';
    }

    // ---------- Pile Modal ----------
    let pileModalContext = { x: 0, y: 0 };

    function openPileModal(x, y) {
        pileModalContext = { x, y };
        pileTitleInput.value = '';
        pileModalOverlay.classList.remove('hidden');
        setTimeout(() => pileTitleInput.focus(), 100);
    }

    function closePileModal() {
        pileModalOverlay.classList.add('hidden');
    }

    function savePile() {
        const title = pileTitleInput.value.trim();
        if (!title) return;

        state.piles.push({
            id: state.nextId++,
            title,
            x: pileModalContext.x,
            y: pileModalContext.y,
            createdAt: Date.now(),
        });

        closePileModal();
        render();
    }

    // ---------- Expand Pile ----------
    function openPile(pileId) {
        const pile = state.piles.find(p => p.id === pileId);
        if (!pile) return;

        const items = state.ideas.filter(i => i.pileId === pileId);
        pileExpandedTitle.textContent = pile.title;

        pileExpandedItems.innerHTML = '';
        if (items.length === 0) {
            pileExpandedItems.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">Ingen idéer endnu. Træk idéer hertil.</p>';
        } else {
            items.sort((a, b) => b.createdAt - a.createdAt).forEach(item => {
                const el = document.createElement('div');
                el.className = 'pile-item';
                let html = '';
                if (item.title) html += `<div class="pile-item-title">${esc(item.title)}</div>`;
                if (item.content) html += `<div class="pile-item-text">${esc(item.content)}</div>`;
                if (item.image) html += `<img class="pile-item-img" src="${item.image}" alt="">`;
                html += `<div class="pile-item-time">${formatTime(item.createdAt)}</div>`;
                el.innerHTML = html;
                pileExpandedItems.appendChild(el);
            });
        }

        pileOverlay.classList.remove('hidden');
    }

    function closePileOverlay() {
        pileOverlay.classList.add('hidden');
    }

    // ---------- Smart Suggestion Engine ----------
    function checkSuggestion(newIdea) {
        if (state.piles.length === 0) return;

        const newText = `${newIdea.title} ${newIdea.content}`.toLowerCase().trim();
        if (newText.length < 5) return;

        let bestMatch = null;
        let bestScore = 0;

        state.piles.forEach(pile => {
            const pileItems = state.ideas.filter(i => i.pileId === pile.id);
            // Build a text corpus from pile title + all item texts
            const corpus = [pile.title, ...pileItems.map(i => `${i.title} ${i.content}`)].join(' ').toLowerCase();

            const score = similarityScore(newText, corpus);
            if (score > bestScore) {
                bestScore = score;
                bestMatch = pile;
            }
        });

        // Threshold for suggestion
        if (bestScore >= 0.25 && bestMatch) {
            showSuggestion(newIdea.id, bestMatch);
        }
    }

    function similarityScore(textA, textB) {
        // Simple word overlap / Jaccard-like similarity
        const wordsA = getSignificantWords(textA);
        const wordsB = getSignificantWords(textB);
        if (wordsA.length === 0 || wordsB.length === 0) return 0;

        const setA = new Set(wordsA);
        const setB = new Set(wordsB);
        let intersection = 0;
        setA.forEach(w => { if (setB.has(w)) intersection++; });

        // Also check 2-gram overlap for better matching
        const bigramsA = getBigrams(textA);
        const bigramsB = getBigrams(textB);
        const bigramSetA = new Set(bigramsA);
        const bigramSetB = new Set(bigramsB);
        let bigramIntersection = 0;
        bigramSetA.forEach(b => { if (bigramSetB.has(b)) bigramIntersection++; });

        const wordScore = intersection / Math.min(setA.size, setB.size);
        const bigramScore = bigramSetA.size > 0 && bigramSetB.size > 0
            ? bigramIntersection / Math.min(bigramSetA.size, bigramSetB.size)
            : 0;

        return Math.max(wordScore, bigramScore);
    }

    const stopWords = new Set(['og', 'i', 'en', 'et', 'er', 'det', 'at', 'til', 'med', 'for', 'den', 'de', 'på', 'af', 'som', 'kan', 'har', 'the', 'a', 'an', 'is', 'to', 'and', 'of', 'in', 'it', 'for']);

    function getSignificantWords(text) {
        return text.split(/\s+/).filter(w => w.length > 2 && !stopWords.has(w));
    }

    function getBigrams(text) {
        const words = text.split(/\s+/).filter(w => w.length > 1);
        const bigrams = [];
        for (let i = 0; i < words.length - 1; i++) {
            bigrams.push(words[i] + ' ' + words[i + 1]);
        }
        return bigrams;
    }

    function showSuggestion(ideaId, pile) {
        state.pendingSuggestion = { ideaId, pileId: pile.id };
        suggestionText.textContent = `Ligner noget i "${pile.title}" — vil du tilføje den der?`;
        suggestionBanner.classList.remove('hidden');
    }

    function acceptSuggestion() {
        if (!state.pendingSuggestion) return;
        const idea = state.ideas.find(i => i.id === state.pendingSuggestion.ideaId);
        if (idea) {
            idea.pileId = state.pendingSuggestion.pileId;
        }
        state.pendingSuggestion = null;
        suggestionBanner.classList.add('hidden');
        render();
    }

    function dismissSuggestion() {
        state.pendingSuggestion = null;
        suggestionBanner.classList.add('hidden');
    }

    // ---------- Utilities ----------
    function esc(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function formatTime(ts) {
        const d = new Date(ts);
        const now = new Date();
        const diff = now - d;
        if (diff < 60000) return 'Lige nu';
        if (diff < 3600000) return `${Math.floor(diff / 60000)} min siden`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)} timer siden`;
        return d.toLocaleDateString('da-DK', { day: 'numeric', month: 'short' });
    }

    function genId() {
        return state.nextId++;
    }

    // ---------- Event Bindings ----------
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('wheel', onWheel, { passive: false });

    btnAddText.addEventListener('click', () => setAddMode('text'));
    btnAddImage.addEventListener('click', () => setAddMode('image'));
    btnNewPile.addEventListener('click', () => setAddMode('pile'));
    btnZoomIn.addEventListener('click', () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.2));
    btnZoomOut.addEventListener('click', () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 0.8));

    // Idea modal
    modalCloseBtn.addEventListener('click', closeIdeaModal);
    modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeIdeaModal(); });
    modalSaveBtn.addEventListener('click', saveIdea);
    modalAddImageBtn.addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', handleImageSelect);
    removeImageBtn.addEventListener('click', () => {
        pendingImageData = null;
        imageArea.classList.add('hidden');
    });

    // Pile modal
    pileModalClose.addEventListener('click', closePileModal);
    pileModalOverlay.addEventListener('click', e => { if (e.target === pileModalOverlay) closePileModal(); });
    pileModalSave.addEventListener('click', savePile);
    pileTitleInput.addEventListener('keydown', e => { if (e.key === 'Enter') savePile(); });

    // Pile overlay
    pileCloseBtn.addEventListener('click', closePileOverlay);
    pileOverlay.addEventListener('click', e => { if (e.target === pileOverlay) closePileOverlay(); });

    // Suggestions
    suggestionAccept.addEventListener('click', acceptSuggestion);
    suggestionDismiss.addEventListener('click', dismissSuggestion);

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.key === 'Escape') {
            clearAddMode();
            closeIdeaModal();
            closePileModal();
            closePileOverlay();
            dismissSuggestion();
        }
        if (e.key === 't' || e.key === 'T') setAddMode('text');
        if (e.key === 'b' || e.key === 'B') setAddMode('image');
        if (e.key === 'p' || e.key === 'P') setAddMode('pile');
        if (e.key === '+' || e.key === '=') zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.15);
        if (e.key === '-') zoomAt(window.innerWidth / 2, window.innerHeight / 2, 0.85);
    });

    // Double-click to add idea
    container.addEventListener('dblclick', e => {
        if (e.target.closest('.idea-card') || e.target.closest('.pile') || e.target.closest('.toolbar')) return;
        const pos = screenToCanvas(e.clientX, e.clientY);
        openIdeaModal(pos.x, pos.y);
    });

    // ---------- Init ----------
    load();
    applyTransform();
    render();

    // Hide the dot grid pseudo-element since we use JS-driven background
    const style = document.createElement('style');
    style.textContent = '#canvas-container::before { display: none; }';
    document.head.appendChild(style);

})();
