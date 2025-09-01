// --- START: Secret Admin Access ---
let clickCount = 0;
let clickTimer;

document.addEventListener('click', (e) => {
    // Check if the user is clicking the logo or the span inside it
    if (e.target.closest('.logo')) {
        clickCount++;
        
        // Reset the timer on each click
        clearTimeout(clickTimer);
        clickTimer = setTimeout(() => {
            clickCount = 0; // Reset after 2 seconds of inactivity
        }, 2000);

        // If they click 5 times, go to the admin page
        if (clickCount === 5) {
            window.location.href = 'admin.html';
        }
    }
});
// --- END: Secret Admin Access ---

// Import the functions you need from the Firebase SDK
import { db } from './firebase-config.js';
import { collection, addDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Wait for the HTML document to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
    
    // Get the form and modal elements from the page
    const registrationForm = document.getElementById('registration-form');
    const successModal = document.getElementById('success-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');

    // Check if the form exists on the page before adding a listener
    if (registrationForm) {
        registrationForm.addEventListener('submit', async (e) => {
            // Prevent the form from reloading the page
            e.preventDefault();

            // --- 1. Get all the values from the form inputs ---
            const formData = {
                email: registrationForm.email.value,
                fullName: registrationForm.fullname.value,
                nickname: registrationForm.nickname.value,
                location: registrationForm.location.value,
                phone: registrationForm.phone.value,
                telegram: registrationForm.telegram.value,
                profession: registrationForm.profession.value,
                birthdate: registrationForm.birthdate.value,
                socialMedia: registrationForm.social_media.value,
                knewAinaSince: registrationForm.question_how_long.value,
                reasonToJoin: registrationForm.question_why_join.value,
                submittedAt: new Date() // Add a timestamp for when they registered
            };

            try {
                // --- 2. Save the form data to Firestore ---
                // This will create a new document in the "registrations" collection
                const docRef = await addDoc(collection(db, "registrations"), formData);
                console.log("Document written with ID: ", docRef.id);

                // --- 3. Show the success modal and reset the form ---
                if (successModal) {
                    successModal.style.display = 'flex';
                }
                registrationForm.reset();

            } catch (error) {
                // If there's an error, log it to the console and alert the user
                console.error("Error adding document: ", error);
                alert("Maaf, terdapat ralat semasa menghantar pendaftaran anda. Sila cuba lagi.");
            }
        });
    }

    // Add functionality to the modal's close button
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
            if (successModal) {
                successModal.style.display = 'none';
            }
            // REDIRECT: Go to the home page after the modal is closed
            window.location.href = 'index.html';
        });
    }
});
