import { db } from './firebase-config.js';
import { collection, getDocs, query, orderBy, doc, updateDoc, deleteDoc, writeBatch } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// --- Security Check ---
if (!sessionStorage.getItem('adminAuthenticated')) {
    window.location.href = 'admin-login.html';
}

// --- Global Variables to hold data ---
let allMembers = [];
let eventData = {
    eventRegistrations: [],
    event_orkestra_sep2025: []
};

// --- Main function runs when the page is ready ---
document.addEventListener('DOMContentLoaded', () => {
    setupTabs();
    loadAllData();
    setupEventListeners();
});


// ---------------------------------------------------
// SETUP AND EVENT LISTENERS
// ---------------------------------------------------

function setupTabs() {
    const tabs = document.querySelectorAll('.tab-button');
    const contents = document.querySelectorAll('.tab-content');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(item => item.classList.remove('active'));
            contents.forEach(item => item.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(`${tab.dataset.tab}-content`).classList.add('active');
        });
    });
}

function loadAllData() {
    loadMembersTable();
    loadEventTable('eventRegistrations', 'rtm-table-body', 'rtm-count', 'rtm-search-input');
    loadEventTable('event_orkestra_sep2025', 'orkestra-table-body', 'orkestra-count', 'orkestra-search-input');
}

function setupEventListeners() {
    // --- Search ---
    document.getElementById('members-search-input').addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allMembers.filter(m => Object.values(m).some(v => String(v).toLowerCase().includes(term)));
        renderMembersTable(filtered);
    });
    // Add similar listeners for event search inputs if they exist

    // --- Table Clicks (for edit/delete buttons) ---
    document.getElementById('members-table-body').addEventListener('click', (e) => handleTableActions(e, 'members'));
    document.getElementById('rtm-table-body').addEventListener('click', (e) => handleTableActions(e, 'event'));
    document.getElementById('orkestra-table-body').addEventListener('click', (e) => handleTableActions(e, 'event'));

    // --- Modal Form Submissions & Clicks ---
    document.getElementById('edit-member-form').addEventListener('submit', handleUpdateMember);
    document.getElementById('confirm-delete-member-btn').addEventListener('click', handleDeleteMember);
    document.getElementById('edit-event-form').addEventListener('submit', handleUpdateEvent);
    document.getElementById('confirm-delete-event-btn').addEventListener('click', handleDeleteEvent);
    document.querySelectorAll('.close-modal, .cancel-delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => e.target.closest('.modal-overlay').style.display = 'none');
    });

    // --- Header Buttons (Delete All / Export) ---
    document.querySelectorAll('.delete-button').forEach(btn => btn.addEventListener('click', () => deleteAllEventRegistrants(btn.dataset.collection)));
    document.querySelectorAll('.export-button').forEach(btn => btn.addEventListener('click', () => exportEventDataToExcel(btn.dataset.collection)));
}

function handleTableActions(e, type) {
    const target = e.target.closest('button.action-btn');
    if (!target) return;

    const id = target.dataset.id;
    const name = target.dataset.name;
    const collection = target.dataset.collection;

    if (target.classList.contains('edit-btn')) {
        if (type === 'members') openEditMemberModal(id);
        else if (type === 'event') openEditEventModal(id, collection);
    }
    if (target.classList.contains('delete-btn')) {
        if (type === 'members') openDeleteMemberModal(id, name);
        else if (type === 'event') openDeleteEventModal(id, name, collection);
    }
}


// ---------------------------------------------------
// MEMBER MANAGEMENT FUNCTIONS
// ---------------------------------------------------

async function loadMembersTable() {
    const tableBody = document.getElementById('members-table-body');
    tableBody.innerHTML = '<tr><td colspan="13">Loading...</td></tr>';
    try {
        const q = query(collection(db, "registrations"), orderBy("submittedAt", "desc"));
        const snapshot = await getDocs(q);
        allMembers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderMembersTable(allMembers);
    } catch (e) {
        console.error("Error loading members:", e);
        tableBody.innerHTML = '<tr><td colspan="13">Error loading members.</td></tr>';
    }
}

function renderMembersTable(members) {
    const tableBody = document.getElementById('members-table-body');
    tableBody.innerHTML = '';
    if (members.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="13">No members found.</td></tr>';
        return;
    }
    members.forEach(member => {
        const date = member.submittedAt.toDate().toLocaleDateString('en-GB');
        const row = `
            <tr data-id="${member.id}">
                <td data-label="Date">${date}</td>
                <td data-label="Full Name">${member.fullName || ''}</td>
                <td data-label="Nickname">${member.nickname || ''}</td>
                <td data-label="Email">${member.email || ''}</td>
                <td data-label="Phone">${member.phone || ''}</td>
                <td data-label="Location">${member.location || ''}</td>
                <td data-label="Telegram">${member.telegram || ''}</td>
                <td data-label="Profession">${member.profession || ''}</td>
                <td data-label="Birthdate">${member.birthdate || ''}</td>
                <td data-label="Social Media">${member.socialMedia || ''}</td>
                <td data-label="Knew Since">${member.knewAinaSince || ''}</td>
                <td data-label="Reason">${member.reasonToJoin || ''}</td>
                <td data-label="Actions" class="actions-cell">
                    <button class="action-btn edit-btn" data-id="${member.id}"><i class="fas fa-pencil-alt"></i></button>
                    <button class="action-btn delete-btn" data-id="${member.id}" data-name="${member.fullName}"><i class="fas fa-trash-alt"></i></button>
                </td>
            </tr>`;
        tableBody.innerHTML += row;
    });
}

function openEditMemberModal(id) {
    const member = allMembers.find(m => m.id === id);
    if (!member) return;
    const modal = document.getElementById('edit-member-modal');
    modal.querySelector('#edit-member-id').value = member.id;
    modal.querySelector('#edit-fullname').value = member.fullName;
    modal.querySelector('#edit-nickname').value = member.nickname;
    modal.querySelector('#edit-email').value = member.email;
    modal.querySelector('#edit-phone').value = member.phone;
    modal.style.display = 'flex';
}

function openDeleteMemberModal(id, name) {
    const modal = document.getElementById('delete-member-modal');
    modal.querySelector('#member-to-delete-name').textContent = name;
    modal.querySelector('#confirm-delete-member-btn').dataset.id = id;
    modal.style.display = 'flex';
}

async function handleUpdateMember(e) {
    e.preventDefault();
    const modal = document.getElementById('edit-member-modal');
    const id = modal.querySelector('#edit-member-id').value;
    const updatedData = {
        fullName: modal.querySelector('#edit-fullname').value,
        nickname: modal.querySelector('#edit-nickname').value,
        email: modal.querySelector('#edit-email').value,
        phone: modal.querySelector('#edit-phone').value,
    };
    try {
        await updateDoc(doc(db, "registrations", id), updatedData);
        alert('Member updated!');
        modal.style.display = 'none';
        // NO REFRESH: Update local data and re-render only the members table
        const index = allMembers.findIndex(m => m.id === id);
        if (index > -1) {
            allMembers[index] = { ...allMembers[index], ...updatedData };
        }
        renderMembersTable(allMembers);
    } catch (error) {
        console.error("Error updating member:", error);
        alert('Update failed.');
    }
}

async function handleDeleteMember() {
    const modal = document.getElementById('delete-member-modal');
    const id = modal.querySelector('#confirm-delete-member-btn').dataset.id;
    try {
        await deleteDoc(doc(db, "registrations", id));
        alert('Member deleted.');
        modal.style.display = 'none';
        // --- FIX: NO REFRESH ---
        // Instead of reloading, just remove the item from our local list and re-render the table
        allMembers = allMembers.filter(m => m.id !== id);
        renderMembersTable(allMembers);
    } catch (error) {
        console.error("Error deleting member:", error);
        alert('Deletion failed.');
    }
}


// ---------------------------------------------------
// EVENT MANAGEMENT FUNCTIONS
// ---------------------------------------------------

async function loadEventTable(collectionName, tableBodyId, countSpanId, searchInputId) {
    const tableBody = document.getElementById(tableBodyId);
    tableBody.innerHTML = `<tr><td colspan="11">Loading...</td></tr>`;
    try {
        const q = query(collection(db, collectionName), orderBy("submittedAt", "asc"));
        const snapshot = await getDocs(q);
        document.getElementById(countSpanId).textContent = snapshot.size;
        eventData[collectionName] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderEventTable(eventData[collectionName], tableBodyId, collectionName);

        document.getElementById(searchInputId).addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = eventData[collectionName].filter(d => Object.values(d).some(v => String(v).toLowerCase().includes(term)));
            renderEventTable(filtered, tableBodyId, collectionName);
        });
    } catch (e) {
        console.error(`Error loading ${collectionName}:`, e);
        tableBody.innerHTML = `<tr><td colspan="11">Error loading data.</td></tr>`;
    }
}

function renderEventTable(attendees, tableBodyId, collectionName) {
    const tableBody = document.getElementById(tableBodyId);
    tableBody.innerHTML = '';
    if (attendees.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="11">No registrants found.</td></tr>';
        return;
    }
    attendees.forEach((data, index) => {
        const date = data.submittedAt.toDate().toLocaleDateString('en-GB');
        const row = `
            <tr data-id="${data.id}">
                <td data-label="#">${index + 1}</td>
                <td data-label="Date">${date}</td>
                <td data-label="Full Name">${data.fullName || ''}</td>
                <td data-label="Nickname">${data.nickname || ''}</td>
                <td data-label="IC Number">${data.icNumber || ''}</td>
                <td data-label="Email">${data.email || ''}</td>
                <td data-label="Phone">${data.phone || ''}</td>
                <td data-label="Social Media">${data.socialMedia || ''}</td>
                <td data-label="Status">${data.membershipStatus || 'N/A'}</td>
                <td data-label="Referred By">${data.referredBy || 'N/A'}</td>
                <td data-label="Actions" class="actions-cell">
                    <button class="action-btn edit-btn" data-id="${data.id}" data-collection="${collectionName}"><i class="fas fa-pencil-alt"></i></button>
                    <button class="action-btn delete-btn" data-id="${data.id}" data-collection="${collectionName}" data-name="${data.fullName}"><i class="fas fa-trash-alt"></i></button>
                </td>
            </tr>`;
        tableBody.innerHTML += row;
    });
}

function openEditEventModal(id, collectionName) {
    const registrant = eventData[collectionName]?.find(r => r.id === id);
    if (!registrant) return;
    const modal = document.getElementById('edit-event-modal');
    modal.querySelector('#edit-event-id').value = registrant.id;
    modal.querySelector('#edit-event-collection').value = collectionName;
    modal.querySelector('#edit-event-fullname').value = registrant.fullName;
    modal.querySelector('#edit-event-nickname').value = registrant.nickname;
    modal.querySelector('#edit-event-ic').value = registrant.icNumber;
    modal.querySelector('#edit-event-email').value = registrant.email;
    modal.querySelector('#edit-event-phone').value = registrant.phone;
    modal.querySelector('#edit-event-social').value = registrant.socialMedia;
    modal.style.display = 'flex';
}

function openDeleteEventModal(id, name, collectionName) {
    const modal = document.getElementById('delete-event-modal');
    modal.querySelector('#event-registrant-to-delete-name').textContent = name;
    const confirmBtn = modal.querySelector('#confirm-delete-event-btn');
    confirmBtn.dataset.id = id;
    confirmBtn.dataset.collection = collectionName;
    modal.style.display = 'flex';
}

async function handleUpdateEvent(e) {
    e.preventDefault();
    const modal = document.getElementById('edit-event-modal');
    const id = modal.querySelector('#edit-event-id').value;
    const collectionName = modal.querySelector('#edit-event-collection').value;
    const updatedData = {
        fullName: modal.querySelector('#edit-event-fullname').value,
        nickname: modal.querySelector('#edit-event-nickname').value,
        icNumber: modal.querySelector('#edit-event-ic').value,
        email: modal.querySelector('#edit-event-email').value,
        phone: modal.querySelector('#edit-event-phone').value,
        socialMedia: modal.querySelector('#edit-event-social').value,
    };
    try {
        await updateDoc(doc(db, collectionName, id), updatedData);
        alert('Registrant updated!');
        modal.style.display = 'none';
        // NO REFRESH: Update local data and re-render the specific event table
        const tableBodyId = collectionName === 'eventRegistrations' ? 'rtm-table-body' : 'orkestra-table-body';
        const index = eventData[collectionName].findIndex(r => r.id === id);
        if (index > -1) {
            eventData[collectionName][index] = { ...eventData[collectionName][index], ...updatedData };
        }
        renderEventTable(eventData[collectionName], tableBodyId, collectionName);
    } catch (error) {
        console.error("Error updating registrant:", error);
        alert('Update failed.');
    }
}

async function handleDeleteEvent() {
    const modal = document.getElementById('delete-event-modal');
    const btn = modal.querySelector('#confirm-delete-event-btn');
    const id = btn.dataset.id;
    const collectionName = btn.dataset.collection;
    try {
        await deleteDoc(doc(db, collectionName, id));
        alert('Registrant deleted.');
        modal.style.display = 'none';
        // --- FIX: NO REFRESH ---
        // Instead of reloading, just remove from local list, re-render the table, and update the count
        const tableBodyId = collectionName === 'eventRegistrations' ? 'rtm-table-body' : 'orkestra-table-body';
        const countSpanId = collectionName === 'eventRegistrations' ? 'rtm-count' : 'orkestra-count';

        eventData[collectionName] = eventData[collectionName].filter(r => r.id !== id);
        renderEventTable(eventData[collectionName], tableBodyId, collectionName);
        document.getElementById(countSpanId).textContent = eventData[collectionName].length;
    } catch (error) {
        console.error("Error deleting registrant:", error);
        alert('Deletion failed.');
    }
}


// ---------------------------------------------------
// BULK & EXPORT FUNCTIONS
// ---------------------------------------------------

async function deleteAllEventRegistrants(collectionName) {
    if (!collectionName || !confirm(`ARE YOU SURE you want to delete all registrants for ${collectionName}? This cannot be undone.`)) return;
    try {
        const snapshot = await getDocs(collection(db, collectionName));
        const batch = writeBatch(db);
        snapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        alert(`All registrants for ${collectionName} have been deleted.`);
        // NO REFRESH: Clear local data and re-render the specific table
        const tableBodyId = collectionName === 'eventRegistrations' ? 'rtm-table-body' : 'orkestra-table-body';
        const countSpanId = collectionName === 'eventRegistrations' ? 'rtm-count' : 'orkestra-count';
        eventData[collectionName] = [];
        renderEventTable([], tableBodyId, collectionName);
        document.getElementById(countSpanId).textContent = 0;
    } catch (e) {
        console.error(`Error deleting registrants for ${collectionName}:`, e);
        alert("An error occurred during deletion.");
    }
}

async function exportEventDataToExcel(collectionName) {
    if (!collectionName) return;
    const dataToExport = eventData[collectionName];
    if (dataToExport.length === 0) {
        alert(`No registrants to export for ${collectionName}.`);
        return;
    }
    try {
        const excelData = dataToExport.map((data, index) => ({
            "#": index + 1,
            "Full Name": data.fullName,
            "Nickname": data.nickname,
            "IC Number": data.icNumber,
            "Email": data.email,
            "Phone": data.phone,
            "Social Media": data.socialMedia,
            "Registered On": data.submittedAt.toDate().toLocaleString('en-GB'),
            "Status": data.membershipStatus || 'N/A',
            "Referred By": data.referredBy || 'N/A'
        }));
        const worksheet = XLSX.utils.json_to_sheet(excelData);
        const colWidths = Object.keys(excelData[0]).map(key => {
            const maxLength = Math.max(key.length, ...excelData.map(row => (row[key] ? String(row[key]).length : 0)));
            return { wch: maxLength + 2 };
        });
        worksheet['!cols'] = colWidths;
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Registrants");
        XLSX.writeFile(workbook, `${collectionName}_Attendees.xlsx`);
    } catch (e) {
        console.error(`Error exporting ${collectionName}:`, e);
        alert("An error occurred during export.");
    }
}

