# Movie Reservation System

A small movie booking demonstration with an Express API and a browser frontend. It lists movies, shows available seat counts, creates reservations, displays your bookings by movie, and supports cancellation using a private receipt stored in this browser.

## Run locally

1. In `backend/`, run `npm install` followed by `node app.js`.
2. In `frontend/`, run `python3 -m http.server 5500` and open `http://localhost:5500`. The frontend calls `http://localhost:3000`.

The API provides `GET /movies`, `GET /movies/:id`, `POST /reservations`, `GET /reservations/:movieId?id=...`, and `DELETE /reservations/:id` both with the `X-Reservation-Token` header. A reservation needs a movie ID, a nonblank customer name, and a positive integer seat count.

## Limitations

Movie inventory and bookings are held in memory and reset when the server restarts. The API reserves a **count**, not specific numbered seats. Clearing browser data loses the cancellation receipt. Add persistent storage and server-managed seat IDs before using this for real ticketing.
