// ============================================
// FIREBASE IMPORTS
// ============================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

// ============================================
// FIREBASE CONFIG
// ============================================
const firebaseConfig = {
  apiKey: "AIzaSyBj5sDogC5EAN0ki6r1H1hMcjbqFuUxT3U",
  authDomain: "simple-notes-app-8244f.firebaseapp.com",
  projectId: "simple-notes-app-8244f",
  storageBucket: "simple-notes-app-8244f.firebasestorage.app",
  messagingSenderId: "586770478656",
  appId: "1:586770478656:web:c16ef5578e851f3beb11a5"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const notesRef = collection(db, "notes");

// ============================================
// STATE
// ============================================
let allNotes = [];
let currentNoteId = null;
let currentNoteData = null;
let isOptionsMenuOpen = false;
let currentFilter = "all";

// ============================================
// DOM ELEMENTS - PAGES
// ============================================
const notesListPage = document.getElementById("notesListPage");
const addNotePage = document.getElementById("addNotePage");
const viewNotePage = document.getElementById("viewNotePage");
const settingsPage = document.getElementById("settingsPage");
const deletedPage = document.getElementById("deletedPage");

// ============================================
// DOM ELEMENTS - NOTES LIST PAGE
// ============================================
const searchInput = document.getElementById("searchInput");
const notesCount = document.getElementById("notesCount");
const notesList = document.getElementById("notesList");
const emptyState = document.getElementById("emptyState");
const addNoteFab = document.getElementById("addNoteFab");
const themeToggle = document.getElementById("themeToggle");
const settingsBtn = document.getElementById("settingsBtn");
const draftBanner = document.getElementById("draftBanner");
const restoreDraft = document.getElementById("restoreDraft");
const discardDraft = document.getElementById("discardDraft");
const filterAll = document.getElementById("filterAll");
const filterPinned = document.getElementById("filterPinned");

// ============================================
// DOM ELEMENTS - ADD NOTE PAGE
// ============================================
const backBtn = document.getElementById("backBtn");
const noteTitleInput = document.getElementById("noteTitleInput");
const noteContentInput = document.getElementById("noteContentInput");
const charCount = document.getElementById("charCount");
const saveNoteBtn = document.getElementById("saveNoteBtn");

// ============================================
// DOM ELEMENTS - VIEW NOTE PAGE
// ============================================
const viewBackBtn = document.getElementById("viewBackBtn");
const editNoteBtn = document.getElementById("editNoteBtn");
const noteOptionsBtn = document.getElementById("noteOptionsBtn");
const noteOptionsMenu = document.getElementById("noteOptionsMenu");
const pinOptionText = document.getElementById("pinOptionText");
const noteViewContent = document.getElementById("noteViewContent");
const viewNoteTitle = document.getElementById("viewNoteTitle");
const viewNoteDate = document.getElementById("viewNoteDate");
const viewNoteContent = document.getElementById("viewNoteContent");
const pinnedBadge = document.getElementById("pinnedBadge");
const encryptedBadge = document.getElementById("encryptedBadge");
const encryptedOverlay = document.getElementById("encryptedOverlay");
const decryptPasswordInput = document.getElementById("decryptPasswordInput");
const decryptBtn = document.getElementById("decryptBtn");
const noteEditForm = document.getElementById("noteEditForm");
const editTitleInput = document.getElementById("editTitleInput");
const editContentInput = document.getElementById("editContentInput");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const updateNoteBtn = document.getElementById("updateNoteBtn");

// ============================================
// DOM ELEMENTS - SETTINGS PAGE
// ============================================
const settingsBackBtn = document.getElementById("settingsBackBtn");
const setupPasswordItem = document.getElementById("setupPasswordItem");
const changePasswordItem = document.getElementById("changePasswordItem");
const setupPasswordBtn = document.getElementById("setupPasswordBtn");
const changePasswordBtn = document.getElementById("changePasswordBtn");
const viewDeletedBtn = document.getElementById("viewDeletedBtn");

// ============================================
// DOM ELEMENTS - DELETED PAGE
// ============================================
const deletedBackBtn = document.getElementById("deletedBackBtn");
const deletedList = document.getElementById("deletedList");
const deletedEmptyState = document.getElementById("deletedEmptyState");

// ============================================
// DOM ELEMENTS - MODALS
// ============================================
const passwordSetupModal = document.getElementById("passwordSetupModal");
const closePasswordSetup = document.getElementById("closePasswordSetup");
const newPasswordInput = document.getElementById("newPasswordInput");
const confirmPasswordInput = document.getElementById("confirmPasswordInput");
const cancelPasswordSetup = document.getElementById("cancelPasswordSetup");
const savePasswordBtn = document.getElementById("savePasswordBtn");
const toastContainer = document.getElementById("toastContainer");

// Context menu state
let contextMenuNoteId = null;
let contextMenuNoteData = null;

// ============================================
// PAGE NAVIGATION
// ============================================
function showPage(page) {
  notesListPage.classList.remove("active");
  addNotePage.classList.remove("active");
  viewNotePage.classList.remove("active");
  settingsPage.classList.remove("active");
  deletedPage.classList.remove("active");
  page.classList.add("active");
}

function goToNotesList() {
  showPage(notesListPage);
  closeOptionsMenu();
  loadNotes();
}

function goToAddNote() {
  showPage(addNotePage);
  noteTitleInput.value = "";
  noteContentInput.value = "";
  charCount.textContent = "0 / 5000";
  checkForDraft();
}

function goToViewNote(noteId) {
  currentNoteId = noteId;
  showPage(viewNotePage);
  loadNoteDetails(noteId);
  closeOptionsMenu();
}

function goToSettings() {
  showPage(settingsPage);
  updatePasswordUI();
}

function goToDeleted() {
  showPage(deletedPage);
  loadDeletedNotes();
}

// ============================================
// THEME
// ============================================
function initTheme() {
  const savedTheme = localStorage.getItem("notes_theme") || "light";
  document.body.classList.add(savedTheme);
}

function toggleTheme() {
  const isLight = document.body.classList.contains("light");
  document.body.classList.remove("light", "dark");
  document.body.classList.add(isLight ? "dark" : "light");
  localStorage.setItem("notes_theme", isLight ? "dark" : "light");
}

// ============================================
// TOAST NOTIFICATIONS
// ============================================
function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ============================================
// ENCRYPTION UTILITIES
// ============================================
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

async function deriveKey(password) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  const salt = encoder.encode("notes_salt_v1");
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptText(text, password) {
  const key = await deriveKey(password);
  const encoder = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(text)
  );

  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);

  return btoa(String.fromCharCode(...combined));
}

async function decryptText(encryptedBase64, password) {
  try {
    const key = await deriveKey(password);
    const combined = Uint8Array.from(atob(encryptedBase64), c => c.charCodeAt(0));
    const iv = combined.slice(0, 12);
    const encrypted = combined.slice(12);

    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      encrypted
    );

    return new TextDecoder().decode(decrypted);
  } catch (e) {
    return null;
  }
}

function hasPassword() {
  return !!localStorage.getItem("notes_password_hash");
}

async function verifyPassword(password) {
  const storedHash = localStorage.getItem("notes_password_hash");
  if (!storedHash) return false;
  const hash = await hashPassword(password);
  return hash === storedHash;
}

function validatePassword(password) {
  if (password.length < 8) return "Password must be at least 8 characters";
  if (!/[a-zA-Z]/.test(password)) return "Password must include letters";
  if (!/[0-9]/.test(password)) return "Password must include numbers";
  if (!/[^a-zA-Z0-9]/.test(password)) return "Password must include symbols";
  return null;
}

function updatePasswordUI() {
  if (hasPassword()) {
    setupPasswordItem.classList.add("hidden");
    changePasswordItem.classList.remove("hidden");
  } else {
    setupPasswordItem.classList.remove("hidden");
    changePasswordItem.classList.add("hidden");
  }
}

// ============================================
// DRAFTS
// ============================================
function saveDraft() {
  const title = noteTitleInput.value;
  const content = noteContentInput.value;
  if (title || content) {
    localStorage.setItem("notes_draft", JSON.stringify({ title, content }));
  }
}

function getDraft() {
  return JSON.parse(localStorage.getItem("notes_draft") || "null");
}

function clearDraft() {
  localStorage.removeItem("notes_draft");
  draftBanner.classList.add("hidden");
}

function checkForDraft() {
  const draft = getDraft();
  if (draft && (draft.title || draft.content)) {
    draftBanner.classList.remove("hidden");
  } else {
    draftBanner.classList.add("hidden");
  }
}

function restoreDraftContent() {
  const draft = getDraft();
  if (draft) {
    noteTitleInput.value = draft.title || "";
    noteContentInput.value = draft.content || "";
    charCount.textContent = `${noteContentInput.value.length} / 5000`;
    clearDraft();
    goToAddNote();
  }
}

// ============================================
// LOAD NOTES
// ============================================
async function loadNotes() {
  try {
    const q = query(notesRef, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);

    allNotes = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (!data.deleted) {
        allNotes.push({ id: docSnap.id, ...data });
      }
    });

    // Sort: pinned first, then by date
    allNotes.sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return 0;
    });

    filterAndRenderNotes();
  } catch (error) {
    console.error("Error loading notes:", error);
    showToast("Failed to load notes", "error");
  }
}

function filterAndRenderNotes() {
  const searchTerm = searchInput.value.toLowerCase().trim();
  let filtered = allNotes;

  if (currentFilter === "pinned") {
    filtered = filtered.filter(n => n.pinned);
  }

  if (searchTerm) {
    filtered = filtered.filter(n => {
      const title = (n.title || "").toLowerCase();
      const content = (n.content || n.text || "").toLowerCase();
      return title.includes(searchTerm) || content.includes(searchTerm);
    });
  }

  renderNotes(filtered);
}

// ============================================
// RENDER NOTES
// ============================================
function renderNotes(notes) {
  notesList.innerHTML = "";

  if (notes.length === 0) {
    emptyState.classList.add("show");
    notesCount.textContent = "0 notes";
    return;
  }

  emptyState.classList.remove("show");
  notesCount.textContent = `${notes.length} note${notes.length !== 1 ? "s" : ""}`;

  notes.forEach((note) => {
    const card = document.createElement("div");
    card.className = "note-card";
    if (note.pinned) card.classList.add("pinned");
    if (note.encrypted) card.classList.add("encrypted");
    card.dataset.id = note.id;

    const title = note.title?.trim() || "";
    const content = note.encrypted
      ? "🔒 Encrypted content"
      : (note.content?.trim() || note.text?.trim() || "");

    let icons = "";
    if (note.pinned) icons += "📌 ";
    if (note.encrypted) icons += "🔒 ";

    card.innerHTML = `
            <div class="note-card-header">
                <h3 class="note-card-title ${!title ? "untitled" : ""}">${escapeHtml(title) || "Untitled"}</h3>
                <div class="note-card-actions">
                    <span class="note-card-icons">${icons}</span>
                    <button class="card-options-btn" data-id="${note.id}" title="Options">⋮</button>
                </div>
            </div>
            <p class="note-card-preview ${note.encrypted ? "encrypted" : ""}">${escapeHtml(content)}</p>
            <div class="note-card-footer">
                <span class="note-card-date">${formatDate(note.createdAt)}</span>
            </div>
        `;

    // Click to view note
    card.addEventListener("click", (e) => {
      if (!e.target.classList.contains("card-options-btn")) {
        goToViewNote(note.id);
      }
    });

    // Options button click
    const optionsBtn = card.querySelector(".card-options-btn");
    optionsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      showCardContextMenu(note.id, note, e.clientX, e.clientY);
    });

    // Right-click context menu
    card.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      showCardContextMenu(note.id, note, e.clientX, e.clientY);
    });

    // Long-press for mobile
    let pressTimer;
    card.addEventListener("touchstart", (e) => {
      pressTimer = setTimeout(() => {
        const touch = e.touches[0];
        showCardContextMenu(note.id, note, touch.clientX, touch.clientY);
      }, 500);
    });

    card.addEventListener("touchend", () => clearTimeout(pressTimer));
    card.addEventListener("touchmove", () => clearTimeout(pressTimer));

    notesList.appendChild(card);
  });
}

// ============================================
// CONTEXT MENU
// ============================================
function showCardContextMenu(noteId, noteData, x, y) {
  contextMenuNoteId = noteId;
  contextMenuNoteData = noteData;

  const menu = document.getElementById("floatingContextMenu");
  const pinText = menu.querySelector('[data-action="pin"] span:last-child');
  pinText.textContent = noteData.pinned ? "Unpin" : "Pin to Top";

  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;
  menu.classList.remove("hidden");

  // Adjust if off-screen
  const rect = menu.getBoundingClientRect();
  if (rect.right > window.innerWidth) {
    menu.style.left = `${window.innerWidth - rect.width - 16}px`;
  }
  if (rect.bottom > window.innerHeight) {
    menu.style.top = `${window.innerHeight - rect.height - 16}px`;
  }
}

function hideCardContextMenu() {
  const menu = document.getElementById("floatingContextMenu");
  if (menu) menu.classList.add("hidden");
  contextMenuNoteId = null;
  contextMenuNoteData = null;
}

// ============================================
// LOAD NOTE DETAILS
// ============================================
async function loadNoteDetails(noteId) {
  try {
    const docRef = doc(db, "notes", noteId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      showToast("Note not found", "error");
      goToNotesList();
      return;
    }

    const data = docSnap.data();
    currentNoteData = { id: noteId, ...data };

    viewNoteTitle.textContent = data.title || "Untitled";
    viewNoteDate.textContent = formatDate(data.createdAt);

    // Handle badges
    pinnedBadge.classList.toggle("hidden", !data.pinned);
    encryptedBadge.classList.toggle("hidden", !data.encrypted);
    pinOptionText.textContent = data.pinned ? "Unpin" : "Pin to Top";

    // Handle encrypted notes
    if (data.encrypted) {
      viewNoteContent.textContent = "";
      noteViewContent.style.display = "none";
      encryptedOverlay.classList.remove("hidden");
      decryptPasswordInput.value = "";
    } else {
      viewNoteContent.textContent = data.content || data.text || "";
      noteViewContent.style.display = "block";
      encryptedOverlay.classList.add("hidden");
    }

    // Setup edit form
    editTitleInput.value = data.title || "";
    editContentInput.value = data.encrypted ? "" : (data.content || data.text || "");

  } catch (error) {
    console.error("Error loading note:", error);
    showToast("Failed to load note", "error");
  }
}

// ============================================
// ADD NOTE
// ============================================
async function addNote() {
  const title = noteTitleInput.value.trim();
  const content = noteContentInput.value.trim();

  if (!content && !title) {
    showToast("Please enter a note", "error");
    return;
  }

  try {
    saveNoteBtn.disabled = true;
    saveNoteBtn.textContent = "Saving...";

    await addDoc(notesRef, {
      title: title,
      content: content,
      createdAt: serverTimestamp(),
      pinned: false,
      encrypted: false,
      deleted: false
    });

    clearDraft();
    showToast("Note saved!");
    goToNotesList();

  } catch (error) {
    console.error("Error adding note:", error);
    showToast("Failed to save note", "error");
  } finally {
    saveNoteBtn.disabled = false;
    saveNoteBtn.textContent = "Save Note";
  }
}

// ============================================
// EDIT NOTE
// ============================================
function startEditing() {
  if (currentNoteData.encrypted) {
    showToast("Decrypt note first to edit", "error");
    return;
  }

  noteViewContent.style.display = "none";
  noteEditForm.classList.remove("hidden");
  editNoteBtn.style.display = "none";
  editTitleInput.focus();
}

function cancelEditing() {
  noteViewContent.style.display = "block";
  noteEditForm.classList.add("hidden");
  editNoteBtn.style.display = "";
}

async function updateNote() {
  const title = editTitleInput.value.trim();
  const content = editContentInput.value.trim();

  if (!content && !title) {
    showToast("Please enter a note", "error");
    return;
  }

  try {
    updateNoteBtn.disabled = true;
    updateNoteBtn.textContent = "Updating...";

    const docRef = doc(db, "notes", currentNoteId);
    await updateDoc(docRef, {
      title: title,
      content: content,
      updatedAt: serverTimestamp()
    });

    viewNoteTitle.textContent = title || "Untitled";
    viewNoteContent.textContent = content;
    currentNoteData.title = title;
    currentNoteData.content = content;

    cancelEditing();
    showToast("Note updated!");

  } catch (error) {
    console.error("Error updating note:", error);
    showToast("Failed to update note", "error");
  } finally {
    updateNoteBtn.disabled = false;
    updateNoteBtn.textContent = "Update";
  }
}

// ============================================
// OPTIONS MENU (View Page)
// ============================================
function toggleOptionsMenu() {
  isOptionsMenuOpen = !isOptionsMenuOpen;
  noteOptionsMenu.classList.toggle("hidden", !isOptionsMenuOpen);
}

function closeOptionsMenu() {
  isOptionsMenuOpen = false;
  noteOptionsMenu.classList.add("hidden");
  hideCardContextMenu();
}

async function handleOptionAction(action) {
  closeOptionsMenu();

  switch (action) {
    case "pin":
      await togglePin();
      break;
    case "encrypt":
      if (!hasPassword()) {
        passwordSetupModal.classList.remove("hidden");
        return;
      }
      await toggleEncrypt();
      break;
    case "delete":
      await softDeleteNote();
      break;
  }
}

// ============================================
// PIN/UNPIN
// ============================================
async function togglePin() {
  try {
    const newPinned = !currentNoteData.pinned;
    const docRef = doc(db, "notes", currentNoteId);
    await updateDoc(docRef, { pinned: newPinned });

    currentNoteData.pinned = newPinned;
    pinnedBadge.classList.toggle("hidden", !newPinned);
    pinOptionText.textContent = newPinned ? "Unpin" : "Pin to Top";

    showToast(newPinned ? "Note pinned" : "Note unpinned");
  } catch (error) {
    console.error("Error pinning note:", error);
    showToast("Failed to update note", "error");
  }
}

async function togglePinFromCard(noteId, noteData) {
  try {
    const newPinned = !noteData.pinned;
    const docRef = doc(db, "notes", noteId);
    await updateDoc(docRef, { pinned: newPinned });
    showToast(newPinned ? "Note pinned" : "Note unpinned");
    loadNotes();
  } catch (error) {
    console.error("Error pinning note:", error);
    showToast("Failed to pin note", "error");
  }
}

// ============================================
// ENCRYPT/DECRYPT
// ============================================
async function toggleEncrypt() {
  if (currentNoteData.encrypted) {
    const password = prompt("Enter password to decrypt:");
    if (!password) return;

    if (!await verifyPassword(password)) {
      showToast("Incorrect password", "error");
      return;
    }

    try {
      const decrypted = await decryptText(currentNoteData.content, password);
      if (!decrypted) {
        showToast("Failed to decrypt", "error");
        return;
      }

      const docRef = doc(db, "notes", currentNoteId);
      await updateDoc(docRef, {
        content: decrypted,
        encrypted: false
      });

      currentNoteData.content = decrypted;
      currentNoteData.encrypted = false;
      viewNoteContent.textContent = decrypted;
      encryptedBadge.classList.add("hidden");

      showToast("Note decrypted");
    } catch (error) {
      showToast("Failed to decrypt", "error");
    }
  } else {
    const password = prompt("Enter password to encrypt:");
    if (!password) return;

    if (!await verifyPassword(password)) {
      showToast("Incorrect password", "error");
      return;
    }

    try {
      const content = currentNoteData.content || "";
      const encrypted = await encryptText(content, password);

      const docRef = doc(db, "notes", currentNoteId);
      await updateDoc(docRef, {
        content: encrypted,
        encrypted: true
      });

      currentNoteData.content = encrypted;
      currentNoteData.encrypted = true;
      encryptedBadge.classList.remove("hidden");

      showToast("Note encrypted");
      loadNoteDetails(currentNoteId);
    } catch (error) {
      showToast("Failed to encrypt", "error");
    }
  }
}

async function toggleEncryptFromCard(noteId, noteData) {
  if (noteData.encrypted) {
    showToast("Open note to decrypt", "error");
    return;
  }

  const password = prompt("Enter password to encrypt:");
  if (!password) return;

  if (!await verifyPassword(password)) {
    showToast("Incorrect password", "error");
    return;
  }

  try {
    const content = noteData.content || noteData.text || "";
    const encrypted = await encryptText(content, password);

    const docRef = doc(db, "notes", noteId);
    await updateDoc(docRef, {
      content: encrypted,
      encrypted: true
    });

    showToast("Note encrypted");
    loadNotes();
  } catch (error) {
    showToast("Failed to encrypt", "error");
  }
}

async function decryptAndShow() {
  const password = decryptPasswordInput.value;
  if (!password) return;

  if (!await verifyPassword(password)) {
    showToast("Incorrect password", "error");
    return;
  }

  try {
    const decrypted = await decryptText(currentNoteData.content, password);
    if (!decrypted) {
      showToast("Failed to decrypt", "error");
      return;
    }

    viewNoteContent.textContent = decrypted;
    encryptedOverlay.classList.add("hidden");
    noteViewContent.style.display = "block";
    decryptPasswordInput.value = "";
  } catch (error) {
    showToast("Failed to decrypt", "error");
  }
}

// ============================================
// SOFT DELETE NOTE
// ============================================
async function softDeleteNote() {
  if (!confirm("Move this note to Recently Deleted?")) return;

  try {
    const docRef = doc(db, "notes", currentNoteId);
    await updateDoc(docRef, {
      deleted: true,
      deletedAt: serverTimestamp()
    });

    showToast("Note moved to Recently Deleted");
    goToNotesList();
  } catch (error) {
    console.error("Error deleting note:", error);
    showToast("Failed to delete note", "error");
  }
}

async function softDeleteFromCard(noteId) {
  if (!confirm("Move this note to Recently Deleted?")) return;

  try {
    const docRef = doc(db, "notes", noteId);
    await updateDoc(docRef, {
      deleted: true,
      deletedAt: serverTimestamp()
    });

    showToast("Note moved to Recently Deleted");
    loadNotes();
  } catch (error) {
    console.error("Error deleting note:", error);
    showToast("Failed to delete note", "error");
  }
}

// ============================================
// RECENTLY DELETED
// ============================================
async function loadDeletedNotes() {
  try {
    const q = query(notesRef, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);

    const now = Date.now();
    const fifteenDaysAgo = now - (15 * 24 * 60 * 60 * 1000);

    const deletedNotes = [];

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();
      if (data.deleted) {
        const deletedTime = data.deletedAt?.toMillis() || 0;

        if (deletedTime < fifteenDaysAgo) {
          await deleteDoc(doc(db, "notes", docSnap.id));
        } else {
          deletedNotes.push({ id: docSnap.id, ...data });
        }
      }
    }

    renderDeletedNotes(deletedNotes);
  } catch (error) {
    console.error("Error loading deleted notes:", error);
    showToast("Failed to load deleted notes", "error");
  }
}

function renderDeletedNotes(notes) {
  deletedList.innerHTML = "";

  if (notes.length === 0) {
    deletedEmptyState.classList.add("show");
    return;
  }

  deletedEmptyState.classList.remove("show");

  notes.forEach(note => {
    const card = document.createElement("div");
    card.className = "note-card deleted";

    const daysLeft = Math.ceil((note.deletedAt?.toMillis() + 15 * 24 * 60 * 60 * 1000 - Date.now()) / (24 * 60 * 60 * 1000));

    card.innerHTML = `
            <div class="note-card-header">
                <h3 class="note-card-title">${escapeHtml(note.title) || "Untitled"}</h3>
            </div>
            <p class="note-card-preview">${escapeHtml(note.content?.substring(0, 100) || "")}</p>
            <div class="note-card-footer">
                <span class="note-card-date">Expires in ${daysLeft} days</span>
                <div class="deleted-actions">
                    <button class="btn-small restore-btn" data-id="${note.id}">Restore</button>
                    <button class="btn-small btn-text delete-permanent-btn" data-id="${note.id}">Delete</button>
                </div>
            </div>
        `;

    deletedList.appendChild(card);
  });

  deletedList.querySelectorAll(".restore-btn").forEach(btn => {
    btn.addEventListener("click", () => restoreNote(btn.dataset.id));
  });

  deletedList.querySelectorAll(".delete-permanent-btn").forEach(btn => {
    btn.addEventListener("click", () => permanentDeleteNote(btn.dataset.id));
  });
}

async function restoreNote(noteId) {
  try {
    const docRef = doc(db, "notes", noteId);
    await updateDoc(docRef, {
      deleted: false,
      deletedAt: null
    });
    showToast("Note restored");
    loadDeletedNotes();
  } catch (error) {
    showToast("Failed to restore note", "error");
  }
}

async function permanentDeleteNote(noteId) {
  if (!confirm("Permanently delete this note? This cannot be undone.")) return;

  try {
    await deleteDoc(doc(db, "notes", noteId));
    showToast("Note permanently deleted");
    loadDeletedNotes();
  } catch (error) {
    showToast("Failed to delete note", "error");
  }
}

// ============================================
// PASSWORD SETUP
// ============================================
async function setupPassword() {
  const password = newPasswordInput.value;
  const confirm = confirmPasswordInput.value;

  const error = validatePassword(password);
  if (error) {
    showToast(error, "error");
    return;
  }

  if (password !== confirm) {
    showToast("Passwords don't match", "error");
    return;
  }

  const hash = await hashPassword(password);
  localStorage.setItem("notes_password_hash", hash);

  passwordSetupModal.classList.add("hidden");
  newPasswordInput.value = "";
  confirmPasswordInput.value = "";

  showToast("Password set successfully!");
  updatePasswordUI();
}

// ============================================
// AUTO CAPITALIZE
// ============================================
function autoCapitalize(textarea) {
  const cursorPos = textarea.selectionStart;
  const text = textarea.value;

  if (cursorPos === 0 || text.length === 0) return;

  const charBefore = text[cursorPos - 1];
  if (!/[a-z]/.test(charBefore)) return;

  let i = cursorPos - 2;
  while (i >= 0 && text[i] === " ") i--;

  const shouldCapitalize = i < 0 || /[.!?]/.test(text[i]) || text[i] === "\n";

  if (shouldCapitalize) {
    const before = text.substring(0, cursorPos - 1);
    const capitalized = charBefore.toUpperCase();
    const after = text.substring(cursorPos);
    textarea.value = before + capitalized + after;
    textarea.setSelectionRange(cursorPos, cursorPos);
  }
}

// ============================================
// UTILITIES
// ============================================
function formatDate(timestamp) {
  if (!timestamp) return "";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).toUpperCase();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// ============================================
// EVENT LISTENERS
// ============================================
// Theme
themeToggle.addEventListener("click", toggleTheme);

// Navigation
addNoteFab.addEventListener("click", goToAddNote);
backBtn.addEventListener("click", goToNotesList);
viewBackBtn.addEventListener("click", goToNotesList);
settingsBtn.addEventListener("click", goToSettings);
settingsBackBtn.addEventListener("click", goToNotesList);
deletedBackBtn.addEventListener("click", goToSettings);
viewDeletedBtn.addEventListener("click", goToDeleted);

// Filter buttons
filterAll.addEventListener("click", () => {
  currentFilter = "all";
  filterAll.classList.add("active");
  filterPinned.classList.remove("active");
  filterAndRenderNotes();
});

filterPinned.addEventListener("click", () => {
  currentFilter = "pinned";
  filterPinned.classList.add("active");
  filterAll.classList.remove("active");
  filterAndRenderNotes();
});

// Search
searchInput.addEventListener("input", filterAndRenderNotes);

// Add Note
saveNoteBtn.addEventListener("click", addNote);
noteContentInput.addEventListener("input", () => {
  charCount.textContent = `${noteContentInput.value.length} / 5000`;
  autoCapitalize(noteContentInput);
  saveDraft();
});
noteTitleInput.addEventListener("input", () => {
  autoCapitalize(noteTitleInput);
  saveDraft();
});

// Keyboard shortcut
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.key === "n") {
    e.preventDefault();
    goToAddNote();
  }
});

// View/Edit Note
editNoteBtn.addEventListener("click", startEditing);
cancelEditBtn.addEventListener("click", cancelEditing);
updateNoteBtn.addEventListener("click", updateNote);
noteOptionsBtn.addEventListener("click", toggleOptionsMenu);

// Options Menu (View Page)
noteOptionsMenu.querySelectorAll(".option-item").forEach(item => {
  item.addEventListener("click", () => handleOptionAction(item.dataset.action));
});

// Floating Context Menu (for note cards)
const floatingMenu = document.getElementById("floatingContextMenu");
floatingMenu.addEventListener("click", async (e) => {
  const item = e.target.closest(".option-item");
  if (!item) return;

  const action = item.dataset.action;
  if (!action) return;

  // IMPORTANT: Save IDs BEFORE hiding menu (which clears them)
  const noteId = contextMenuNoteId;
  const noteData = contextMenuNoteData;

  hideCardContextMenu();

  if (!noteId) {
    console.error("No note selected");
    return;
  }

  switch (action) {
    case "pin":
      await togglePinFromCard(noteId, noteData);
      break;
    case "encrypt":
      if (!hasPassword()) {
        passwordSetupModal.classList.remove("hidden");
        return;
      }
      await toggleEncryptFromCard(noteId, noteData);
      break;
    case "delete":
      await softDeleteFromCard(noteId);
      break;
  }
});

// Close menus on click outside
document.addEventListener("click", (e) => {
  if (!noteOptionsBtn.contains(e.target) && !noteOptionsMenu.contains(e.target)) {
    closeOptionsMenu();
  }
  const menu = document.getElementById("floatingContextMenu");
  if (!menu.contains(e.target) && !e.target.classList.contains("card-options-btn")) {
    hideCardContextMenu();
  }
});

// Auto-capitalize for edit inputs
editContentInput.addEventListener("input", () => autoCapitalize(editContentInput));
editTitleInput.addEventListener("input", () => autoCapitalize(editTitleInput));

// Decrypt
decryptBtn.addEventListener("click", decryptAndShow);
decryptPasswordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") decryptAndShow();
});

// Password Setup Modal
setupPasswordBtn.addEventListener("click", () => passwordSetupModal.classList.remove("hidden"));
changePasswordBtn.addEventListener("click", () => {
  if (prompt("Enter current password:")) {
    passwordSetupModal.classList.remove("hidden");
  }
});
closePasswordSetup.addEventListener("click", () => passwordSetupModal.classList.add("hidden"));
cancelPasswordSetup.addEventListener("click", () => passwordSetupModal.classList.add("hidden"));
savePasswordBtn.addEventListener("click", setupPassword);

// Draft
restoreDraft.addEventListener("click", restoreDraftContent);
discardDraft.addEventListener("click", clearDraft);

// ============================================
// INITIALIZATION
// ============================================
initTheme();
loadNotes();
updatePasswordUI();
