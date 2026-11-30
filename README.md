# Movie Reservation System

A small movie booking demonstration with an Express API and a browser frontend. It lists movies, shows available seat counts, creates reservations, displays bookings by movie, and supports cancellation.

## Run locally

1. In `backend/`, run `npm install` followed by `node app.js`.
2. Open `frontend/index.html` in a browser. The frontend calls `http://localhost:3000`.

The API provides `GET /movies`, `GET /movies/:id`, `POST /reservations`, `GET /reservations/:movieId`, and `DELETE /reservations/:id`. A reservation needs a movie ID, a nonblank customer name, and a positive integer seat count.

## Limitations

Movie inventory and bookings are held in memory and reset when the server restarts. The visual seat grid is a selection aid; the API reserves a **count**, not specific numbered seats. Add persistent storage and server-managed seat IDs before using this for real ticketing.
