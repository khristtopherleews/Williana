const API_BASE = 'https://wmlocacao.store';

// Kits API
export async function fetchKitsOnce() {
  const response = await fetch(`${API_BASE}/kits`);
  if (!response.ok) throw new Error('Failed to fetch kits');
  return response.json();
}

export function subscribeKits(callback, errorCallback) {
  // For now, just fetch once since we don't have real-time yet
  fetchKitsOnce()
    .then(callback)
    .catch(errorCallback || console.error);

  // Return empty unsubscribe function
  return () => {};
}

export async function createKit(kitData) {
  const response = await fetch(`${API_BASE}/kits`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(kitData),
  });
  if (!response.ok) throw new Error('Failed to create kit');
  return response.json();
}

// Rentals API
export async function fetchRentalsOnce() {
  const response = await fetch(`${API_BASE}/rentals`);
  if (!response.ok) throw new Error('Failed to fetch rentals');
  return response.json();
}

export function subscribeRentals(callback, errorCallback) {
  fetchRentalsOnce()
    .then(callback)
    .catch(errorCallback || console.error);
  return () => {};
}

export async function createRental(rentalData) {
  const response = await fetch(`${API_BASE}/rentals`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(rentalData),
  });
  if (!response.ok) throw new Error('Failed to create rental');
  return response.json();
}

// Users API
export async function fetchUsersOnce() {
  const response = await fetch(`${API_BASE}/users`);
  if (!response.ok) throw new Error('Failed to fetch users');
  return response.json();
}

// Partners API
export async function fetchPartnersOnce() {
  const response = await fetch(`${API_BASE}/partners`);
  if (!response.ok) throw new Error('Failed to fetch partners');
  return response.json();
}

export async function validatePartnerCode(code) {
  // For now, just return true if code is provided
  return { valid: !!code, partner: null };
}

// Settings API
export async function fetchRentalSettingsOnce() {
  const response = await fetch(`${API_BASE}/settings/rental`);
  if (!response.ok) throw new Error('Failed to fetch settings');
  return response.json();
}

export async function updateRentalSettings(settings) {
  const response = await fetch(`${API_BASE}/settings/rental`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(settings),
  });
  if (!response.ok) throw new Error('Failed to update settings');
  return response.json();
}

export function subscribeRentalSettings(callback, errorCallback) {
  fetchRentalSettingsOnce()
    .then(callback)
    .catch(errorCallback || console.error);
  return () => {};
}