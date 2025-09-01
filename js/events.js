import { db } from './firebase-config.js';
import { collection, addDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', () => {
    const eventForm = document.getElementById('event-registration-form');
    const successModal = document.getElementById('success-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const submitBtn = document.getElementById('event-submit-btn');
    const icError = document.getElementById('ic-error');

    const eventRegistrationsRef = collection(db, "eventRegistrations");

    if (eventForm) {
        eventForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (icError) icError.textContent = ''; // Clear previous errors

            // --- IC VALIDATION REMOVED ---
            // The script will now accept any value entered in the IC field.

            if(submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Submitting...';
            }

            const formData = {
                email: eventForm.email.value,
                fullName: eventForm.fullname.value,
                nickname: eventForm.nickname.value,
                icNumber: eventForm.ic.value, // Takes any value user enters
                phone: eventForm.phone.value,
                socialMedia: eventForm.social.value,
                submittedAt: new Date()
            };

            try {
                // Save the data to Firestore
                await addDoc(eventRegistrationsRef, formData);
                
                // Show the success message
                if (successModal) successModal.style.display = 'flex';
                eventForm.reset();

            } catch (error) {
                console.error("Error submitting event registration: ", error);
                alert("There was an error. Please try again.");
                // Re-enable the button if there was an error
                if(submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Register for Event';
                }
            }
        });
    }
    
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
             // Simply close the modal after success
             if (successModal) successModal.style.display = 'none';
        });
    }
});
