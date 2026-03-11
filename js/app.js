/**
 * Godnat Historier - App Logic
 * Handles form interaction, story generation, and scene animations.
 */

// =============================================
// State
// =============================================

let selectedGender = 'dreng';
let selectedTheme = 'forest';
let currentStory = null;

// =============================================
// Form Interactions
// =============================================

function adjustAge(delta) {
    const ageInput = document.getElementById('childAge');
    let val = parseInt(ageInput.value) + delta;
    val = Math.max(2, Math.min(12, val));
    ageInput.value = val;
}

function selectGender(btn) {
    document.querySelectorAll('.gender-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedGender = btn.dataset.gender;
}

function selectTheme(btn) {
    document.querySelectorAll('.theme-card').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedTheme = btn.dataset.theme;
}

// =============================================
// Pronouns based on gender
// =============================================

function getPronouns(gender) {
    if (gender === 'pige') {
        return {
            child: 'pige',
            pronoun: 'hun',
            pronoun_obj: 'hende',
            possessive: 'hendes',
            Pronoun: 'Hun',
            Possessive: 'Hendes'
        };
    }
    return {
        child: 'dreng',
        pronoun: 'han',
        pronoun_obj: 'ham',
        possessive: 'hans',
        Pronoun: 'Han',
        Possessive: 'Hans'
    };
}

// =============================================
// Story Generation
// =============================================

function fillTemplate(text, name, pronouns) {
    return text
        .replace(/\{name\}/g, name)
        .replace(/\{child\}/g, pronouns.child)
        .replace(/\{pronoun\}/g, pronouns.pronoun)
        .replace(/\{pronoun_obj\}/g, pronouns.pronoun_obj)
        .replace(/\{possessive\}/g, pronouns.possessive)
        .replace(/\{Pronoun\}/g, pronouns.Pronoun)
        .replace(/\{Possessive\}/g, pronouns.Possessive);
}

function generateStory(name, gender, theme) {
    const pronouns = getPronouns(gender);
    const themeStories = STORY_TEMPLATES[theme];
    const variant = themeStories[Math.floor(Math.random() * themeStories.length)];

    const title = fillTemplate(variant.title, name, pronouns);
    const paragraphs = variant.paragraphs.map(p => fillTemplate(p, name, pronouns));

    return { title, paragraphs, theme };
}

// =============================================
// Scene Rendering
// =============================================

function renderScene(theme, name, gender) {
    const container = document.getElementById('sceneContainer');
    container.className = 'scene-container';

    const charEmoji = gender === 'pige' ? '\uD83D\uDC67' : '\uD83D\uDC66';

    let sceneHTML = '';

    switch (theme) {
        case 'forest':
            container.classList.add('scene-forest');
            sceneHTML = `
                <div class="ground"></div>
                <div class="tree"><div class="tree-top"></div><div class="tree-top tree-top-2"></div><div class="tree-trunk"></div></div>
                <div class="tree"><div class="tree-top"></div><div class="tree-top tree-top-2"></div><div class="tree-trunk"></div></div>
                <div class="tree"><div class="tree-top"></div><div class="tree-top tree-top-2"></div><div class="tree-trunk"></div></div>
                <div class="tree"><div class="tree-top"></div><div class="tree-top tree-top-2"></div><div class="tree-trunk"></div></div>
                <div class="tree"><div class="tree-top"></div><div class="tree-top tree-top-2"></div><div class="tree-trunk"></div></div>
                <div class="tree"><div class="tree-top"></div><div class="tree-top tree-top-2"></div><div class="tree-trunk"></div></div>
                <div class="firefly"></div>
                <div class="firefly"></div>
                <div class="firefly"></div>
                <div class="firefly"></div>
                <div class="firefly"></div>
                <div class="scene-character">
                    <span class="char-body">${charEmoji}</span>
                    <span class="char-name">${escapeHtml(name)}</span>
                </div>
            `;
            break;

        case 'space':
            container.classList.add('scene-space');
            sceneHTML = `
                <div class="planet planet-1"><div class="planet-ring"></div></div>
                <div class="planet planet-2"></div>
                <div class="rocket">\uD83D\uDE80</div>
                <div class="star-sparkle">\u2728</div>
                <div class="star-sparkle">\u2B50</div>
                <div class="star-sparkle">\u2728</div>
                <div class="star-sparkle">\u2B50</div>
                <div class="star-sparkle">\u2728</div>
                <div class="scene-character">
                    <span class="char-body">${charEmoji}</span>
                    <span class="char-name">${escapeHtml(name)}</span>
                </div>
            `;
            break;

        case 'ocean':
            container.classList.add('scene-ocean');
            sceneHTML = `
                <div class="wave"></div>
                <div class="wave"></div>
                <div class="wave"></div>
                <div class="fish">\uD83D\uDC20</div>
                <div class="fish">\uD83D\uDC21</div>
                <div class="fish">\uD83D\uDC19</div>
                <div class="bubble"></div>
                <div class="bubble"></div>
                <div class="bubble"></div>
                <div class="bubble"></div>
                <div class="seaweed"></div>
                <div class="seaweed"></div>
                <div class="seaweed"></div>
                <div class="seaweed"></div>
                <div class="scene-character">
                    <span class="char-body">${charEmoji}</span>
                    <span class="char-name">${escapeHtml(name)}</span>
                </div>
            `;
            break;

        case 'dragon':
            container.classList.add('scene-dragon');
            sceneHTML = `
                <div class="castle"><div class="castle-tower"></div></div>
                <div class="dragon-emoji">\uD83D\uDC09</div>
                <div class="flame">\uD83D\uDD25</div>
                <div class="flame">\uD83D\uDD25</div>
                <div class="scene-character">
                    <span class="char-body">${charEmoji}</span>
                    <span class="char-name">${escapeHtml(name)}</span>
                </div>
            `;
            break;

        case 'fairy':
            container.classList.add('scene-fairy');
            sceneHTML = `
                <div class="mushroom"><div class="mushroom-cap"></div><div class="mushroom-stem"></div></div>
                <div class="mushroom"><div class="mushroom-cap"></div><div class="mushroom-stem"></div></div>
                <div class="mushroom"><div class="mushroom-cap"></div><div class="mushroom-stem"></div></div>
                <div class="fairy-light"></div>
                <div class="fairy-light"></div>
                <div class="fairy-light"></div>
                <div class="fairy-light"></div>
                <div class="fairy-light"></div>
                <div class="scene-character">
                    <span class="char-body">${charEmoji}</span>
                    <span class="char-name">${escapeHtml(name)}</span>
                </div>
            `;
            break;

        case 'dinosaur':
            container.classList.add('scene-dinosaur');
            sceneHTML = `
                <div class="volcano"><div class="volcano-body"></div><div class="volcano-top"></div></div>
                <div class="lava">\uD83D\uDD25</div>
                <div class="lava">\uD83D\uDD25</div>
                <div class="dino-emoji">\uD83E\uDD95</div>
                <div class="dino-emoji">\uD83E\uDD96</div>
                <div class="palm">\uD83C\uDF34</div>
                <div class="palm">\uD83C\uDF34</div>
                <div class="scene-character">
                    <span class="char-body">${charEmoji}</span>
                    <span class="char-name">${escapeHtml(name)}</span>
                </div>
            `;
            break;
    }

    container.innerHTML = sceneHTML;
}

// =============================================
// Utility
// =============================================

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// =============================================
// Display Story
// =============================================

function displayStory(story) {
    const titleEl = document.getElementById('storyTitle');
    const textEl = document.getElementById('storyText');

    titleEl.textContent = story.title;
    textEl.innerHTML = story.paragraphs
        .map(p => `<p>${p}</p>`)
        .join('');
}

// =============================================
// Loading Animation
// =============================================

function showLoading() {
    const overlay = document.getElementById('loadingOverlay');
    const textEl = overlay.querySelector('.loading-text');
    overlay.classList.remove('hidden');

    let msgIndex = 0;
    const interval = setInterval(() => {
        msgIndex = (msgIndex + 1) % LOADING_MESSAGES.length;
        textEl.textContent = LOADING_MESSAGES[msgIndex];
    }, 800);

    return { overlay, interval };
}

function hideLoading(loading) {
    clearInterval(loading.interval);
    loading.overlay.classList.add('hidden');
}

// =============================================
// Navigation
// =============================================

function goBack() {
    document.getElementById('storySection').classList.add('hidden');
    document.getElementById('formSection').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function generateNewVariant() {
    const name = document.getElementById('childName').value.trim();
    if (!name) return;

    const loading = showLoading();

    setTimeout(() => {
        const story = generateStory(name, selectedGender, selectedTheme);
        currentStory = story;
        renderScene(story.theme, name, selectedGender);
        displayStory(story);
        hideLoading(loading);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 1200);
}

// =============================================
// Form Submit
// =============================================

document.getElementById('storyForm').addEventListener('submit', function (e) {
    e.preventDefault();

    const name = document.getElementById('childName').value.trim();
    if (!name) return;

    const loading = showLoading();

    // Simulate a small delay for the magical effect
    setTimeout(() => {
        const story = generateStory(name, selectedGender, selectedTheme);
        currentStory = story;

        renderScene(story.theme, name, selectedGender);
        displayStory(story);

        document.getElementById('formSection').classList.add('hidden');
        document.getElementById('storySection').classList.remove('hidden');

        hideLoading(loading);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 1800);
});

// =============================================
// Dynamic Stars
// =============================================

function createStars() {
    const sky = document.getElementById('nightSky');
    const count = 50;

    for (let i = 0; i < count; i++) {
        const star = document.createElement('div');
        star.style.cssText = `
            position: absolute;
            width: ${Math.random() * 3 + 1}px;
            height: ${Math.random() * 3 + 1}px;
            background: white;
            border-radius: 50%;
            top: ${Math.random() * 100}%;
            left: ${Math.random() * 100}%;
            opacity: ${Math.random() * 0.7 + 0.3};
            animation: twinkle ${Math.random() * 3 + 2}s ease-in-out infinite alternate;
            animation-delay: ${Math.random() * 3}s;
        `;
        sky.appendChild(star);
    }
}

// =============================================
// Shooting Stars
// =============================================

function createShootingStar() {
    const sky = document.getElementById('nightSky');
    const star = document.createElement('div');

    const startX = Math.random() * 80;
    const startY = Math.random() * 40;

    star.style.cssText = `
        position: absolute;
        width: 3px;
        height: 3px;
        background: white;
        border-radius: 50%;
        top: ${startY}%;
        left: ${startX}%;
        box-shadow: 0 0 6px white, -20px 0 8px rgba(255,255,255,0.6), -40px 0 6px rgba(255,255,255,0.3);
        animation: shootingStar 1s linear forwards;
        z-index: 1;
    `;

    // Add shooting star keyframes if not already added
    if (!document.getElementById('shootingStarStyle')) {
        const style = document.createElement('style');
        style.id = 'shootingStarStyle';
        style.textContent = `
            @keyframes shootingStar {
                0% { transform: translate(0, 0) rotate(-35deg); opacity: 1; }
                100% { transform: translate(300px, 200px) rotate(-35deg); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }

    sky.appendChild(star);
    setTimeout(() => star.remove(), 1200);
}

// Create shooting stars at random intervals
function scheduleShootingStar() {
    const delay = Math.random() * 6000 + 4000;
    setTimeout(() => {
        createShootingStar();
        scheduleShootingStar();
    }, delay);
}

// =============================================
// Initialize
// =============================================

document.addEventListener('DOMContentLoaded', function () {
    createStars();
    scheduleShootingStar();
});
