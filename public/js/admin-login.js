document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('admin-login-form');
    const passwordInput = document.getElementById('password');
    const errorMessage = document.getElementById('error-message');

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();

        // --- IMPORTANT: Change this to your desired password ---
        const correctPassword = "aqwa123"; 
        const enteredPassword = passwordInput.value;

        if (enteredPassword === correctPassword) {
            // If the password is correct, store a "key" in the browser's session storage
            // This key proves they have logged in.
            sessionStorage.setItem('adminAuthenticated', 'true');
            
            // Redirect them to the actual admin page
            window.location.href = 'admin.html';
        } else {
            // If the password is wrong, show an error message
            errorMessage.textContent = 'Incorrect password. Please try again.';
            passwordInput.value = ''; // Clear the input
        }
    });
});
