import { db } from './firebase-config.js';
import { collection, getDocs, query, orderBy, doc, updateDoc, deleteDoc, writeBatch } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// --- Security Check ---
if (!sessionStorage.getItem('adminAuthenticated')) {
    window.location.href = 'admin-login.html';
}

// --- Global Variables & Modal Elements ---
let allMembers = [];
let eventData = { 
    eventRegistrations: [], 
    event_orkestra_sep2025: [] 
};

// Member Modals
const editMemberModal = document.getElementById('edit-member-modal');
const deleteMemberModal = document.getElementById('delete-member-modal');
const editMemberForm = document.getElementById('edit-member-form');

// Event Modals
const editEventModal = document.getElementById('edit-event-modal');
const deleteEventModal = document.getElementById('delete-event-modal');
const editEventForm = document.getElementById('edit-event-form');


// --- Main Function on Page Load ---
document.addEventListener('DOMContentLoaded', () => {
    setupTabs();
    loadAllData();
    setupEventListeners();
});

// --- Setup Functions ---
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
    // Member table actions
    document.getElementById('members-table-body').addEventListener('click', (e) => handleTableActions(e, 'members'));
    editMemberForm.addEventListener('submit', handleUpdateMember);
    document.getElementById('confirm-delete-member-btn').addEventListener('click', handleDeleteMember);

    // Event table actions
    document.getElementById('rtm-table-body').addEventListener('click', (e) => handleTableActions(e, 'event'));
    document.getElementById('orkestra-table-body').addEventListener('click', (e) => handleTableActions(e, 'event'));
    editEventForm.addEventListener('submit', handleUpdateEvent);
    document.getElementById('confirm-delete-event-btn').addEventListener('click', handleDeleteEvent);

    // Modal close buttons
    document.querySelectorAll('.close-modal').forEach(btn => btn.addEventListener('click', (e) => e.target.closest('.modal-overlay').style.display = 'none'));
    document.querySelectorAll('.cancel-delete-btn').forEach(btn => btn.addEventListener('click', (e) => e.target.closest('.modal-overlay').style.display = 'none'));
    
    // Header buttons
    document.querySelectorAll('.delete-button').forEach(btn => btn.addEventListener('click', () => deleteAllEventRegistrants(btn.dataset.collection)));
    document.querySelectorAll('.export-button').forEach(btn => btn.addEventListener('click', () => exportEventDataToExcel(btn.dataset.collection)));
}


// --- Generic Action Handler ---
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


// --- Member Functions ---
async function loadMembersTable() {
    const tableBody = document.getElementById('members-table-body');
    tableBody.innerHTML = '<tr><td colspan="13">Loading members...</td></tr>';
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
                    <button class="action-btn edit-btn" data-id="${member.id}" title="Edit"><i class="fas fa-pencil-alt"></i></button>
                    <button class="action-btn delete-btn" data-id="${member.id}" data-name="${member.fullName}" title="Delete"><i class="fas fa-trash-alt"></i></button>
                </td>
            </tr>`;
        tableBody.innerHTML += row;
    });
}

function openEditMemberModal(id) {
    const member = allMembers.find(m => m.id === id);
    if (!member) return;
    editMemberModal.querySelector('#edit-member-id').value = member.id;
    editMemberModal.querySelector('#edit-fullname').value = member.fullName;
    editMemberModal.querySelector('#edit-nickname').value = member.nickname;
    editMemberModal.querySelector('#edit-email').value = member.email;
    editMemberModal.querySelector('#edit-phone').value = member.phone;
    editMemberModal.style.display = 'flex';
}

function openDeleteMemberModal(id, name) {
    deleteMemberModal.querySelector('#member-to-delete-name').textContent = name;
    deleteMemberModal.querySelector('#confirm-delete-member-btn').dataset.id = id;
    deleteMemberModal.style.display = 'flex';
}

async function handleUpdateMember(e) {
    e.preventDefault();
    const id = editMemberModal.querySelector('#edit-member-id').value;
    const btn = e.target.querySelector('button');
    btn.textContent = 'Saving...';
    btn.disabled = true;
    try {
        await updateDoc(doc(db, "registrations", id), {
            fullName: editMemberModal.querySelector('#edit-fullname').value,
            nickname: editMemberModal.querySelector('#edit-nickname').value,
            email: editMemberModal.querySelector('#edit-email').value,
            phone: editMemberModal.querySelector('#edit-phone').value,
        });
        alert('Member updated!');
        editMemberModal.style.display = 'none';
        loadMembersTable();
    } catch (error) {
        console.error("Error updating member:", error);
        alert('Update failed.');
    } finally {
        btn.textContent = 'Save Changes';
        btn.disabled = false;
    }
}

async function handleDeleteMember() {
    const id = document.getElementById('confirm-delete-member-btn').dataset.id;
    try {
        await deleteDoc(doc(db, "registrations", id));
        alert('Member deleted.');
        deleteMemberModal.style.display = 'none';
        loadMembersTable();
    } catch (error) {
        console.error("Error deleting member:", error);
        alert('Deletion failed.');
    }
}


// --- Event Functions ---
async function loadEventTable(collectionName, tableBodyId, countSpanId, searchInputId) {
    const tableBody = document.getElementById(tableBodyId);
    // Increased colspan for new columns
    tableBody.innerHTML = `<tr><td colspan="11">Loading...</td></tr>`; 
    try {
        const q = query(collection(db, collectionName), orderBy("submittedAt", "asc"));
        const snapshot = await getDocs(q);
        document.getElementById(countSpanId).textContent = snapshot.size;
        eventData[collectionName] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        // Pass collectionName to render function
        renderEventTable(eventData[collectionName], tableBodyId, collectionName); 

        // NEW: Generate referral summary specifically for the Orkestra event
        if (collectionName === 'event_orkestra_sep2025') {
            generateReferralSummary(eventData[collectionName], 'orkestra-referral-summary');
        }

        document.getElementById(searchInputId).addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = eventData[collectionName].filter(d => 
                Object.values(d).some(v => String(v).toLowerCase().includes(term))
            );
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
        // Adjusted colspan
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
                <td data-label="Status">${data.membershipStatus || 'Member'}</td>
                <td data-label="Referred By">${data.referredBy || 'N/A'}</td>
                <td data-label="IC Number">${data.icNumber || ''}</td>
                <td data-label="Email">${data.email || ''}</td>
                <td data-label="Phone">${data.phone || ''}</td>
                <td data-label="Social Media">${data.socialMedia || ''}</td>
                <td data-label="Actions" class="actions-cell">
                    <button class="action-btn edit-btn" data-id="${data.id}" data-collection="${collectionName}" title="Edit"><i class="fas fa-pencil-alt"></i></button>
                    <button class="action-btn delete-btn" data-id="${data.id}" data-collection="${collectionName}" data-name="${data.fullName}" title="Delete"><i class="fas fa-trash-alt"></i></button>
                </td>
            </tr>`;
        tableBody.innerHTML += row;
    });
}

// --- NEW: Referral Summary Function ---
function generateReferralSummary(attendees, summaryContainerId) {
    const summaryContainer = document.getElementById(summaryContainerId);
    if (!summaryContainer) return;

    const referrals = {};

    // 1. Group non-members by who referred them
    attendees.forEach(attendee => {
        if (attendee.membershipStatus === 'Non-Member' && attendee.referredBy) {
            const referrerName = attendee.referredBy.trim().toLowerCase();
            if (!referrals[referrerName]) {
                referrals[referrerName] = [];
            }
            referrals[referrerName].push(attendee.fullName);
        }
    });

    // 2. Build the HTML to display the summary
    let summaryHtml = '';
    const sortedReferrers = Object.keys(referrals).sort();

    if (sortedReferrers.length === 0) {
        summaryHtml = '<p>No non-member referrals recorded yet.</p>';
    } else {
        summaryHtml = '<ul>';
        sortedReferrers.forEach(referrer => {
            const guestList = referrals[referrer].join(', ');
            summaryHtml += `<li><strong>${referrer}</strong> (${referrals[referrer].length} guests): ${guestList}</li>`;
        });
        summaryHtml += '</ul>';
    }

    summaryContainer.innerHTML = summaryHtml;
}

function openEditEventModal(id, collectionName) {
    const registrant = eventData[collectionName]?.find(r => r.id === id);
    if (!registrant) return;
    editEventModal.querySelector('#edit-event-id').value = registrant.id;
    editEventModal.querySelector('#edit-event-collection').value = collectionName;
    editEventModal.querySelector('#edit-event-fullname').value = registrant.fullName;
    editEventModal.querySelector('#edit-event-nickname').value = registrant.nickname;
    editEventModal.querySelector('#edit-event-ic').value = registrant.icNumber;
    editEventModal.querySelector('#edit-event-email').value = registrant.email;
    editEventModal.querySelector('#edit-event-phone').value = registrant.phone;
    editEventModal.querySelector('#edit-event-social').value = registrant.socialMedia;
    editEventModal.style.display = 'flex';
}

function openDeleteEventModal(id, name, collectionName) {
    deleteEventModal.querySelector('#event-registrant-to-delete-name').textContent = name;
    const confirmBtn = deleteEventModal.querySelector('#confirm-delete-event-btn');
    confirmBtn.dataset.id = id;
    confirmBtn.dataset.collection = collectionName;
    deleteEventModal.style.display = 'flex';
}

async function handleUpdateEvent(e) {
    e.preventDefault();
    const id = editEventModal.querySelector('#edit-event-id').value;
    const collectionName = editEventModal.querySelector('#edit-event-collection').value;
    const btn = e.target.querySelector('button');
    btn.textContent = 'Saving...';
    btn.disabled = true;
    try {
        await updateDoc(doc(db, collectionName, id), {
            fullName: editEventModal.querySelector('#edit-event-fullname').value,
            nickname: editEventModal.querySelector('#edit-event-nickname').value,
            icNumber: editEventModal.querySelector('#edit-event-ic').value,
            email: editEventModal.querySelector('#edit-event-email').value,
            phone: editEventModal.querySelector('#edit-event-phone').value,
            socialMedia: editEventModal.querySelector('#edit-event-social').value,
        });
        alert('Registrant updated!');
        editEventModal.style.display = 'none';
        loadEventTable(collectionName, `${collectionName === 'eventRegistrations' ? 'rtm' : 'orkestra'}-table-body`, `${collectionName === 'eventRegistrations' ? 'rtm' : 'orkestra'}-count`, `${collectionName === 'eventRegistrations' ? 'rtm' : 'orkestra'}-search-input`);
    } catch (error) {
        console.error("Error updating registrant:", error);
        alert('Update failed.');
    } finally {
        btn.textContent = 'Save Changes';
        btn.disabled = false;
    }
}

async function handleDeleteEvent() {
    const btn = document.getElementById('confirm-delete-event-btn');
    const id = btn.dataset.id;
    const collectionName = btn.dataset.collection;
    try {
        await deleteDoc(doc(db, collectionName, id));
        alert('Registrant deleted.');
        deleteEventModal.style.display = 'none';
        loadEventTable(collectionName, `${collectionName === 'eventRegistrations' ? 'rtm' : 'orkestra'}-table-body`, `${collectionName === 'eventRegistrations' ? 'rtm' : 'orkestra'}-count`, `${collectionName === 'eventRegistrations' ? 'rtm' : 'orkestra'}-search-input`);
    } catch (error) {
        console.error("Error deleting registrant:", error);
        alert('Deletion failed.');
    }
}


// --- Bulk/Export Functions ---
async function deleteAllEventRegistrants(collectionName) {
    if (!collectionName || !confirm(`ARE YOU SURE you want to delete all registrants for ${collectionName}? This cannot be undone.`)) {
        return;
    }
    try {
        const snapshot = await getDocs(collection(db, collectionName));
        const batch = writeBatch(db);
        snapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        alert(`All registrants for ${collectionName} have been deleted.`);
        loadAllData();
    } catch (e) {
        console.error(`Error deleting registrants for ${collectionName}:`, e);
        alert("An error occurred during deletion.");
    }
}

async function exportEventDataToExcel(collectionName) {
    if (!collectionName) return;
    try {
        const q = query(collection(db, collectionName), orderBy("submittedAt", "asc"));
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            alert(`No registrants to export for ${collectionName}.`);
            return;
        }

        const excelData = snapshot.docs.map((doc, index) => {
            const data = doc.data();
            return {
                "#": index + 1,
                "Full Name": data.fullName,
                "Nickname": data.nickname,
                "IC Number": data.icNumber,
                "Email": data.email,
                "Phone": data.phone,
                "Social Media": data.socialMedia,
                "Registered On": data.submittedAt.toDate().toLocaleString('en-GB'),
                "Referred By": data.referredBy || "" // add referral column if needed
            };
        });

        const worksheet = XLSX.utils.json_to_sheet(excelData);

        // 🔥 Auto-fit column widths
        const colWidths = Object.keys(excelData[0]).map(key => {
            const maxLength = Math.max(
                key.length, // header length
                ...excelData.map(row => (row[key] ? row[key].toString().length : 0))
            );
            return { wch: maxLength + 2 }; // add padding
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

