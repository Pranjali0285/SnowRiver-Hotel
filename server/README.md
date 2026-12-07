# Snow River server

Express API for Snow River Hotel, Manali. Built task by task from the project specification.

## Set up the database (MongoDB Atlas)

1. Create a free cluster at https://cloud.mongodb.com.
2. Database Access: add a database user with a password.
3. Network Access: allow your current IP address.
4. Connect > Drivers: copy the connection string into `MONGODB_URI` in `.env` (replace `<user>`, `<password>` and add the database name `snow-river` before the `?`).

## Set up sign-in (Clerk)

Follow `docs/clerk-setup.md`: add the secret key to `.env`, add the claims to the session token,
and mark your own account as an admin.

## Run it

1. Copy `.env.example` to `.env` and fill in `MONGODB_URI`.
2. `npm install`
3. `npm run dev` (API on http://localhost:5000, try http://localhost:5000/health)

## Check it

- `npm test` runs every test. The database tests start an in-memory MongoDB, which is downloaded the first time (about 100 MB), so the first run is slow
- `npm run test:fast` runs only the tests that need no database
- `npm run lint` checks the code style
- `npm run format` tidies the formatting
