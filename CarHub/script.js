// Final script.js with MongoDB-based API integration using uploaded images only

// Scroll to section
window.scrollToSection = function(id) {
  const element = document.getElementById(id);
  if (element) {
    element.scrollIntoView({ behavior: 'smooth' });
  }
};

// Initialize
async function initializePage() {
  console.log("🔄 Initializing page...");
  await loadCarListings();
  setupSearchFunctionality();
}

// Fetch car listings from Express API (MongoDB)
async function loadCarListings() {
  const loadingSpinner = document.getElementById('loadingSpinner');
  const carGrid = document.getElementById('carGrid');

  try {
    if (loadingSpinner) loadingSpinner.style.display = 'block';

    const response = await fetch('http://localhost:5000/api/listings?limit=100');
    const result = await response.json();

    if (result.success && Array.isArray(result.data)) {
      console.log(`✅ Loaded ${result.data.length} car listings`);
      renderCars(result.data);
    } else {
      carGrid.innerHTML = '<p class="error-message">Error loading car listings. Please try again later.</p>';
    }
  } catch (error) {
    console.error('Error loading listings:', error);
    carGrid.innerHTML = '<p class="error-message">Error loading car listings. Please try again later.</p>';
  } finally {
    if (loadingSpinner) loadingSpinner.style.display = 'none';
  }
}

// Format price
function formatPrice(usdValue) {
  const usd = parseFloat(usdValue);
  const gel = (usd * 2.7).toFixed(2);
  return {
    usd: `$${usd.toLocaleString()}`,
    gel: `${gel}₾`
  };
}

// Render cars
function renderCars(cars) {
  const container = document.getElementById('carGrid');
  container.innerHTML = '';

  const searchInput = document.getElementById('searchInput');
  const search = searchInput ? searchInput.value.toLowerCase() : '';

  const filteredCars = cars.filter(car => 
    car.car_title.toLowerCase().includes(search) ||
    car.manufacturer.toLowerCase().includes(search) ||
    car.model.toLowerCase().includes(search) ||
    (car.description && car.description.toLowerCase().includes(search)) ||
    car.build_type.toLowerCase().includes(search)
  );

  if (filteredCars.length === 0) {
    container.innerHTML = '<p class="no-results">No builds found matching your search.</p>';
    return;
  }

  filteredCars.forEach((car) => {
    const card = document.createElement('div');
    card.className = `car-card ${isNewListing(car.created_at) ? 'new-listing' : ''}`;
    card.onclick = () => showCarDetails(car._id);

    const priceFormatted = formatPrice(car.price);

    let primaryPhoto = '';
    if (Array.isArray(car.photos) && car.photos.length > 0) {
      const valid = car.photos.find(url => typeof url === 'string' && (url.startsWith('http') || url.startsWith('data:')));
      primaryPhoto = valid || '';
    }

    const tags = createCarTags(car);

    card.innerHTML = `
      <img src="${primaryPhoto}" alt="${car.car_title}" onerror="this.style.display='none'" />
      <h3>${car.car_title}</h3>
      <div class="price-container">
        <span class="price-usd">${priceFormatted.usd}</span>
        <button class="price-converter" onclick="event.stopPropagation(); togglePrice(this, '${priceFormatted.gel}', '${priceFormatted.usd}')">₾</button>
      </div>
      <p class="location">📍 ${car.location}</p>
      <p class="description">${car.description || 'Custom build'}</p>
      <div class="tags">${tags.map(t => `<span>${t}</span>`).join('')}</div>
      <div class="listing-meta">
        <span class="listed-by">By Anonymous</span>
        <span class="listed-date">${formatDate(car.created_at)}</span>
      </div>
    `;

    container.appendChild(card);
  });
}

// Tags & meta helpers
function createCarTags(car) {
  const tags = [];
  const buildMap = {
    'Drag': '🏁Drag','Drift': '🌀Drift','Off-road': '🏔️Off-road','Street': '🏙️Street',
    'Show': '✨Show','Factory Modified': '🏭OEM+','Other': '🔧Custom'
  };
  tags.push(buildMap[car.build_type] || '🔧Custom');

  const fuelMap = {'Gasoline':'⛽Gas','Diesel':'🛢️Diesel','Electric':'⚡Electric','Hybrid':'🔋Hybrid'};
  if (car.fuel_type) tags.push(fuelMap[car.fuel_type] || car.fuel_type);

  const gearboxMap = {'Manual':'🎛️Manual','Automatic':'🔄Auto','Semi-Auto':'⚙️Semi-Auto','CVT':'🔄CVT'};
  if (car.gearbox_type) tags.push(gearboxMap[car.gearbox_type] || car.gearbox_type);

  const driveMap = {'FWD':'⬆️FWD','RWD':'⬇️RWD','AWD':'↗️AWD'};
  if (car.drive_wheels) tags.push(driveMap[car.drive_wheels] || car.drive_wheels);

  return tags;
}

function isNewListing(createdAt) {
  const now = new Date();
  const created = new Date(createdAt);
  return ((now - created) / 3600000) < 24;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = now - date;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} days ago`;
}

window.togglePrice = function(button, gelPrice, usdPrice) {
  const priceSpan = button.previousElementSibling;
  if (button.textContent === '₾') {
    priceSpan.textContent = gelPrice;
    button.textContent = '$';
  } else {
    priceSpan.textContent = usdPrice;
    button.textContent = '₾';
  }
};

function setupSearchFunctionality() {
  const searchInput = document.getElementById('searchInput');
  if (!searchInput) return;
  let searchTimeout;
  searchInput.addEventListener('input', function() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      loadCarListings();
    }, 300);
  });
}

document.addEventListener('DOMContentLoaded', initializePage);

setInterval(() => {
  if (document.visibilityState === 'visible') {
    loadCarListings();
  }
}, 60000);
