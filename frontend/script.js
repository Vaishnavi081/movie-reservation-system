const API_BASE_URL = 'http://localhost:3000';
const moviesList = document.getElementById('movies-list');
const movieSelect = document.getElementById('movie-select');
const viewSelect = document.getElementById('view-movie-select');
const form = document.getElementById('reservation-form');
const seatsInput = document.getElementById('num-seats');
const availability = document.getElementById('availability');
const bookings = document.getElementById('movie-reservations-list');
const reservationMessage = document.getElementById('reservation-message');
const viewMessage = document.getElementById('view-message');
const STORAGE_KEY = 'movie-reservation-receipts';
let movies = [];
let messageTimers = new WeakMap();

function message(element, value, type) {
    clearTimeout(messageTimers.get(element));
    element.textContent = value;
    element.className = `message-box ${type} block`;
    messageTimers.set(element, setTimeout(() => {
        element.textContent = '';
        element.classList.add('hidden');
    }, 5000));
}
function receipts() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(data) ? data : [];
    } catch { return []; }
}
function saveReceipts(list) { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }
function element(tag, className, content) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = content;
    return node;
}
function updateAvailability() {
    const movie = movies.find(item => item.id === movieSelect.value);
    availability.textContent = movie ? `${movie.availableSeats} seats available. Seats are assigned by the venue.` : 'Select a movie to see availability.';
    seatsInput.max = movie ? movie.availableSeats : '';
    seatsInput.disabled = !movie || movie.availableSeats === 0;
}
async function renderMovies() {
    try {
        const response = await fetch(`${API_BASE_URL}/movies`);
        if (!response.ok) throw new Error('Unable to load movies');
        movies = await response.json();
        const selected = movieSelect.value, viewed = viewSelect.value;
        moviesList.replaceChildren();
        for (const select of [movieSelect, viewSelect]) {
            select.replaceChildren(new Option('-- Select a Movie --', ''));
        }
        for (const movie of movies) {
            const card = element('div', 'card', '');
            card.append(element('h3', 'text-xl font-bold text-indigo-700 mb-2', `${movie.title} (${movie.language})`),
                element('p', 'text-gray-600 text-sm mb-2', movie.description),
                element('p', 'font-medium', `Available seats: ${movie.availableSeats} · Price: ₹${movie.price.toFixed(2)}`));
            moviesList.append(card);
            for (const select of [movieSelect, viewSelect]) select.add(new Option(`${movie.title} (${movie.language})`, movie.id));
        }
        movieSelect.value = selected;
        viewSelect.value = viewed;
        updateAvailability();
    } catch (error) { message(reservationMessage, error.message, 'error'); }
}
async function renderReservations(movieId) {
    bookings.replaceChildren();
    if (!movieId) { bookings.textContent = 'Select a movie above to view your reservations.'; return; }
    const mine = receipts().filter(item => item.movieId === movieId);
    const active = [];
    for (const item of mine) {
        try {
            const params = new URLSearchParams({ id: item.id });
            const response = await fetch(`${API_BASE_URL}/reservations/${encodeURIComponent(movieId)}?${params}`, {
                headers: { 'X-Reservation-Token': item.token }
            });
            if (response.status === 404) continue;
            if (!response.ok) throw new Error('Unable to load your reservations');
            const reservation = await response.json();
            active.push(item);
            const card = element('div', 'card flex justify-between items-center', '');
            card.append(element('p', '', `${reservation.customerName}: ${reservation.seats} seat(s) · ₹${reservation.totalPrice.toFixed(2)}`));
            const button = element('button', 'btn-secondary', 'Cancel');
            button.type = 'button';
            button.addEventListener('click', () => cancelReservation(item));
            card.append(button);
            bookings.append(card);
        } catch (error) { message(viewMessage, error.message, 'error'); }
    }
    saveReceipts([...receipts().filter(item => item.movieId !== movieId), ...active]);
    if (!bookings.childElementCount) bookings.textContent = 'No reservations saved in this browser for this movie.';
}
async function cancelReservation(item) {
    try {
        const response = await fetch(`${API_BASE_URL}/reservations/${encodeURIComponent(item.id)}`, {
            method: 'DELETE', headers: { 'X-Reservation-Token': item.token }
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Cancellation failed');
        saveReceipts(receipts().filter(receipt => receipt.id !== item.id));
        message(viewMessage, result.message, 'success');
        await renderMovies();
        await renderReservations(viewSelect.value);
    } catch (error) { message(viewMessage, error.message, 'error'); }
}
form.addEventListener('submit', async event => {
    event.preventDefault();
    const movie = movies.find(item => item.id === movieSelect.value);
    const seats = Number(seatsInput.value);
    const customerName = document.getElementById('customer-name').value.trim();
    if (!movie || !customerName || !Number.isSafeInteger(seats) || seats < 1 || seats > movie.availableSeats) {
        message(reservationMessage, 'Choose a movie, enter your name, and request an available number of seats.', 'error');
        return;
    }
    try {
        const response = await fetch(`${API_BASE_URL}/reservations`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ movieId: movie.id, customerName, seats })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Reservation failed');
        const { id, movieId, cancellationToken: token } = result.reservation;
        saveReceipts([...receipts(), { id, movieId, token }]);
        form.reset();
        message(reservationMessage, 'Reservation saved in this browser. Keep this browser data to cancel it later.', 'success');
        await renderMovies();
        if (viewSelect.value === movieId) await renderReservations(movieId);
    } catch (error) { message(reservationMessage, error.message, 'error'); }
});
movieSelect.addEventListener('change', updateAvailability);
viewSelect.addEventListener('change', () => renderReservations(viewSelect.value));
renderMovies();
