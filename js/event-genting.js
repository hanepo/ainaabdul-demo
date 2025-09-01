import { db } from './firebase-config.js';
import { collection, addDoc, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', async () => {
    const eventForm = document.getElementById('event-registration-form');
    const successModal = document.getElementById('success-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const submitBtn = document.getElementById('event-submit-btn');
    const eventFormContainer = document.getElementById('event-form-container');
    const eventFullMessage = document.createElement('div');

    eventFullMessage.innerHTML = `
        <div class="event-closed-container">
            <div class="closed-icon"><i class="fas fa-lock"></i></div>
            <h2>Registration Closed</h2>
            <p>Thank you for your interest! All available spots for this event have been filled.</p>
            <p class="follow-us">Follow our social media for news on future events!</p>
        </div>
    `;

    const eventLimit = 140;
    const eventCollectionName = "eventRegistrations";
    const eventRegistrationsRef = collection(db, eventCollectionName);

    // --- 1. Check registration count ---
    try {
        const snapshot = await getDocs(eventRegistrationsRef);
        const count = snapshot.size;

        if (count >= eventLimit) {
            if (eventForm) eventForm.style.display = 'none';
            const telegramNotice = document.querySelector('.telegram-notice');
            if (telegramNotice) telegramNotice.style.display = 'none';
            const formSubtitle = document.querySelector('.form-subtitle');
            if (formSubtitle) formSubtitle.style.display = 'none';
            if (eventFormContainer) eventFormContainer.appendChild(eventFullMessage);
        }
    } catch (e) {
        console.error("Error checking spots:", e);
    }

    // --- 2. Handle Form Submission ---
    if (eventForm) {
        eventForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            // --- START: New Validation Logic ---
            const email = eventForm.email.value.trim();
            const fullName = eventForm.fullname.value.trim();
            const nickname = eventForm.nickname.value.trim();
            const ic = eventForm.ic.value.trim();
            const phone = eventForm.phone.value.trim();
            const social = eventForm.social.value.trim();

            if (!email || !fullName || !nickname || !ic || !phone || !social) {
                alert("Please fill out all required fields.");
                return; // Stop the function
            }
            // --- END: New Validation Logic ---

            if(submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Submitting...';
            }

            const snapshot = await getDocs(eventRegistrationsRef);
            if (snapshot.size >= eventLimit) {
                alert("Sorry, this event just filled up!");
                window.location.reload();
                return;
            }

            const formData = {
                email: email,
                fullName: fullName,
                nickname: nickname,
                icNumber: ic,
                phone: phone,
                socialMedia: social,
                submittedAt: new Date()
            };

            try {
                await addDoc(eventRegistrationsRef, formData);
                if (successModal) successModal.style.display = 'flex';
                eventForm.reset();
            } catch (error) {
                console.error("Error submitting:", error);
                alert("An error occurred. Please try again.");
            } finally {
                if(submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Submit Registration';
                }
            }
        });
    }
    
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
             if (successModal) successModal.style.display = 'none';
             window.location.reload();
        });
    }
});
