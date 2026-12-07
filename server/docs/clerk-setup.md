# Clerk setup for the server

The server never sees passwords. Clerk signs people in and gives the browser a session token;
the server checks that token. Two things must be set up in the Clerk dashboard.
(Menu names can differ slightly between Clerk versions. Look for the same words.)

## 1. Add the keys

- Copy the **Secret key** (starts with `sk_`) into `server/.env` as `CLERK_SECRET_KEY`.
  It stays only in that file. It must never go into the client or into GitHub.
- The **Publishable key** (starts with `pk_`) is for the client: `VITE_CLERK_PUBLISHABLE_KEY` in `client/.env`.

## 2. Put the role, email and name in the session token

In the Clerk dashboard, open **Sessions** and choose **Customize session token**. Add these claims:

```json
{
  "metadata": "{{user.public_metadata}}",
  "email": "{{user.primary_email_address}}",
  "name": "{{user.full_name}}"
}
```

Save. Without this the server cannot tell who is an admin, and new user records have no email.

## 3. Make someone an admin

In the dashboard open **Users**, choose the person, and find **Public metadata**. Set it to:

```json
{ "role": "admin" }
```

Save. That person must sign out and sign in again so their token carries the role.
To check it, sign in as that person and call `GET /api/v1/admin/ping` with their token:
an admin gets `200`, anyone else gets `403`, and no token gets `401`.
