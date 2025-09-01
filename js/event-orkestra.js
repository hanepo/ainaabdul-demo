import { db } from './firebase-config.js';
import { collection, addDoc, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', async () => {
    const eventForm = document.getElementById('event-registration-form');
    const successModal = document.getElementById('success-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const submitBtn = document.getElementById('event-submit-btn');
    const eventFormContainer = document.getElementById('event-form-container');
    const eventFullMessage = document.createElement('div');
    
    const membershipRadios = document.querySelectorAll('input[name="membership"]');
    const referredByGroup = document.getElementById('referred-by-group');
    const referredByInput = document.getElementById('event-referred-by');
    const referralError = document.getElementById('referral-error');
    
    // --- NEW: Get a reference to the nickname label ---
    const nicknameLabel = document.querySelector('label[for="event-nickname"]');

    // Default leaders who can always be referrers
    let memberNames = [
        "aqwa",
        "aiz",
        "nor aizuddin aqwa bin nor hashim"
    ];

    async function loadMemberNames() {
        try {
            const snapshot = await getDocs(collection(db, "event_orkestra_sep2025"));
            const firestoreNames = snapshot.docs.flatMap(doc => {
                const data = doc.data();
                return [data.fullName.toLowerCase(), data.nickname.toLowerCase()];
            });
            memberNames.push(...firestoreNames);
        } catch (e) {
            console.error("Could not pre-load members for validation:", e);
        }
    }
    
    await loadMemberNames();

    eventFullMessage.innerHTML = `
        <div class="event-closed-container">
            <div class="closed-icon"><i class="fas fa-lock"></i></div>
            <h2>Registration Closed</h2>
            <p>All spots for this event have been filled. Follow our social media for future events!</p>
        </div>
    `;

    const eventLimit = 100;
    const eventCollectionName = "event_orkestra_sep2025";
    const eventRegistrationsRef = collection(db, eventCollectionName);

    try {
        const snapshot = await getDocs(eventRegistrationsRef);
        if (snapshot.size >= eventLimit) {
            if (eventFormContainer) {
                eventFormContainer.innerHTML = '';
                eventFormContainer.appendChild(eventFullMessage);
            }
            return;
        }
    } catch (e) {
        console.error("Error checking spots:", e);
    }

    membershipRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            referralError.textContent = ''; 
            if (radio.value === 'Non-Member') {
                referredByGroup.classList.remove('hidden');
                referredByInput.required = true;
                // --- NEW: Change label for Non-Members ---
                if (nicknameLabel) {
                    nicknameLabel.textContent = 'Nama Panggilan Anda *';
                }
            } else { // This means 'Member' is selected
                referredByGroup.classList.add('hidden');
                referredByInput.required = false;
                referredByInput.value = '';
                // --- NEW: Change label for Members ---
                if (nicknameLabel) {
                    nicknameLabel.textContent = 'Nama Panggilan di dalam Ainations *';
                }
            }
        });
    });

    // --- Set the initial label text correctly on page load ---
    if (document.querySelector('input[name="membership"]:checked').value === 'Member') {
         if (nicknameLabel) {
            nicknameLabel.textContent = 'Nama Panggilan di dalam Ainations *';
         }
    }

    if (eventForm) {
        eventForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            referralError.textContent = ''; 

            if (eventForm.membership.value === 'Non-Member') {
                const referrerName = referredByInput.value.trim().toLowerCase();
                if (!memberNames.includes(referrerName)) {
                    referralError.textContent = 'Nama ahli tidak dijumpai. Sila pastikan ejaan adalah betul.';
                    return; 
                }
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Submitting...';

            const snapshot = await getDocs(eventRegistrationsRef);
            if (snapshot.size >= eventLimit) {
                alert("Sorry, this event just filled up!");
                window.location.reload();
                return;
            }

            const formData = {
                email: eventForm.email.value,
                fullName: eventForm.fullname.value,
                nickname: eventForm.nickname.value,
                icNumber: eventForm.ic.value,
                phone: eventForm.phone.value,
                socialMedia: eventForm.social.value,
                membershipStatus: eventForm.membership.value,
                referredBy: eventForm.referredBy.value || 'N/A',
                submittedAt: new Date()
            };

            try {
                await addDoc(eventRegistrationsRef, formData);
                successModal.style.display = 'flex';
                eventForm.reset();
                referredByGroup.classList.add('hidden');
            } catch (error) {
                console.error("Error submitting:", error);
                alert("An error occurred. Please try again.");
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Registration';
            }
        });
    }
    
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => window.location.reload());
    }
});