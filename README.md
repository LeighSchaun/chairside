# Chairside (test version)

## Run it in VS Code
1. Unzip, then File > Open Folder > `chairside`.
2. Install the "Live Server" extension.
3. Right-click `index.html` > Open with Live Server.

## Test a booking
1. Tab 1: Book > pick a service > Book.
2. Tab 2 (same address): For beauticians > log in > Accept.
   Demo PINs: Thandi 1111 (massage), Aisha 2222 (nails), Megan 3333 (hair).
3. Tab 1: the booking shows Confirmed.

To start over: browser dev tools > Application > Local Storage > delete `chairside-v1`.

## Not ready for real customers
- Data is saved in one browser only, so different phones can't see each other's bookings.
- PINs and phone numbers are not secure.

Before going live: add a shared database with real logins (e.g. Supabase free tier),
then host on GitHub Pages or similar. Check the current free-plan terms for business use.
