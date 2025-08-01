// auth.js - Complete Authentication System
let currentUser = null;

// Initialize auth state
async function initializeAuth() {
  try {
    // Wait for CarHubSupabase to be available
    let attempts = 0;
    while (!window.CarHubSupabase && attempts < 100) {
      await new Promise(resolve => setTimeout(resolve, 100));
      attempts++;
    }

    if (!window.CarHubSupabase) {
      console.error("CarHubSupabase not available for auth");
      return;
    }

    console.log("🔐 Initializing authentication...");
    
    // Listen for auth changes
    window.CarHubSupabase.supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session?.user?.email || 'No user');
      
      if (event === 'SIGNED_IN') {
        currentUser = session.user;
        updateAuthUI();
        if (session.user.user_metadata?.full_name) {
          showSuccessMessage(`Welcome, ${session.user.user_metadata.full_name}!`);
        }
      } else if (event === 'SIGNED_OUT') {
        currentUser = null;
        updateAuthUI();
      }
    });

    // Check if user is already logged in
    const { data: { user } } = await window.CarHubSupabase.supabase.auth.getUser();
    if (user) {
      currentUser = user;
      updateAuthUI();
      console.log("✅ User already logged in:", user.email);
    }
  } catch (error) {
    console.error('Error initializing auth:', error);
  }
}

// Show authentication modal
window.showAuthModal = function() {
  const modal = document.getElementById('authModal');
  if (modal) {
    modal.style.display = 'block';
    showLoginForm();
  }
};

// Hide authentication modal
window.hideAuthModal = function() {
  const modal = document.getElementById('authModal');
  if (modal) {
    modal.style.display = 'none';
    resetForms();
  }
};

// Show login form
window.showLoginForm = function() {
  document.getElementById('loginForm').style.display = 'block';
  document.getElementById('registerForm').style.display = 'none';
  document.getElementById('verificationNotice').style.display = 'none';
};

// Show register form
window.showRegisterForm = function() {
  document.getElementById('loginForm').style.display = 'none';
  document.getElementById('registerForm').style.display = 'block';
  document.getElementById('verificationNotice').style.display = 'none';
};

// Show verification notice
function showVerificationNotice() {
  document.getElementById('loginForm').style.display = 'none';
  document.getElementById('registerForm').style.display = 'none';
  document.getElementById('verificationNotice').style.display = 'block';
}

// Reset all forms
function resetForms() {
  const forms = ['loginEmail', 'loginPassword', 'regName', 'regEmail', 'regPassword', 'regConfirmPassword'];
  forms.forEach(id => {
    const element = document.getElementById(id);
    if (element) element.value = '';
  });
}

// Handle login
window.handleLogin = async function(event) {
  event.preventDefault();
  
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  
  if (!email || !password) {
    alert('Please enter both email and password');
    return;
  }
  
  try {
    const result = await window.CarHubSupabase.signInUser(email, password);
    
    if (result.success) {
      if (!result.data.user.email_confirmed_at) {
        alert('Please verify your email before logging in. Check your inbox for the verification link.');
        return;
      }
      
      hideAuthModal();
      console.log("✅ Login successful");
    } else {
      alert(`Login failed: ${result.error}`);
    }
  } catch (error) {
    console.error('Login error:', error);
    alert('Login failed. Please try again.');
  }
};

// Handle registration
window.handleRegister = async function(event) {
  event.preventDefault();
  
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;
  
  // Validation
  if (!name || !email || !password || !confirmPassword) {
    alert('Please fill in all fields');
    return;
  }
  
  if (password !== confirmPassword) {
    alert('Passwords do not match');
    return;
  }
  
  if (password.length < 6) {
    alert('Password must be at least 6 characters long');
    return;
  }
  
  try {
    const result = await window.CarHubSupabase.signUpUser(email, password, name);
    
    if (result.success) {
      showVerificationNotice();
      console.log("✅ Registration successful, email verification sent");
    } else {
      alert(`Registration failed: ${result.error}`);
    }
  } catch (error) {
    console.error('Registration error:', error);
    alert('Registration failed. Please try again.');
  }
};

// Handle logout
async function handleLogout() {
  try {
    const result = await window.CarHubSupabase.signOutUser();
    
    if (result.success) {
      showSuccessMessage('Logged out successfully');
      
      // Redirect to home if on listing page
      if (window.location.pathname.includes('list.html')) {
        window.location.href = 'index.html';
      }
    } else {
      alert(`Logout failed: ${result.error}`);
    }
  } catch (error) {
    console.error('Logout error:', error);
    alert('Logout failed. Please try again.');
  }
}

// Update authentication UI
async function updateAuthUI() {
  const authButton = document.getElementById('authButton');
  
  if (!authButton) return;
  
  if (currentUser && currentUser.email_confirmed_at) {
    try {
      const profile = await window.CarHubSupabase.getUserProfile(currentUser.id);
      const name = profile?.full_name || currentUser.user_metadata?.full_name || 'User';
      const firstName = name.split(' ')[0];
      
      authButton.innerHTML = `
        <span class="user-welcome">Hi, ${firstName}</span>
        <a href="#" onclick="handleLogout()" style="margin-left: 1rem;">Log Out</a>
      `;
    } catch (error) {
      console.error('Error updating auth UI:', error);
      authButton.innerHTML = `
        <span class="user-welcome">Hi, User</span>
        <a href="#" onclick="handleLogout()" style="margin-left: 1rem;">Log Out</a>
      `;
    }
  } else {
    authButton.innerHTML = '<a href="#" onclick="showAuthModal()">Log In</a>';
  }
}

// Get current user (for other scripts)
window.getCurrentUser = function() {
  return currentUser;
};

// Show success message
function showSuccessMessage(message) {
  const successDiv = document.getElementById('successMessage');
  const successText = document.getElementById('successText');
  
  if (successDiv && successText) {
    successText.textContent = message;
    successDiv.classList.add('show');
    
    setTimeout(() => {
      successDiv.classList.remove('show');
    }, 3000);
  } else {
    console.log(message);
  }
}

// Make handleLogout global
window.handleLogout = handleLogout;

// Close modal when clicking outside
window.addEventListener('click', function(event) {
  const authModal = document.getElementById('authModal');
  const carDetailModal = document.getElementById('carDetailModal');
  
  if (event.target === authModal) {
    hideAuthModal();
  }
  
  if (event.target === carDetailModal) {
    hideCarDetailModal();
  }
});

// Initialize auth when page loads
document.addEventListener('DOMContentLoaded', function() {
  console.log("🔐 DOM loaded, initializing auth...");
  initializeAuth();
});