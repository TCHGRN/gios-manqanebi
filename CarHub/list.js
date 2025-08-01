// list.js - Complete listing form functionality
document.addEventListener('DOMContentLoaded', () => {
  // Check if user is logged in and verified
  checkUserAuthentication();
  
  const manufacturerSelect = document.getElementById('manufacturer');
  const modelSelect = document.getElementById('model');
  const form = document.getElementById('listingForm');
  const outputDiv = document.getElementById('output');
  const photoInput = document.getElementById('carPhotos');
  const photoPreview = document.getElementById('photoPreview');

  // Initialize photo upload preview
  setupPhotoPreview();

  // 1) Load cars.json data
  fetch('./cars.json')
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    })
    .then(data => {
      window.carsData = data;
      console.log('Cars data loaded successfully:', Object.keys(data).length, 'manufacturers');
      
      // Populate manufacturer dropdown
      const manufacturers = Object.keys(data).sort();
      manufacturers.forEach(manufacturer => {
        const option = document.createElement('option');
        option.value = manufacturer;
        option.textContent = manufacturer;
        manufacturerSelect.appendChild(option);
      });
    })
    .catch(error => {
      console.error('Failed to load cars.json:', error);
      manufacturerSelect.innerHTML = '<option value="">Error loading manufacturers</option>';
    });

  // 2) When a manufacturer is selected, populate models
  manufacturerSelect.addEventListener('change', function() {
    const selectedManufacturer = this.value;
    const models = window.carsData?.[selectedManufacturer] || [];
    
    // Clear previous models
    modelSelect.innerHTML = '<option value="">-- Select Model --</option>';
    
    // Add new models
    models.sort().forEach(model => {
      const option = document.createElement('option');
      option.value = model;
      option.textContent = model;
      modelSelect.appendChild(option);
    });
    
    // Enable/disable model dropdown
    modelSelect.disabled = models.length === 0;
  });

  // 3) Form submission handler
  form.addEventListener('submit', async function(e) {
    e.preventDefault();

    // Check authentication again before submission
    if (!await checkUserAuthentication()) {
      return;
    }

    const submitButton = document.getElementById('submitButton');
    const buttonText = submitButton.querySelector('.button-text');
    const buttonSpinner = submitButton.querySelector('.button-spinner');

    try {
      // Disable submit button and show loading
      submitButton.disabled = true;
      buttonText.style.display = 'none';
      buttonSpinner.style.display = 'inline';

      const formData = new FormData(form);
      const data = {};

      // Convert FormData to regular object
      for (const [key, value] of formData.entries()) {
        if (key !== 'carPhotos') { // Handle photos separately
          if (!data[key]) {
            data[key] = value;
          } else if (Array.isArray(data[key])) {
            data[key].push(value);
          } else {
            data[key] = [data[key], value];
          }
        }
      }

      // Validation
      const validationResult = validateForm(data);
      if (!validationResult.isValid) {
        alert(validationResult.message);
        return;
      }

      // Get photo files
      const photoFiles = Array.from(photoInput.files);
      if (photoFiles.length === 0) {
        alert('Please upload at least one photo of your car.');
        return;
      }

      if (photoFiles.length > 10) {
        alert('Maximum 10 photos allowed.');
        return;
      }

      // Validate photo files
      for (let file of photoFiles) {
        if (!file.type.startsWith('image/')) {
          alert('Please upload only image files (JPG, PNG, WebP).');
          return;
        }
        if (file.size > 5 * 1024 * 1024) { // 5MB limit
          alert(`Photo "${file.name}" is too large. Maximum file size is 5MB.`);
          return;
        }
      }

      // Create car listing in Supabase
      const result = await window.CarHubSupabase.createCarListing(data, photoFiles);

      if (result.success) {
        showSuccessMessage('Your car has been listed successfully! Redirecting to home page...');
        
        // Clear form
        form.reset();
        photoPreview.innerHTML = '';
        
        // Redirect after 2 seconds
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 2000);

        // Display the result for debugging
        if (outputDiv) {
          outputDiv.style.display = 'block';
          outputDiv.textContent = JSON.stringify(result.data, null, 2);
          outputDiv.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        alert(`Failed to create listing: ${result.error}`);
      }

    } catch (error) {
      console.error('Error creating listing:', error);
      alert('An error occurred while creating your listing. Please try again.');
    } finally {
      // Re-enable submit button
      submitButton.disabled = false;
      buttonText.style.display = 'inline';
      buttonSpinner.style.display = 'none';
    }
  });

  // Update auth UI on this page too
  updateAuthUI();
});

// Check if user is authenticated and verified
async function checkUserAuthentication() {
  try {
    // Wait for CarHubSupabase to be available
    let attempts = 0;
    while (!window.CarHubSupabase && attempts < 100) {
      await new Promise(resolve => setTimeout(resolve, 100));
      attempts++;
    }

    if (!window.CarHubSupabase) {
      alert('System loading... Please wait and try again.');
      window.location.href = 'index.html';
      return false;
    }

    const isAuthenticated = await window.CarHubSupabase.checkAuthentication();
    
    if (!isAuthenticated) {
      alert('You must be logged in and verified to list a car. Redirecting to home page...');
      window.location.href = 'index.html';
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Authentication check failed:', error);
    alert('Authentication error. Redirecting to home page...');
    window.location.href = 'index.html';
    return false;
  }
}

// Setup photo preview functionality
function setupPhotoPreview() {
  const photoInput = document.getElementById('carPhotos');
  const photoPreview = document.getElementById('photoPreview');

  photoInput.addEventListener('change', function(e) {
    const files = Array.from(e.target.files);
    photoPreview.innerHTML = '';

    if (files.length === 0) return;

    if (files.length > 10) {
      alert('Maximum 10 photos allowed. Only the first 10 will be selected.');
      // Keep only first 10 files
      const dt = new DataTransfer();
      files.slice(0, 10).forEach(file => dt.items.add(file));
      photoInput.files = dt.files;
      files.splice(10);
    }

    files.forEach((file, index) => {
      if (!file.type.startsWith('image/')) {
        return; // Skip non-image files
      }

      const reader = new FileReader();
      reader.onload = function(e) {
        const previewItem = document.createElement('div');
        previewItem.className = 'photo-preview-item';
        
        previewItem.innerHTML = `
          <img src="${e.target.result}" alt="Preview ${index + 1}" />
          <div class="photo-info">
            <span class="photo-name">${file.name}</span>
            <span class="photo-size">${(file.size / 1024 / 1024).toFixed(2)} MB</span>
            ${index === 0 ? '<span class="primary-badge">Main Photo</span>' : ''}
          </div>
          <button type="button" class="remove-photo" onclick="removePhoto(${index})">×</button>
        `;
        
        photoPreview.appendChild(previewItem);
      };
      reader.readAsDataURL(file);
    });
  });
}

// Remove photo from preview and input
window.removePhoto = function(index) {
  const photoInput = document.getElementById('carPhotos');
  const files = Array.from(photoInput.files);
  
  // Remove file at index
  files.splice(index, 1);
  
  // Update input files
  const dt = new DataTransfer();
  files.forEach(file => dt.items.add(file));
  photoInput.files = dt.files;
  
  // Trigger change event to update preview
  photoInput.dispatchEvent(new Event('change'));
};

// Form validation
function validateForm(data) {
  // VIN validation
  if (data.vin && data.vin.length !== 17) {
    return { isValid: false, message: 'VIN must be exactly 17 characters long.' };
  }

  // Engine size validation
  if (data.engineSize) {
    const engineSize = parseFloat(data.engineSize);
    if (engineSize < 0.1 || engineSize > 22.0) {
      return { isValid: false, message: 'Engine size must be between 0.1 and 22.0 liters.' };
    }
  }

  // Price validation
  if (data.price) {
    const price = parseFloat(data.price);
    if (price <= 0) {
      return { isValid: false, message: 'Price must be greater than 0.' };
    }
    if (price > 10000000) {
      return { isValid: false, message: 'Price seems too high. Please check the amount.' };
    }
  }

  // Year validation
  if (data.year) {
    const year = parseInt(data.year);
    const currentYear = new Date().getFullYear();
    if (year < 1900 || year > currentYear + 1) {
      return { isValid: false, message: `Year must be between 1900 and ${currentYear + 1}.` };
    }
  }

  // Mileage validation
  if (data.mileage) {
    const mileage = parseInt(data.mileage);
    if (mileage < 0) {
      return { isValid: false, message: 'Mileage cannot be negative.' };
    }
    if (mileage > 2000000) {
      return { isValid: false, message: 'Mileage seems too high. Please check the amount.' };
    }
  }

  return { isValid: true };
}

// Update auth UI for this page
async function updateAuthUI() {
  const authButton = document.getElementById('authButton');
  
  if (!authButton) return;
  
  try {
    // Wait for CarHubSupabase
    let attempts = 0;
    while (!window.CarHubSupabase && attempts < 50) {
      await new Promise(resolve => setTimeout(resolve, 100));
      attempts++;
    }

    if (!window.CarHubSupabase) return;

    const user = await window.CarHubSupabase.getCurrentUser();
    
    if (user && user.email_confirmed_at) {
      const profile = await window.CarHubSupabase.getUserProfile(user.id);
      const name = profile?.full_name || user.user_metadata?.full_name || 'User';
      const firstName = name.split(' ')[0];
      
      authButton.innerHTML = `
        <span class="user-welcome">Hi, ${firstName}</span>
        <a href="#" onclick="handleLogout()" style="margin-left: 1rem;">Log Out</a>
      `;
    } else {
      // User not logged in, redirect to home
      window.location.href = 'index.html';
    }
  } catch (error) {
    console.error('Error updating auth UI:', error);
    window.location.href = 'index.html';
  }
}

// Logout function for this page
window.handleLogout = async function() {
  try {
    const result = await window.CarHubSupabase.signOutUser();
    
    if (result.success) {
      window.location.href = 'index.html';
    } else {
      alert(`Logout failed: ${result.error}`);
    }
  } catch (error) {
    console.error('Logout error:', error);
    alert('Logout failed. Please try again.');
  }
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
    }, 5000);
  } else {
    alert(message);
  }
}