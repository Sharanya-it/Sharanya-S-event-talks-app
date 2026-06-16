// Application State
const state = {
    notes: [],
    selectedNoteId: null,
    searchQuery: '',
    selectedType: 'all',
    customTweetText: '',
    includedLink: null // The link URL currently checked to be appended
};

// DOM Elements
const dom = {
    refreshBtn: document.getElementById('refresh-btn'),
    searchInput: document.getElementById('search-input'),
    filterBadges: document.querySelectorAll('.filter-badge'),
    resultsCount: document.getElementById('results-count'),
    syncStatus: document.getElementById('sync-status'),
    loadingContainer: document.getElementById('loading-container'),
    notesList: document.getElementById('notes-list'),
    emptyState: document.getElementById('empty-state'),
    
    // Composer elements
    composerEmpty: document.getElementById('composer-empty'),
    composerActive: document.getElementById('composer-active'),
    previewBadge: document.getElementById('preview-badge'),
    previewDate: document.getElementById('preview-date'),
    previewSnippet: document.getElementById('preview-snippet'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCount: document.getElementById('char-count'),
    resetTweetBtn: document.getElementById('reset-tweet-btn'),
    hashtagPills: document.querySelectorAll('.hashtag-pill'),
    linksList: document.getElementById('links-list'),
    linkAttachmentsContainer: document.getElementById('link-attachments-container'),
    tweetSubmitBtn: document.getElementById('tweet-submit-btn')
};

// Twitter link shortener character standard size
const TWITTER_URL_LEN = 23;

/* ----------------------------------------------------
   FETCH AND LOAD FEED
   ---------------------------------------------------- */
async function fetchNotes(forceRefresh = false) {
    // Show loading UI
    dom.loadingContainer.classList.remove('hidden');
    dom.notesList.classList.add('hidden');
    dom.emptyState.classList.add('hidden');
    
    dom.refreshBtn.classList.add('spinning');
    dom.refreshBtn.disabled = true;
    
    dom.syncStatus.textContent = forceRefresh ? 'Fetching fresh notes...' : 'Syncing feed...';
    
    try {
        const url = `/api/notes?force_refresh=${forceRefresh}`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Server responded with ${response.status}`);
        }
        
        const data = await response.json();
        if (data.success) {
            state.notes = data.updates;
            
            // Render sync time
            const now = new Date();
            const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            dom.syncStatus.textContent = `Synced at ${timeString}`;
            
            // If the previously selected note is still in the new dataset, keep it selected. Otherwise clear selection.
            if (state.selectedNoteId && !state.notes.some(n => n.id === state.selectedNoteId)) {
                clearSelection();
            }
            
            renderNotes();
        } else {
            throw new Error(data.error || 'Failed to fetch notes');
        }
    } catch (error) {
        console.error('Fetch error:', error);
        dom.syncStatus.textContent = 'Failed to sync';
        showErrorMessage(error.message);
    } finally {
        dom.loadingContainer.classList.add('hidden');
        dom.notesList.classList.remove('hidden');
        dom.refreshBtn.classList.remove('spinning');
        dom.refreshBtn.disabled = false;
    }
}

function showErrorMessage(message) {
    dom.notesList.innerHTML = '';
    dom.emptyState.classList.remove('hidden');
    dom.emptyState.querySelector('h3').textContent = 'Error loading feed';
    dom.emptyState.querySelector('p').textContent = message || 'Please check your internet connection or backend Flask status.';
}

/* ----------------------------------------------------
   FILTERING AND RENDERING
   ---------------------------------------------------- */
function getFilteredNotes() {
    return state.notes.filter(note => {
        // Type filter
        if (state.selectedType !== 'all' && note.type.toLowerCase() !== state.selectedType.toLowerCase()) {
            return false;
        }
        // Search filter
        if (state.searchQuery) {
            const query = state.searchQuery.toLowerCase();
            const matchesText = note.text.toLowerCase().includes(query);
            const matchesType = note.type.toLowerCase().includes(query);
            const matchesDate = note.date.toLowerCase().includes(query);
            return matchesText || matchesType || matchesDate;
        }
        return true;
    });
}

function renderNotes() {
    const filtered = getFilteredNotes();
    
    // Results counter
    dom.resultsCount.textContent = `Showing ${filtered.length} update${filtered.length === 1 ? '' : 's'}`;
    
    if (filtered.length === 0) {
        dom.notesList.classList.add('hidden');
        dom.emptyState.classList.remove('hidden');
        return;
    }
    
    dom.emptyState.classList.add('hidden');
    dom.notesList.classList.remove('hidden');
    
    dom.notesList.innerHTML = '';
    
    filtered.forEach(note => {
        const isSelected = note.id === state.selectedNoteId;
        const cardTypeClass = `card-${note.type.toLowerCase()}`;
        const badgeTypeClass = `badge-${note.type.toLowerCase()}`;
        
        const card = document.createElement('article');
        card.className = `note-card ${cardTypeClass} ${isSelected ? 'selected' : ''}`;
        card.dataset.id = note.id;
        
        // HTML construction
        card.innerHTML = `
            <div class="card-header">
                <div class="card-meta">
                    <span class="badge ${badgeTypeClass}">${note.type}</span>
                    <span class="date-pill">${note.date}</span>
                </div>
                <div class="select-indicator">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                </div>
            </div>
            <div class="card-content">
                ${note.html}
            </div>
            <div class="card-footer">
                <button class="card-action-btn" title="Compose Tweet for this note">
                    <svg class="icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    <span>${isSelected ? 'Selected' : 'Select to Tweet'}</span>
                </button>
            </div>
        `;
        
        // Click to select/deselect
        card.addEventListener('click', (e) => {
            // Prevent button click from double firing selection if user clicked button directly
            selectNote(note.id);
        });
        
        dom.notesList.appendChild(card);
    });
}

/* ----------------------------------------------------
   SELECTION & COMPOSER INTEGRATION
   ---------------------------------------------------- */
function selectNote(noteId) {
    if (state.selectedNoteId === noteId) {
        // Toggle selection off if already selected
        clearSelection();
    } else {
        state.selectedNoteId = noteId;
        
        // Update selection styling on notes list
        document.querySelectorAll('.note-card').forEach(card => {
            if (card.dataset.id === noteId) {
                card.classList.add('selected');
                const btnSpan = card.querySelector('.card-action-btn span');
                if (btnSpan) btnSpan.textContent = 'Selected';
            } else {
                card.classList.remove('selected');
                const btnSpan = card.querySelector('.card-action-btn span');
                if (btnSpan) btnSpan.textContent = 'Select to Tweet';
            }
        });
        
        const note = state.notes.find(n => n.id === noteId);
        loadNoteIntoComposer(note);
    }
}

function clearSelection() {
    state.selectedNoteId = null;
    state.includedLink = null;
    document.querySelectorAll('.note-card').forEach(card => {
        card.classList.remove('selected');
        const btnSpan = card.querySelector('.card-action-btn span');
        if (btnSpan) btnSpan.textContent = 'Select to Tweet';
    });
    
    dom.composerActive.classList.add('hidden');
    dom.composerEmpty.classList.remove('hidden');
}

function loadNoteIntoComposer(note) {
    dom.composerEmpty.classList.add('hidden');
    dom.composerActive.classList.remove('hidden');
    
    // Populate static preview
    dom.previewBadge.textContent = note.type;
    dom.previewBadge.className = `preview-type-badge badge-${note.type.toLowerCase()}`;
    dom.previewDate.textContent = note.date;
    dom.previewSnippet.textContent = note.text;
    
    // Set default link to the first link available in note, if any
    state.includedLink = note.links.length > 0 ? note.links[0] : null;
    
    // Populate reference links list
    if (note.links.length > 0) {
        dom.linkAttachmentsContainer.classList.remove('hidden');
        dom.linksList.innerHTML = '';
        
        note.links.forEach((link, idx) => {
            const isChecked = state.includedLink === link;
            const linkPill = document.createElement('div');
            linkPill.className = `link-pill ${isChecked ? 'active' : ''}`;
            linkPill.dataset.url = link;
            
            linkPill.innerHTML = `
                <a href="${link}" target="_blank" class="link-pill-label" title="${link}">
                    Link ${idx + 1}: ${link.replace('https://', '')}
                </a>
                <div class="link-checkbox">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                </div>
            `;
            
            // Toggle check link
            linkPill.addEventListener('click', (e) => {
                // If clicked the actual link anchor, let browser navigate, else toggle selection
                if (e.target.tagName.toLowerCase() !== 'a') {
                    toggleComposerLink(link);
                }
            });
            
            dom.linksList.appendChild(linkPill);
        });
    } else {
        dom.linkAttachmentsContainer.classList.add('hidden');
    }
    
    // Generate default template and display
    resetTweetToTemplate();
}

function toggleComposerLink(link) {
    if (state.includedLink === link) {
        // Disable link
        state.includedLink = null;
    } else {
        state.includedLink = link;
    }
    
    // Update active state on link pills UI
    document.querySelectorAll('.link-pill').forEach(pill => {
        if (pill.dataset.url === state.includedLink) {
            pill.classList.add('active');
        } else {
            pill.classList.remove('active');
        }
    });
    
    // Re-generate tweet template with/without link
    resetTweetToTemplate();
}

/* ----------------------------------------------------
   TWEET DRAFTING & LIMITS
   ---------------------------------------------------- */
function generateTweetText(note, link) {
    // 280 character limit
    // Twitter handles links as 23 characters
    const hashtagText = ' #BigQuery #GoogleCloud';
    const prefix = `BigQuery ${note.type} (${note.date}): `;
    
    let linkSpace = 0;
    if (link) {
        // We include link separated by space, so 1 space + 23 characters for Twitter counts
        linkSpace = 1 + TWITTER_URL_LEN;
    }
    
    const maxDescLength = 280 - prefix.length - hashtagText.length - linkSpace - 4; // 4 for "..."
    
    let description = note.text;
    if (description.length > maxDescLength) {
        description = description.substring(0, maxDescLength) + '...';
    }
    
    let tweet = `${prefix}${description}${hashtagText}`;
    if (link) {
        tweet += ` ${link}`;
    }
    
    return tweet;
}

function resetTweetToTemplate() {
    const note = state.notes.find(n => n.id === state.selectedNoteId);
    if (!note) return;
    
    const template = generateTweetText(note, state.includedLink);
    dom.tweetTextarea.value = template;
    state.customTweetText = template;
    
    updateCharacterCount();
}

function updateCharacterCount() {
    const text = dom.tweetTextarea.value;
    state.customTweetText = text;
    
    // Calculate character count accounting for Twitter t.co short links
    let calculatedLength = text.length;
    
    // Find all urls in custom text and replace their length with 23 for Twitter accuracy
    const urlRegex = /https?:\/\/[^\s]+/g;
    const urls = text.match(urlRegex) || [];
    
    urls.forEach(url => {
        calculatedLength = calculatedLength - url.length + TWITTER_URL_LEN;
    });
    
    dom.charCount.textContent = `${calculatedLength} / 280`;
    
    // Add warnings based on count
    dom.charCount.className = 'character-count';
    dom.tweetSubmitBtn.disabled = false;
    
    if (calculatedLength > 280) {
        dom.charCount.classList.add('error');
        dom.tweetSubmitBtn.disabled = true;
    } else if (calculatedLength > 250) {
        dom.charCount.classList.add('warning');
    }
}

// Append hashtag pill to textarea if not already present
function appendHashtag(tag) {
    let currentText = dom.tweetTextarea.value.trim();
    if (!currentText.includes(tag)) {
        dom.tweetTextarea.value = `${currentText} ${tag}`;
        updateCharacterCount();
        dom.tweetTextarea.focus();
    }
}

/* ----------------------------------------------------
   EVENT LISTENERS SETUP
   ---------------------------------------------------- */
function setupEventListeners() {
    // Refresh Button Click
    dom.refreshBtn.addEventListener('click', () => {
        fetchNotes(true); // Force bypass cache
    });
    
    // Search input typing
    dom.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderNotes();
    });
    
    // Filter badges selection
    dom.filterBadges.forEach(badge => {
        badge.addEventListener('click', () => {
            dom.filterBadges.forEach(b => b.classList.remove('active'));
            badge.classList.add('active');
            
            state.selectedType = badge.dataset.type;
            renderNotes();
        });
    });
    
    // Textarea input
    dom.tweetTextarea.addEventListener('input', () => {
        updateCharacterCount();
    });
    
    // Reset Template Button
    dom.resetTweetBtn.addEventListener('click', () => {
        resetTweetToTemplate();
    });
    
    // Hashtag Pills
    dom.hashtagPills.forEach(pill => {
        pill.addEventListener('click', () => {
            appendHashtag(pill.dataset.tag);
        });
    });
    
    // Submit Tweet Button (Intent)
    dom.tweetSubmitBtn.addEventListener('click', () => {
        const textToTweet = dom.tweetTextarea.value;
        
        // Twitter Web Intent Url
        const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(textToTweet)}`;
        
        // Open Twitter Composer in new tab
        window.open(intentUrl, '_blank', 'noopener,noreferrer');
    });
}

// Initialise Application
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    fetchNotes(false); // Initial load (uses cache if available)
});
