const express = require('express'); 
const cors = require('cors');       
const { randomBytes, timingSafeEqual } = require('node:crypto');
const app = express();
const port = 3000; 
app.use(cors());
app.use(express.json({ limit: '16kb' }));
let movies = [
    { id: 'm1', title: 'Game Changer', language: 'Telugu', description: 'A gripping action thriller.', availableSeats: 150, price: 134.00 },
    { id: 'm2', title: 'Daaku Maharaaj', language: 'Telugu', description: 'An intense drama of power and rebellion.', availableSeats: 120, price: 134.00 },
    { id: 'm3', title: 'Sankranthiki Vasthunam', language: 'Telugu', description: 'A festive family entertainer for Sankranti.', availableSeats: 100, price: 134.00 },
    { id: 'm4', title: 'Thandel', language: 'Telugu', description: 'An epic tale of love and courage on the high seas.', availableSeats: 110, price: 134.00 },
    { id: 'm5', title: 'Laila', language: 'Telugu', description: 'A captivating romantic story with unexpected twists.', availableSeats: 90, price: 134.00 },
    { id: 'm6', title: 'Hari Hara Veera Mallu: Part 1', language: 'Telugu', description: 'The first part of a grand historical action film.', availableSeats: 140, price: 134.00 },
    { id: 'm7', title: 'Jack', language: 'Telugu', description: 'A thrilling mystery that keeps you on the edge of your seat.', availableSeats: 85, price: 134.00 },
    { id: 'm8', title: 'Ghaati', language: 'Telugu', description: 'A suspenseful thriller set in the mysterious Ghaati region.', availableSeats: 95, price: 134.00 },
    { id: 'm9', title: 'Kannappa', language: 'Telugu', description: 'An devotional epic based on a legendary devotee.', availableSeats: 160, price: 134.00 },
    { id: 'm10', title: 'Subham', language: 'Telugu', description: 'A heartwarming story of joy and new beginnings.', availableSeats: 115, price: 134.00 },
    { id: 'm11', title: 'HIT: The Third Case', language: 'Telugu', description: 'The third installment in the high-octane investigation series.', availableSeats: 105, price: 134.00 },
    { id: 'm12', title: 'Mass Jathara', language: 'Telugu', description: 'A high-energy action entertainer for the masses.', availableSeats: 130, price: 134.00 },
    { id: 'm13', title: 'Kingdom', language: 'Telugu', description: 'A political thriller exploring the dynamics of power.', availableSeats: 70, price: 134.00 },
    { id: 'm14', title: 'Chaurya Paatham', language: 'Telugu', description: 'A unique narrative exploring paths of stealth and mystery.', availableSeats: 80, price: 134.00 },
    { id: 'm15', title: 'Kaliyugam (2064)', language: 'Telugu', description: 'A futuristic sci-fi thriller set in the year 2064.', availableSeats: 100, price: 134.00 },
    { id: 'm16', title: 'Sikandar', language: 'Hindi', description: 'A grand historical action film from Bollywood.', availableSeats: 180, price: 203.00 },
    { id: 'm17', title: 'Thug Life', language: 'Hindi', description: 'A gritty drama about survival and street smarts.', availableSeats: 140, price: 203.00 },
    { id: 'm18', title: 'Chhaava', language: 'Hindi', description: 'A period drama depicting the life of a historical figure.', availableSeats: 160, price: 203.00 },
    { id: 'm19', title: 'Mission: Impossible 8', language: 'English', description: 'The next installment of the iconic spy action franchise.', availableSeats: 200, price: 245.00 },
    { id: 'm20', title: 'Final Destination 6', language: 'English', description: 'The terrifying new chapter where death finds a way.', availableSeats: 150, price: 245.00 },
    { id: 'm21', title: 'Fast & Furious 11', language: 'English', description: 'The final ride in the adrenaline-fueled saga.', availableSeats: 220, price: 245.00 },
    { id: 'm22', title: 'Avatar 3', language: 'English', description: 'Return to Pandora in the highly anticipated sequel.', availableSeats: 250, price: 245.00 }
];

let reservations = [];
const moviesById = new Map(movies.map(movie => [movie.id, movie]));
let nextReservationId = 1;

app.get('/movies', (req, res) => {
    console.log('GET /movies request received');
    res.json(movies);
});


app.get('/movies/:id', (req, res) => {
    const movieId = req.params.id; 
    console.log(`GET /movies/${movieId} request received`);
    const movie = moviesById.get(movieId);
    if (movie) {
        res.json(movie);
    } else {
        res.status(404).json({ message: 'Movie not found' });
    }
});


app.post('/reservations', (req, res) => {
    const { movieId, customerName, seats } = req.body;
    if (typeof movieId !== 'string' || typeof customerName !== 'string' ||
        !customerName.trim() || customerName.length > 200 ||
        !Number.isSafeInteger(seats) || seats <= 0) {
        return res.status(400).json({ message: 'Invalid reservation data. Please provide movieId, customerName, and a positive number of seats.' });
    }
    const movie = moviesById.get(movieId);
    if (!movie) {
        return res.status(404).json({ message: 'Movie not found' });
    }
    if (movie.availableSeats < seats) {
        return res.status(400).json({ message: `Not enough seats available for ${movie.title}. Only ${movie.availableSeats} seats left.` });
    }

    const totalPrice = seats * movie.price;
    const reservationId = `res_${nextReservationId++}`;
    const cancellationToken = randomBytes(32).toString('hex');
    const newReservation = {
        id: reservationId,
        movieId,
        customerName: customerName.trim(),
        seats,
        totalPrice,
        movieTitle: movie.title,
        cancellationToken
    };

    reservations.push(newReservation);
    movie.availableSeats -= seats;

    res.status(201).json({ message: 'Reservation successful!', reservation: newReservation });
});

app.get('/reservations/:movieId', (req, res) => {
    const { id } = req.query;
    const token = req.get('X-Reservation-Token');
    const reservation = reservations.find(r => r.id === id && r.movieId === req.params.movieId);
    if (!reservation || !validToken(token, reservation.cancellationToken)) {
        return res.status(404).json({ message: 'Reservation not found' });
    }
    const { cancellationToken, ...publicReservation } = reservation;
    res.json(publicReservation);
});

function validToken(provided, expected) {
    if (typeof provided !== 'string' || !/^[a-f0-9]{64}$/.test(provided)) return false;
    return timingSafeEqual(Buffer.from(provided, 'hex'), Buffer.from(expected, 'hex'));
}


app.delete('/reservations/:id', (req, res) => {
    const reservationId = req.params.id;
    console.log(`DELETE /reservations/${reservationId} request received`);

    const reservationIndex = reservations.findIndex(r => r.id === reservationId);

    if (reservationIndex === -1) {
        return res.status(404).json({ message: 'Reservation not found' });
    }

    const cancelledReservation = reservations[reservationIndex];
    if (!validToken(req.get('X-Reservation-Token'), cancelledReservation.cancellationToken)) {
        return res.status(403).json({ message: 'Cancellation token required' });
    }

    reservations.splice(reservationIndex, 1);

    const movie = moviesById.get(cancelledReservation.movieId);
    if (movie) {
        movie.availableSeats += cancelledReservation.seats;
    }

    console.log('Reservation cancelled:', cancelledReservation);
    res.json({ message: 'Reservation cancelled successfully!', cancelledReservationId: reservationId });
});

if (require.main === module) app.listen(port, () => {
    console.log(`Movie Reservation Backend listening at http://localhost:${port}`);
    console.log('Open your browser and navigate to http://localhost:3000/movies to see all movies.');
});

module.exports = app;
