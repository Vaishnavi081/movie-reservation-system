const API_BASE_URL = 'http://localhost:3000';


const moviesListDiv = document.getElementById('movies-list');
const movieSelect = document.getElementById('movie-select');
const viewMovieSelect = document.getElementById('view-movie-select');
const reservationForm = document.getElementById('reservation-form');
const reservationMessageDiv = document.getElementById('reservation-message');
const movieReservationsListDiv = document.getElementById('movie-reservations-list');
const viewMessageDiv = document.getElementById('view-message');


const seatSelectionContainer = document.getElementById('seat-selection-container');
const numSeatsInput = document.getElementById('num-seats'); 
const seatsSelectedMessage = document.getElementById('seats-selected-message');
const seatLegend = document.getElementById('seat-legend');

let selectedSeats = new Set();
let allMovies = []; 
const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const SEATS_PER_ROW = 10;
const TOTAL_MAX_SEATS_VISUAL = SEAT_ROWS.length * SEATS_PER_ROW; 

/**

 * @param {HTMLElement} element 
 * @param {string} message 
 * @param {string} type 
 */
function displayMessage(element, message, type) {
    element.textContent = message;
    element.className = `message-box ${type} block`; 
    setTimeout(() => {
        element.textContent = '';
        element.classList.add('hidden'); 
    }, 5000);
}

async function fetchAndRenderMovies() {
    try {
        const response = await fetch(`${API_BASE_URL}/movies`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        allMovies = await response.json(); 
        moviesListDiv.innerHTML = '';
        movieSelect.innerHTML = '<option value="">-- Select a Movie --</option>';
        viewMovieSelect.innerHTML = '<option value="">-- Select a Movie --</option>';

        if (allMovies.length === 0) {
            moviesListDiv.innerHTML = '<p class="text-center text-gray-500">No movies available at the moment.</p>';
            return;
        }
        allMovies.forEach(movie => {
            const movieCard = `
                <div class="card flex flex-col justify-between">
                    <div>
                        <h3 class="text-xl font-bold text-indigo-700 mb-2">${movie.title} (${movie.language})</h3>
                        <p class="text-gray-600 text-sm mb-2">${movie.description}</p>
                    </div>
                    <div class="mt-4">
                        <p class="text-md font-medium text-gray-800">Available Seats: <span class="font-bold">${movie.availableSeats}</span></p>
                        <p class="text-md font-medium text-gray-800">Price: <span class="font-bold">₹${movie.price.toFixed(2)}</span></p>
                    </div>
                </div>
            `;
            moviesListDiv.insertAdjacentHTML('beforeend', movieCard);
            const option = `<option value="${movie.id}" data-available-seats="${movie.availableSeats}">${movie.title} (${movie.language})</option>`;
            movieSelect.insertAdjacentHTML('beforeend', option);
            viewMovieSelect.insertAdjacentHTML('beforeend', option);
        });

    } catch (error) {
        console.error('Error fetching movies:', error);
        moviesListDiv.innerHTML = `<p class="text-center text-red-500">Failed to load movies. Please check if the backend is running. Error: ${error.message}</p>`;
    }
}

/**
 * @param {number} availableSeats 
 */
function renderSeatLayout(availableSeats) {
    seatSelectionContainer.innerHTML = ''; 
    seatSelectionContainer.classList.remove('hidden'); 
    seatsSelectedMessage.classList.remove('hidden'); 
    seatLegend.classList.remove('hidden');
    selectedSeats.clear();
    updateSelectedSeatsCount();

    const takenSeatsCount = TOTAL_MAX_SEATS_VISUAL - availableSeats;
    let currentSeatNumber = 0;
    SEAT_ROWS.forEach(rowLetter => {
        const rowDiv = document.createElement('div');
        rowDiv.classList.add('seat-row');

        const rowLabel = document.createElement('div');
        rowLabel.classList.add('seat-row-label');
        rowLabel.textContent = rowLetter;
        rowDiv.appendChild(rowLabel);

        for (let i = 1; i <= SEATS_PER_ROW; i++) {
            currentSeatNumber++; 
            const seatDiv = document.createElement('div');
            seatDiv.classList.add('seat');
            seatDiv.textContent = i; 

            const seatId = `${rowLetter}-${i}`;
            seatDiv.dataset.seatId = seatId;
            if (currentSeatNumber > availableSeats) {
                seatDiv.classList.add('taken');
            } else {
                seatDiv.classList.add('available');
                seatDiv.addEventListener('click', handleSeatClick);
            }
            rowDiv.appendChild(seatDiv);
        }
        seatSelectionContainer.appendChild(rowDiv);
    });
}
/**
 * @param {Event} event
 */
function handleSeatClick(event) {
    const clickedSeat = event.target;
    const seatId = clickedSeat.dataset.seatId;

    if (clickedSeat.classList.contains('taken')) {
        return;
    }

    if (selectedSeats.has(seatId)) {
        selectedSeats.delete(seatId);
        clickedSeat.classList.remove('selected');
    } else {
        selectedSeats.add(seatId);
        clickedSeat.classList.add('selected');
    }
    updateSelectedSeatsCount();
}

function updateSelectedSeatsCount() {
    numSeatsInput.value = selectedSeats.size;
    seatsSelectedMessage.textContent = `${selectedSeats.size} seat(s) selected`;
    document.querySelectorAll('.seat.available').forEach(seat => {
        if (selectedSeats.has(seat.dataset.seatId)) {
            seat.classList.add('selected');
        } else {
            seat.classList.remove('selected');
        }
    });
}

function resetSeatSelection() {
    selectedSeats.clear();
    updateSelectedSeatsCount();
    seatSelectionContainer.innerHTML = '';
    seatSelectionContainer.classList.add('hidden');
    seatsSelectedMessage.classList.add('hidden');
    seatLegend.classList.add('hidden');
}

movieSelect.addEventListener('change', (event) => {
    const selectedOption = event.target.options[event.target.selectedIndex];
    const availableSeats = parseInt(selectedOption.dataset.availableSeats, 10) || 0; 

    if (event.target.value) {
        renderSeatLayout(availableSeats);
    } else {
        resetSeatSelection(); 
    }
});



reservationForm.addEventListener('submit', async (event) => {
    event.preventDefault(); 

    const movieId = movieSelect.value;
    const customerName = document.getElementById('customer-name').value;
    const seats = selectedSeats.size; 
    if (!movieId || !customerName || seats <= 0) {
        displayMessage(reservationMessageDiv, 'Please select a movie, your name, and at least one seat.', 'error');
        return;
    }

    try {

        const response = await fetch(`${API_BASE_URL}/reservations`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json', 
            },
            body: JSON.stringify({ movieId, customerName, seats }),
        });

        const result = await response.json(); 

        if (response.ok) { 
            displayMessage(reservationMessageDiv, result.message, 'success');
            reservationForm.reset(); 
            resetSeatSelection(); 
            fetchAndRenderMovies();
            if (viewMovieSelect.value === movieId) {
                fetchAndRenderMovieReservations(movieId);
            }
        } else {
            displayMessage(reservationMessageDiv, `Reservation failed: ${result.message || 'Unknown error'}`, 'error');
        }
    } catch (error) {
        console.error('Error making reservation:', error);
        displayMessage(reservationMessageDiv, `An error occurred: ${error.message}. Please try again.`, 'error');
    }
});

/**
 * @param {string} movieId 
 */
async function fetchAndRenderMovieReservations(movieId) {
    movieReservationsListDiv.innerHTML = ''; 

    if (!movieId) {
        movieReservationsListDiv.innerHTML = '<p class="text-center text-gray-500">Select a movie above to view its reservations.</p>';
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/reservations/${movieId}`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const reservations = await response.json();

        if (reservations.length === 0) {
            movieReservationsListDiv.innerHTML = `<p class="text-center text-gray-500">No reservations found for this movie yet.</p>`;
            return;
        }
        reservations.forEach(reservation => {
            const reservationCard = `
                <div class="card flex justify-between items-center">
                    <div>
                        <p class="font-semibold">Customer: ${reservation.customerName}</p>
                        <p>Seats: ${reservation.seats}</p>
                        <p>Total Price: ₹${reservation.totalPrice.toFixed(2)}</p>
                    </div>
                    <button data-reservation-id="${reservation.id}" class="btn-secondary cancel-reservation-btn">Cancel</button>
                </div>
            `;
            movieReservationsListDiv.insertAdjacentHTML('beforeend', reservationCard);
        });
        document.querySelectorAll('.cancel-reservation-btn').forEach(button => {
            button.addEventListener('click', handleCancelReservation);
        });

    } catch (error) {
        console.error('Error fetching movie reservations:', error);
        displayMessage(viewMessageDiv, `Failed to load reservations: ${error.message}`, 'error');
    }
}

/**
 * @param {Event} event 
 */
async function handleCancelReservation(event) {
    const reservationId = event.target.dataset.reservationId;
    if (!reservationId) return;

    try {
        const response = await fetch(`${API_BASE_URL}/reservations/${reservationId}`, {
            method: 'DELETE', 
        });

        const result = await response.json();

        if (response.ok) {
            displayMessage(viewMessageDiv, result.message, 'success');
            fetchAndRenderMovies();
            fetchAndRenderMovieReservations(viewMovieSelect.value);
        } else {
            displayMessage(viewMessageDiv, `Cancellation failed: ${result.message || 'Unknown error'}`, 'error');
        }
    } catch (error) {
        console.error('Error cancelling reservation:', error);
        displayMessage(viewMessageDiv, `An error occurred during cancellation: ${error.message}`, 'error');
    }
}

viewMovieSelect.addEventListener('change', (event) => {
    const selectedMovieId = event.target.value;
    fetchAndRenderMovieReservations(selectedMovieId);
});
document.addEventListener('DOMContentLoaded', fetchAndRenderMovies);
